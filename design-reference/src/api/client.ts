import type { ApiError } from '../types/domain';
import { createInitialMockDb, type MockDatabase } from './mockSeed';

const STORAGE_KEY = 'daftarak_mock_backend_v1';

/**
 * Default Django REST API base URL for Daftarak (pars85n/daftarak).
 * Strictly reads only the public Vite base URL — no SECRET_KEY, password,
 * or DATABASE_URL is ever stored or accessed in the frontend.
 */
export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

/**
 * Centralized backend route prefixes aligned with the 7 Django modules.
 */
export const API_ENDPOINTS = {
  auth: '/api/auth/',
  catalog: '/api/catalog/',
  inventory: '/api/inventory/',
  cart: '/api/cart/',
  orders: '/api/orders/',
  payments: '/api/payments/',
  reports: '/api/reports/',
} as const;

export type DataSourceMode = 'live' | 'mock';

type ModeListener = (mode: DataSourceMode) => void;

let currentMode: DataSourceMode = 'live';
const modeListeners = new Set<ModeListener>();

function setDataSourceMode(next: DataSourceMode): void {
  if (currentMode === next) return;
  currentMode = next;
  for (const listener of modeListeners) {
    listener(next);
  }
}

export function getDataSourceMode(): DataSourceMode {
  return currentMode;
}

export function subscribeDataSourceMode(listener: ModeListener): () => void {
  modeListeners.add(listener);
  return () => {
    modeListeners.delete(listener);
  };
}

/**
 * Backward-compatible flag indicating whether the client is currently
 * serving fallback preview data.
 */
export const IS_MOCK_MODE = false;

export class ApiException extends Error {
  public readonly code: ApiError['code'];
  public readonly fieldErrors?: Record<string, string>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiException';
    this.code = error.code;
    this.fieldErrors = error.fieldErrors;
  }
}

export class BackendUnreachableError extends Error {
  constructor(message = 'ارتباط با سرور بک‌اند برقرار نشد.') {
    super(message);
    this.name = 'BackendUnreachableError';
  }
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function mapHttpStatusToCode(status: number, rawCode?: unknown): ApiError['code'] {
  if (typeof rawCode === 'string') {
    const allowed: ApiError['code'][] = [
      'UNAUTHENTICATED',
      'FORBIDDEN',
      'NOT_FOUND',
      'VALIDATION_ERROR',
      'INSUFFICIENT_STOCK',
      'PRODUCT_INACTIVE',
      'EMPTY_CART',
      'INVALID_TRANSITION',
      'ORDER_EXPIRED',
      'AMOUNT_MISMATCH',
      'ALREADY_PAID',
      'NETWORK_ERROR',
    ];
    if (allowed.includes(rawCode as ApiError['code'])) {
      return rawCode as ApiError['code'];
    }
  }
  if (status === 401) return 'UNAUTHENTICATED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400 || status === 422) return 'VALIDATION_ERROR';
  return 'NETWORK_ERROR';
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
}

/**
 * Performs a real HTTP request to the configured Django REST API.
 * - Throws BackendUnreachableError on network/timeout/CORS/5xx failures and
 *   switches the runtime indicator to mock preview mode.
 * - Throws ApiException directly for structured 4xx responses from Django.
 */
export async function requestBackend<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, timeoutMs = 3500 } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET') {
    const csrf = getCookie('csrftoken');
    if (csrf) {
      headers['X-CSRFToken'] = csrf;
    }
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status >= 500) {
      setDataSourceMode('mock');
      throw new BackendUnreachableError('سرور بک‌اند در حال حاضر پاسخگو نیست.');
    }

    if (response.status === 204) {
      setDataSourceMode('live');
      return null as T;
    }

    let payload: unknown = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      // Non-JSON response (e.g., proxy HTML fallback) means API contract is unreachable.
      setDataSourceMode('mock');
      throw new BackendUnreachableError('پاسخ معتبر JSON از بک‌اند دریافت نشد.');
    }

    if (!response.ok) {
      setDataSourceMode('live');
      const errObj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
      const nestedErr = (errObj.error && typeof errObj.error === 'object' ? errObj.error : errObj) as Record<
        string,
        unknown
      >;
      const message =
        (typeof nestedErr.message === 'string' && nestedErr.message) ||
        (typeof errObj.detail === 'string' && errObj.detail) ||
        'درخواست با خطا مواجه شد.';
      const fieldErrors =
        nestedErr.fieldErrors && typeof nestedErr.fieldErrors === 'object'
          ? (nestedErr.fieldErrors as Record<string, string>)
          : nestedErr.field_errors && typeof nestedErr.field_errors === 'object'
          ? (nestedErr.field_errors as Record<string, string>)
          : undefined;

      throw new ApiException({
        code: mapHttpStatusToCode(response.status, nestedErr.code),
        message,
        fieldErrors,
      });
    }

    setDataSourceMode('live');
    if (payload && typeof payload === 'object' && 'data' in (payload as Record<string, unknown>)) {
      return (payload as { data: T }).data;
    }
    return payload as T;
  } catch (err) {
    if (err instanceof ApiException || err instanceof BackendUnreachableError) {
      throw err;
    }
    setDataSourceMode('mock');
    throw new BackendUnreachableError('اتصال به سرور بک‌اند برقرار نشد.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Calls the real Django API first; if the backend is unreachable at runtime,
 * falls back cleanly to the isolated local mock layer and tags the mode as mock.
 * Real 4xx errors from Django are never swallowed.
 */
export async function withMockFallback<T>(
  requestFn: () => Promise<T>,
  mockFn: () => Promise<T>,
): Promise<{ data: T; source: 'django' | 'mock' }> {
  try {
    const data = await requestFn();
    return { data, source: 'django' };
  } catch (err) {
    if (err instanceof BackendUnreachableError) {
      setDataSourceMode('mock');
      const data = await mockFn();
      return { data, source: 'mock' };
    }
    throw err;
  }
}

export function loadMockDb(): MockDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialMockDb();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as MockDatabase;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
      const seeded = createInitialMockDb();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    return createInitialMockDb();
  }
}

export function saveMockDb(db: MockDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage quota or privacy mode; ignore gracefully in preview.
  }
}

export function resetMockDb(): MockDatabase {
  const seeded = createInitialMockDb();
  saveMockDb(seeded);
  return seeded;
}

export function nextId(db: MockDatabase, table: string): number {
  const current = db.next_ids[table] ?? 1;
  db.next_ids[table] = current + 1;
  return current;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export async function simulatedLatency(ms = 180): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}
