import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { accountsApi, cartApi } from '../api/services';
import {
  ApiException,
  getDataSourceMode,
  subscribeDataSourceMode,
  type DataSourceMode,
} from '../api/client';
import type { CartSummary, Product, User, UserRole } from '../types/domain';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}

export interface FlyToCartItem {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  imageUrl: string | null;
  illustrationKey: Product['illustration_key'];
}

interface AppContextValue {
  route: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  user: User | null;
  role: UserRole;
  authLoading: boolean;
  cart: CartSummary | null;
  cartLoading: boolean;
  refreshCart: () => Promise<void>;
  refreshSession: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<boolean>;
  notify: (message: string, kind?: ToastMessage['kind']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  dataSourceMode: DataSourceMode;
  /* Fly-to-cart motion target */
  cartTargetRef: React.RefObject<HTMLButtonElement | null>;
  flyItems: FlyToCartItem[];
  triggerFlyToCart: (
    sourceEl: HTMLElement | null,
    imageUrl: string | null,
    illustrationKey: Product['illustration_key'],
  ) => void;
  cartBumpKey: number;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseHash(): { path: string; searchParams: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return { path, searchParams: new URLSearchParams(queryPart) };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [{ path: route, searchParams }, setLocation] = useState(() => parseHash());
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>(() => getDataSourceMode());
  const [flyItems, setFlyItems] = useState<FlyToCartItem[]>([]);
  const [cartBumpKey, setCartBumpKey] = useState(0);
  const cartTargetRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return subscribeDataSourceMode(setDataSourceMode);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, kind: ToastMessage['kind'] = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, kind, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const triggerFlyToCart = useCallback(
    (
      sourceEl: HTMLElement | null,
      imageUrl: string | null,
      illustrationKey: Product['illustration_key'],
    ) => {
      if (!sourceEl || !cartTargetRef.current) {
        setCartBumpKey((k) => k + 1);
        return;
      }
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setCartBumpKey((k) => k + 1);
        return;
      }

      const startRect = sourceEl.getBoundingClientRect();
      const endRect = cartTargetRef.current.getBoundingClientRect();
      const id = Date.now() + Math.floor(Math.random() * 10000);

      setFlyItems((prev) => [
        ...prev,
        {
          id,
          startX: startRect.left + startRect.width / 2,
          startY: startRect.top + startRect.height / 2,
          endX: endRect.left + endRect.width / 2,
          endY: endRect.top + endRect.height / 2,
          imageUrl,
          illustrationKey,
        },
      ]);

      window.setTimeout(() => {
        setCartBumpKey((k) => k + 1);
        setFlyItems((prev) => prev.filter((item) => item.id !== id));
      }, 540);
    },
    [],
  );

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    window.location.hash = normalized;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setLocation(parseHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const refreshCart = useCallback(async () => {
    setCartLoading(true);
    try {
      const res = await cartApi.getCart();
      setCart(res.data);
    } catch {
      setCart(null);
    } finally {
      setCartLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await accountsApi.getSession();
      setUser(res.data);
      if (res.data) {
        const cartRes = await cartApi.getCart();
        setCart(cartRes.data);
      } else {
        setCart(null);
      }
    } catch {
      setUser(null);
      setCart(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const switchRole = useCallback(
    async (role: UserRole) => {
      try {
        const res = await accountsApi.switchPreviewRole(role);
        setUser(res.data);
        if (res.data) {
          const cartRes = await cartApi.getCart();
          setCart(cartRes.data);
          notify(
            role === 'MANAGER'
              ? 'حالت پیش‌نمایش به مدیر فروشگاه تغییر یافت.'
              : 'حالت پیش‌نمایش به مشتری تغییر یافت.',
            'info',
          );
          if (role === 'MANAGER') navigate('/admin');
          else if (route.startsWith('/admin')) navigate('/account');
        } else {
          setCart(null);
          notify('حالت پیش‌نمایش به مهمان تغییر یافت.', 'info');
          if (
            route.startsWith('/account') ||
            route.startsWith('/admin') ||
            route === '/checkout' ||
            route === '/cart'
          ) {
            navigate('/');
          }
        }
      } catch (err) {
        notify(err instanceof ApiException ? err.message : 'خطا در تغییر نقش پیش‌نمایش.', 'error');
      }
    },
    [navigate, notify, route],
  );

  const logout = useCallback(async () => {
    await accountsApi.logout();
    setUser(null);
    setCart(null);
    notify('با موفقیت از حساب کاربری خارج شدید.', 'success');
    navigate('/');
  }, [navigate, notify]);

  const addToCart = useCallback(
    async (productId: number, quantity = 1): Promise<boolean> => {
      if (!user) {
        notify('برای افزودن کالا به سبد خرید، ابتدا وارد حساب کاربری شوید.', 'info');
        navigate('/login');
        return false;
      }
      try {
        const res = await cartApi.addItem(productId, quantity);
        setCart(res.data);
        notify('کالا به سبد خرید اضافه شد.', 'success');
        return true;
      } catch (err) {
        notify(err instanceof ApiException ? err.message : 'خطا در افزودن به سبد خرید.', 'error');
        return false;
      }
    },
    [navigate, notify, user],
  );

  const role: UserRole = user ? user.role : 'GUEST';

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      searchParams,
      navigate,
      user,
      role,
      authLoading,
      cart,
      cartLoading,
      refreshCart,
      refreshSession,
      switchRole,
      logout,
      addToCart,
      notify,
      toasts,
      dismissToast,
      dataSourceMode,
      cartTargetRef,
      flyItems,
      triggerFlyToCart,
      cartBumpKey,
    }),
    [
      route,
      searchParams,
      navigate,
      user,
      role,
      authLoading,
      cart,
      cartLoading,
      refreshCart,
      refreshSession,
      switchRole,
      logout,
      addToCart,
      notify,
      toasts,
      dismissToast,
      dataSourceMode,
      flyItems,
      triggerFlyToCart,
      cartBumpKey,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
