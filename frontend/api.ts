import type {
  ApiErrorPayload,
  AuthResponse,
  Cart,
  Order,
  Page,
  Payment,
  Product,
  SalesReport,
  StockItem,
  User,
} from "./types";
import { localProducts } from "./catalog.local";

const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "");
const baseUrl = configuredBaseUrl || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields: ApiErrorPayload["fields"] = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function apiUrl(path: string): string {
  if (!baseUrl) {
    throw new ApiError(
      "نشانی API در نسخه production تنظیم نشده است. متغیر NEXT_PUBLIC_API_BASE_URL را پیش از build فرانت‌اند تنظیم کنید.",
      0,
      "configuration_error",
    );
  }

  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch {
    throw new ApiError("نشانی NEXT_PUBLIC_API_BASE_URL معتبر نیست.", 0, "configuration_error");
  }
  if (parsedBaseUrl.protocol !== "http:" && parsedBaseUrl.protocol !== "https:") {
    throw new ApiError("نشانی NEXT_PUBLIC_API_BASE_URL باید با http:// یا https:// آغاز شود.", 0, "configuration_error");
  }

  return `${baseUrl}/api/${path.replace(/^\/+/, "")}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  if (typeof window !== "undefined") {
    const token = window.sessionStorage.getItem("daftarak_token");
    if (token) headers.set("Authorization", `Token ${token}`);
  }

  let response: Response;
  const url = apiUrl(path);
  try {
    response = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("ارتباط با سرور برقرار نشد. نشانی API را بررسی کنید.", 0, "network_error");
  }

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body === null) {
    throw new ApiError("پاسخ سرور JSON معتبر نبود.", response.status, "invalid_response");
  }
  if (!response.ok) {
    const error = body && typeof body === "object" && "error" in body
      ? (body as { error: Partial<ApiErrorPayload> }).error
      : {};
    throw new ApiError(
      error.message || `درخواست با خطای ${response.status} روبه‌رو شد.`,
      response.status,
      error.code || "request_error",
      error.fields || {},
    );
  }
  return body as T;
}

const json = (value: unknown): string => JSON.stringify(value);

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<AuthResponse>("auth/login", { method: "POST", body: json({ username, password }) }),
    register: (username: string, password: string, email?: string) =>
      request<AuthResponse>("auth/register", {
        method: "POST",
        body: json(email ? { username, password, email } : { username, password }),
      }),
    me: () => request<{ user: User }>("auth/me"),
    updateEmail: (email: string) =>
      request<{ user: User }>("auth/me", { method: "PATCH", body: json({ email }) }),
    logout: () => request<void>("auth/logout", { method: "POST" }),
  },
  catalog: {
    page: (page = 1, categoryId?: number) => {
      const pageSize = 100;
      const filtered = categoryId
        ? localProducts.filter((product) => product.category.id === categoryId)
        : localProducts;
      const offset = (page - 1) * pageSize;
      return Promise.resolve({
        count: filtered.length,
        page,
        page_size: pageSize,
        results: filtered.slice(offset, offset + pageSize),
      } as Page<Product>);
    },
    all: async () => localProducts as Product[],
    product: (id: number) => {
      const product = localProducts.find((item) => item.id === id);
      return product
        ? Promise.resolve(product as Product)
        : Promise.reject(new ApiError("کالا پیدا نشد.", 404, "not_found"));
    },
  },
  cart: {
    get: () => request<Cart>("cart"),
    add: (product_id: number, quantity: number) =>
      request<Cart>("cart/items", { method: "POST", body: json({ product_id, quantity }) }),
    quantity: (itemId: number, quantity: number) =>
      request<Cart>(`cart/items/${itemId}`, { method: "PATCH", body: json({ quantity }) }),
    remove: (itemId: number) => request<void>(`cart/items/${itemId}`, { method: "DELETE" }),
  },
  orders: {
    page: (page = 1) => request<Page<Order>>(`orders?page=${page}&page_size=100`),
    detail: (id: number) => request<Order>(`orders/${id}`),
    create: () => request<Order>("orders", { method: "POST" }),
    cancel: (id: number) => request<Order>(`orders/${id}/cancel`, { method: "POST" }),
  },
  payments: {
    start: (orderId: number) => request<Payment>(`payments/${orderId}/start`, { method: "POST" }),
    detail: (paymentId: number) => request<Payment>(`payments/${paymentId}`),
  },
  inventory: {
    page: (page = 1) => request<Page<StockItem>>(`inventory/items?page=${page}&page_size=100`),
    set: (productId: number, on_hand: number) =>
      request<StockItem>(`inventory/items/${productId}`, { method: "PUT", body: json({ on_hand }) }),
  },
  reports: {
    sales: () => request<SalesReport>("reports/sales"),
  },
};

export function normalizePersianSearch(value: string): string {
  const digits = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹٠-٩]/g, (digit) => {
      const index = digits.indexOf(digit);
      return String(index < 10 ? index : index - 10);
    })
    .replace(/[\u0640\u200c\u200d\u200e\u200f\ufeff]/g, "")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("fa")
    .trim();
}

export const toman = (rial: number): string =>
  new Intl.NumberFormat("fa-IR").format(Math.floor(rial / 10));
