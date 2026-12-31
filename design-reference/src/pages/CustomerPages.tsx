import React, { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react';
import { accountsApi, cartApi, ordersApi, paymentsApi } from '../api/services';
import { ApiException } from '../api/client';
import { ProductVisual } from '../components/ProductVisual';
import {
  EmptyState,
  ErrorBanner,
  InlineNotice,
  LoadingSkeleton,
  PageHeader,
  RoleGuardNotice,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import type { Address, OrderDetailView, OrderStatus, Payment } from '../types/domain';
import {
  formatCountdown,
  formatPersianDate,
  formatPersianDateTime,
  formatRial,
  formatToman,
  toPersianDigits,
} from '../utils/format';
import {
  ACTOR_ROLE_LABELS,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  REFUND_STATUS_META,
  RESERVATION_STATUS_META,
} from '../utils/labels';

/* ============================================================================
 * Shared Customer Area Shell
 * ============================================================================ */
const CustomerShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, navigate, user, logout, switchRole } = useApp();
  if (!user) {
    return (
      <RoleGuardNotice
        requiredRole="CUSTOMER"
        onAction={() => navigate('/login')}
        onSwitchPreview={() => void switchRole('CUSTOMER')}
      />
    );
  }

  const tabs = [
    { label: 'پیشخوان', to: '/account', match: (r: string) => r === '/account' },
    { label: 'سفارش‌ها', to: '/account/orders', match: (r: string) => r.startsWith('/account/orders') },
    { label: 'نشانی‌ها', to: '/account/addresses', match: (r: string) => r.startsWith('/account/addresses') },
    { label: 'پروفایل', to: '/account/profile', match: (r: string) => r.startsWith('/account/profile') },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <div className="bg-navy-grid rounded-[var(--radius-card)] p-5 text-canvas shadow-[var(--shadow-card)] lg:sticky lg:top-24">
          <div className="border-b border-canvas/15 pb-4">
            <p className="text-base font-extrabold text-canvas">{user.full_name}</p>
            <p className="ltr-inline mt-0.5 text-right text-xs text-canvas/70">{user.email}</p>
          </div>
          <nav className="no-scrollbar mt-3 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="منوی حساب کاربری">
            {tabs.map((tab) => (
              <button
                key={tab.to}
                type="button"
                onClick={() => navigate(tab.to)}
                className={`whitespace-nowrap shrink-0 rounded-[var(--radius-control)] px-3 py-2 text-right text-sm font-semibold transition-colors ${
                  tab.match(route)
                    ? 'bg-accent text-white'
                    : 'text-canvas/80 hover:bg-navy-deep hover:text-canvas'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void logout()}
              className="whitespace-nowrap shrink-0 rounded-[var(--radius-control)] px-3 py-2 text-right text-sm font-semibold text-accent-soft hover:bg-navy-deep lg:mt-2 lg:border-t lg:border-canvas/15 lg:pt-3"
            >
              خروج از حساب
            </button>
          </nav>
        </div>
      </aside>
      <div className="min-w-0 lg:col-span-9">{children}</div>
    </div>
  );
};

/* Live countdown hook for PENDING_PAYMENT orders */
function useDeadlineCountdown(isoDeadline?: string): number {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!isoDeadline) return;
    const tick = () => {
      const diff = Math.floor((new Date(isoDeadline).getTime() - Date.now()) / 1000);
      setRemaining(Math.max(0, diff));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [isoDeadline]);
  return remaining;
}

/* ============================================================================
 * 1. Customer Dashboard (/account)
 * ============================================================================ */
export const CustomerDashboardPage: React.FC = () => {
  const { navigate, user, cart } = useApp();
  const [orders, setOrders] = useState<OrderDetailView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    void ordersApi
      .listMyOrders()
      .then((res) => setOrders(res.data))
      .finally(() => setLoading(false));
  }, [user]);

  const pendingOrders = orders.filter((o) => o.status === 'PENDING_PAYMENT');
  const pendingRefunds = orders.filter((o) => o.payments.some((p) => p.refund_status === 'PENDING'));

  return (
    <CustomerShell>
      <PageHeader title="پیشخوان مشتری" subtitle="خلاصه سفارش‌ها، رزروهای فعال و وضعیت پرداخت‌های اخیر شما." />

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <p className="text-xs text-ink-muted">کل سفارش‌ها</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">{toPersianDigits(orders.length)}</p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <p className="text-xs text-ink-muted">در انتظار پرداخت</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-warning">
            {toPersianDigits(pendingOrders.length)}
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <p className="text-xs text-ink-muted">اقلام در سبد خرید</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-accent">
            {toPersianDigits(cart?.total_items ?? 0)}
          </p>
        </div>
      </div>

      {pendingRefunds.length > 0 && (
        <div className="mb-6">
          <InlineNotice tone="warning" title="بازپرداخت در انتظار اقدام">
            شما {toPersianDigits(pendingRefunds.length)} سفارش دارای وضعیت بازپرداخت PENDING دارید. برای جزئیات به تاریخچه سفارش‌ها مراجعه کنید.
          </InlineNotice>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">سفارش‌های اخیر</h2>
        <button
          type="button"
          onClick={() => navigate('/account/orders')}
          className="text-xs font-medium text-accent hover:underline"
        >
          مشاهده همه
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" rows={3} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="هنوز سفارشی ثبت نکرده‌اید"
          description="از فروشگاه دیدن کنید و اولین سفارش خود را ثبت نمایید."
          actionLabel="مشاهده محصولات"
          onAction={() => navigate('/catalog')}
        />
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          {orders.slice(0, 4).map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="ltr-inline font-mono font-medium text-ink">{order.order_number}</span>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span className={`font-medium ${statusMeta.toneClass}`}>{statusMeta.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {formatPersianDate(order.created_at)} · {toPersianDigits(order.items.length)} قلم کالا
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="tabular-nums text-sm font-semibold text-ink">
                    {formatToman(order.total_rial)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/account/orders/${order.order_number}`)}
                    className="whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    جزئیات
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </CustomerShell>
  );
};

/* ============================================================================
 * 2. Profile Management (/account/profile)
 * ============================================================================ */
export const ProfilePage: React.FC = () => {
  const { user, refreshSession, notify } = useApp();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setPhone(user.phone);
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await accountsApi.updateProfile({ full_name: fullName, phone });
      await refreshSession();
      notify('اطلاعات حساب کاربری با موفقیت به‌روز شد.', 'success');
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در ذخیره اطلاعات.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerShell>
      <PageHeader title="اطلاعات حساب کاربری" subtitle="مشخصات فردی و شماره تماس ثبت‌شده در دفترک." />

      <form onSubmit={handleSave} className="max-w-xl space-y-5 rounded-[var(--radius-card)] border border-line bg-surface p-6">
        {error && <ErrorBanner message={error} />}

        <div>
          <label htmlFor="prof-name" className="mb-1.5 block text-sm font-medium text-ink">
            نام و نام خانوادگی
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="prof-phone" className="mb-1.5 block text-sm font-medium text-ink">
            شماره همراه
          </label>
          <input
            id="prof-phone"
            type="tel"
            required
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-ink-muted">ایمیل (غیرقابل تغییر)</p>
            <p className="ltr-inline mt-1 text-right font-mono text-ink-secondary">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">نقش کاربری</p>
            <p className="mt-1 font-medium text-ink">
              {user ? ACTOR_ROLE_LABELS[user.role] : '-'}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-[var(--radius-control)] bg-accent px-6 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
        </button>
      </form>
    </CustomerShell>
  );
};

/* ============================================================================
 * 3. Address Management (/account/addresses)
 * ============================================================================ */
export const AddressesPage: React.FC = () => {
  const { user, notify } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    recipient_name: '',
    phone: '',
    province: 'تهران',
    city: 'تهران',
    street_address: '',
    postal_code: '',
    is_default: false,
  });

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await accountsApi.listAddresses();
      setAddresses(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const openNew = () => {
    setEditingId(null);
    setForm({
      recipient_name: user?.full_name ?? '',
      phone: user?.phone ?? '',
      province: 'تهران',
      city: 'تهران',
      street_address: '',
      postal_code: '',
      is_default: addresses.length === 0,
    });
    setError(null);
    setShowForm(true);
  };

  const openEdit = (addr: Address) => {
    setEditingId(addr.id);
    setForm({
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      province: addr.province,
      city: addr.city,
      street_address: addr.street_address,
      postal_code: addr.postal_code,
      is_default: addr.is_default,
    });
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await accountsApi.saveAddress(form, editingId ?? undefined);
      notify(editingId ? 'نشانی به‌روزرسانی شد.' : 'نشانی جدید ثبت شد.', 'success');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در ثبت نشانی.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await accountsApi.deleteAddress(id);
      notify('نشانی حذف شد.', 'info');
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در حذف نشانی.', 'error');
    }
  };

  return (
    <CustomerShell>
      <PageHeader
        title="نشانی‌های ارسال"
        subtitle="در هنگام ثبت سفارش، یک رونوشت ثابت (Snapshot) از نشانی انتخاب‌شده روی سفارش ذخیره می‌شود."
        action={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>افزودن نشانی</span>
          </button>
        }
      />

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-6"
        >
          <h2 className="text-base font-bold text-ink">{editingId ? 'ویرایش نشانی' : 'ثبت نشانی جدید'}</h2>
          {error && <ErrorBanner message={error} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="addr-name" className="mb-1 block text-xs font-medium text-ink">
                نام گیرنده
              </label>
              <input
                id="addr-name"
                required
                value={form.recipient_name}
                onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="addr-phone" className="mb-1 block text-xs font-medium text-ink">
                شماره همراه
              </label>
              <input
                id="addr-phone"
                required
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="addr-province" className="mb-1 block text-xs font-medium text-ink">
                استان
              </label>
              <input
                id="addr-province"
                required
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="addr-city" className="mb-1 block text-xs font-medium text-ink">
                شهر
              </label>
              <input
                id="addr-city"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="addr-street" className="mb-1 block text-xs font-medium text-ink">
                نشانی کامل پستی
              </label>
              <input
                id="addr-street"
                required
                value={form.street_address}
                onChange={(e) => setForm({ ...form, street_address: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="addr-postal" className="mb-1 block text-xs font-medium text-ink">
                کد پستی ۱۰ رقمی
              </label>
              <input
                id="addr-postal"
                required
                dir="ltr"
                maxLength={10}
                value={form.postal_code}
                onChange={(e) => setForm({ ...form, postal_code: e.target.value.replace(/\D/g, '') })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 font-mono text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-ink-secondary">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                className="h-4 w-4 rounded border-line-strong text-accent"
              />
              <span>به‌عنوان نشانی پیش‌فرض ثبت شود</span>
            </label>
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="h-10 rounded-[var(--radius-control)] bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover"
            >
              ذخیره نشانی
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-10 rounded-[var(--radius-control)] border border-line-strong px-5 text-sm text-ink hover:bg-surface-muted"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSkeleton variant="table" rows={2} />
      ) : addresses.length === 0 ? (
        <EmptyState
          title="نشانی ثبت نشده است"
          description="برای ادامه فرآیند خرید، حداقل یک نشانی تحویل ثبت کنید."
          actionLabel="ثبت اولین نشانی"
          onAction={openNew}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="flex flex-col justify-between rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{addr.recipient_name}</span>
                  {addr.is_default && <span className="text-xs font-medium text-accent">پیش‌فرض</span>}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {addr.province}، {addr.city}، {addr.street_address}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  کد پستی: <span className="ltr-inline font-mono">{addr.postal_code}</span> · تماس:{' '}
                  <span className="ltr-inline font-mono">{addr.phone}</span>
                </p>
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-line pt-3 text-xs">
                <button type="button" onClick={() => openEdit(addr)} className="font-medium text-accent hover:underline">
                  ویرایش
                </button>
                <button type="button" onClick={() => void handleDelete(addr.id)} className="text-danger hover:underline">
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerShell>
  );
};

/* ============================================================================
 * 4. Shopping Cart Page (/cart)
 * ============================================================================ */
export const CartPage: React.FC = () => {
  const { user, cart, cartLoading, refreshCart, navigate, notify, switchRole } = useApp();
  const [busyId, setBusyId] = useState<number | null>(null);

  if (!user) {
    return (
      <RoleGuardNotice
        requiredRole="CUSTOMER"
        onAction={() => navigate('/login')}
        onSwitchPreview={() => void switchRole('CUSTOMER')}
      />
    );
  }

  const updateQty = async (itemId: number, qty: number) => {
    setBusyId(itemId);
    try {
      await cartApi.updateItemQuantity(itemId, qty);
      await refreshCart();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در تغییر تعداد.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (itemId: number) => {
    setBusyId(itemId);
    try {
      await cartApi.removeItem(itemId);
      await refreshCart();
      notify('کالا از سبد خرید حذف شد.', 'info');
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در حذف کالا.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="سبد خرید"
        subtitle="موجودی کالا در سبد خرید رزرو نمی‌شود و هنگام ثبت نهایی سفارش به‌صورت تراکنشی بررسی و رزرو خواهد شد."
      />

      {cartLoading && !cart ? (
        <LoadingSkeleton variant="table" rows={3} />
      ) : !cart || cart.items.length === 0 ? (
        <EmptyState
          title="سبد خرید شما خالی است"
          description="دفترها، نوشت‌افزار و لوازم میز کار را ببینید و اقلام موردنظرتان را اضافه کنید."
          actionLabel="رفتن به فروشگاه"
          onAction={() => navigate('/catalog')}
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.has_issues && (
              <InlineNotice tone="warning" title="نیازمند بررسی موجودی">
                برخی اقلام سبد خرید ناموجود، غیرفعال یا بیش از موجودی انبار هستند. لطفاً پیش از ادامه آن‌ها را اصلاح کنید.
              </InlineNotice>
            )}

            <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              {cart.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <button
                    type="button"
                    onClick={() => navigate(`/products/${item.product.slug}`)}
                    className="h-24 w-28 shrink-0 overflow-hidden rounded-[var(--radius-inner)]"
                  >
                    <ProductVisual
                      name={item.product.name}
                      imageUrl={item.product.image_url}
                      illustrationKey={item.product.illustration_key}
                      className="h-full w-full"
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/products/${item.product.slug}`)}
                      className="text-right text-sm font-semibold text-ink hover:text-accent"
                    >
                      {item.product.name}
                    </button>
                    <p className="mt-1 text-xs text-ink-muted">
                      قیمت واحد: {formatToman(item.product.price_rial)} · قابل خرید:{' '}
                      {toPersianDigits(item.product.available_qty)}
                    </p>
                    {item.availability_issue && (
                      <p className="mt-1.5 text-xs font-medium text-danger">{item.availability_issue}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className="tabular-nums text-sm font-bold text-ink">
                      {formatToman(item.line_total_rial)}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-line-strong">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void updateQty(item.id, item.quantity - 1)}
                          aria-label="کاهش تعداد"
                          className="flex h-full w-8 items-center justify-center hover:bg-surface-muted disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-8 text-center text-xs font-semibold">
                          {toPersianDigits(item.quantity)}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === item.id || item.quantity >= item.product.available_qty}
                          onClick={() => void updateQty(item.id, item.quantity + 1)}
                          aria-label="افزایش تعداد"
                          className="flex h-full w-8 items-center justify-center hover:bg-surface-muted disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void removeItem(item.id)}
                        aria-label="حذف از سبد"
                        className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="mb-4 text-base font-bold text-ink">خلاصه سبد خرید</h2>
            <dl className="space-y-3 border-b border-line pb-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">جمع اقلام ({toPersianDigits(cart.total_items)})</dt>
                <dd className="tabular-nums font-medium text-ink">{formatToman(cart.subtotal_rial)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">هزینه ارسال</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {cart.shipping_rial === 0 ? 'رایگان' : formatToman(cart.shipping_rial)}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-ink">مبلغ قابل پرداخت</span>
              <span className="tabular-nums text-lg font-bold text-ink">{formatToman(cart.total_rial)}</span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              هزینه ارسال نهایی بر اساس محاسبه سرور در فاکتور لحاظ می‌شود.
            </p>
            <button
              type="button"
              disabled={cart.has_issues}
              onClick={() => navigate('/checkout')}
              className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>ادامه و ثبت سفارش</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 5. Checkout Page (/checkout) — OP-12 Create Order & Reserve Stock
 * ============================================================================ */
export const CheckoutPage: React.FC = () => {
  const { user, cart, refreshCart, navigate, notify, switchRole } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    void accountsApi
      .listAddresses()
      .then((res) => {
        setAddresses(res.data);
        const def = res.data.find((a) => a.is_default) ?? res.data[0];
        setSelectedAddressId(def?.id ?? null);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <RoleGuardNotice
        requiredRole="CUSTOMER"
        onAction={() => navigate('/login')}
        onSwitchPreview={() => void switchRole('CUSTOMER')}
      />
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        title="سبد خرید شما خالی است"
        description="برای تکمیل سفارش ابتدا کالایی به سبد خرید اضافه کنید."
        actionLabel="بازگشت به فروشگاه"
        onAction={() => navigate('/catalog')}
      />
    );
  }

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('لطفاً یک نشانی تحویل انتخاب کنید.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const orderRes = await ordersApi.createOrderFromCart(selectedAddressId, note);
      await refreshCart();
      const payRes = await paymentsApi.initiatePayment(orderRes.data.order_number);
      notify('سفارش ثبت شد و رزرو موجودی تا پایان مهلت پرداخت ثبت‌شده توسط سرور فعال است.', 'success');
      navigate(`/payments/${payRes.data.payment.authority}`);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'ثبت سفارش با خطا مواجه شد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="تأیید و ثبت سفارش"
        subtitle="پس از ثبت سفارش، موجودی اقلام به‌صورت تراکنشی تا پایان مهلت پرداخت ثبت‌شده در سرور رزرو می‌شود."
      />

      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} />
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">انتخاب نشانی تحویل</h2>
              <button
                type="button"
                onClick={() => navigate('/account/addresses')}
                className="text-xs font-medium text-accent hover:underline"
              >
                مدیریت نشانی‌ها
              </button>
            </div>

            {loading ? (
              <LoadingSkeleton variant="table" rows={2} />
            ) : addresses.length === 0 ? (
              <InlineNotice tone="warning" title="نشانی ثبت نشده">
                پیش از ثبت سفارش لازم است یک نشانی تحویل در حساب کاربری خود اضافه کنید.
              </InlineNotice>
            ) : (
              <div className="space-y-3">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-inner)] border p-4 transition-colors ${
                        selected ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-surface-muted'
                      }`}
                    >
                      <input
                        type="radio"
                        name="shipping-address"
                        checked={selected}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 h-4 w-4 text-accent"
                      />
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-semibold text-ink">{addr.recipient_name}</p>
                        <p className="mt-1 text-ink-secondary">
                          {addr.province}، {addr.city}، {addr.street_address}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          کد پستی: <span className="ltr-inline font-mono">{addr.postal_code}</span>
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
            <label htmlFor="order-note" className="mb-2 block text-base font-bold text-ink">
              یادداشت سفارش (اختیاری)
            </label>
            <textarea
              id="order-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: تحویل در ساعات اداری..."
              className="w-full rounded-[var(--radius-control)] border border-line-strong p-3 text-sm focus:border-accent focus:outline-none"
            />
          </section>
        </div>

        <aside className="rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:sticky lg:top-24 lg:col-span-4">
          <h2 className="mb-4 text-base font-bold text-ink">اقلام سفارش</h2>
          <ul className="divide-y divide-line border-b border-line pb-3 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-ink-secondary">
                  {item.product.name} × {toPersianDigits(item.quantity)}
                </span>
                <span className="tabular-nums shrink-0 font-medium text-ink">
                  {formatToman(item.line_total_rial, false)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">هزینه ارسال</dt>
              <dd className="tabular-nums text-ink">
                {cart.shipping_rial === 0 ? 'رایگان' : formatToman(cart.shipping_rial)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
              <dt>مبلغ نهایی</dt>
              <dd className="tabular-nums">{formatToman(cart.total_rial)}</dd>
            </div>
          </dl>

          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            مبلغ در قرارداد بک‌اند: <span className="tabular-nums">{formatRial(cart.total_rial)}</span>. پرداخت از طریق درگاه آزمایشی (Sandbox) و بدون دریافت اطلاعات کارت بانکی انجام می‌شود.
          </p>

          <button
            type="button"
            disabled={submitting || !selectedAddressId || cart.has_issues}
            onClick={() => void handlePlaceOrder()}
            className="mt-5 h-11 w-full rounded-[var(--radius-control)] bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting ? 'در حال رزرو موجودی و ثبت...' : 'ثبت سفارش و انتقال به درگاه آزمایشی'}
          </button>
        </aside>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. Order History Page (/account/orders)
 * ============================================================================ */
export const OrderHistoryPage: React.FC = () => {
  const { user, navigate } = useApp();
  const [orders, setOrders] = useState<OrderDetailView[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    void ordersApi
      .listMyOrders(statusFilter === 'ALL' ? undefined : statusFilter)
      .then((res) => setOrders(res.data))
      .finally(() => setLoading(false));
  }, [user, statusFilter]);

  const filters: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'همه' },
    { value: 'PENDING_PAYMENT', label: 'در انتظار پرداخت' },
    { value: 'PAID', label: 'پرداخت‌شده' },
    { value: 'PROCESSING', label: 'در حال آماده‌سازی' },
    { value: 'DELIVERED', label: 'تحویل‌شده' },
    { value: 'CANCELLED', label: 'لغوشده' },
    { value: 'EXPIRED', label: 'منقضی‌شده' },
  ];

  return (
    <CustomerShell>
      <PageHeader title="تاریخچه سفارش‌ها" subtitle="پیگیری وضعیت رزرو، پرداخت، ارسال و بازپرداخت سفارش‌ها." />

      <div className="mb-6 flex gap-1.5 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatusFilter(f.value)}
            className={`whitespace-nowrap shrink-0 rounded-[var(--radius-control)] px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === f.value
                ? 'bg-accent text-white'
                : 'bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="سفارشی در این وضعیت یافت نشد"
          description="فیلتر وضعیت را تغییر دهید یا سفارش جدیدی ثبت کنید."
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[640px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">شماره سفارش</th>
                <th className="px-4 py-3 font-medium">تاریخ ثبت</th>
                <th className="px-4 py-3 font-medium">وضعیت سفارش</th>
                <th className="px-4 py-3 font-medium">بازپرداخت</th>
                <th className="px-4 py-3 font-medium">مبلغ کل</th>
                <th className="px-4 py-3 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                const refundPay = order.payments.find((p) => p.refund_status !== 'NONE');
                const refundMeta = refundPay ? REFUND_STATUS_META[refundPay.refund_status] : null;
                return (
                  <tr key={order.id} className="hover:bg-canvas/70">
                    <td className="ltr-inline px-4 py-3 text-right font-mono text-xs font-medium text-ink">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">{formatPersianDate(order.created_at)}</td>
                    <td className={`px-4 py-3 text-xs font-medium ${statusMeta.toneClass}`}>{statusMeta.label}</td>
                    <td className="px-4 py-3 text-xs">
                      {refundMeta ? (
                        <span className={refundMeta.toneClass}>{refundMeta.label}</span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-3 font-semibold text-ink">
                      {formatToman(order.total_rial)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/account/orders/${order.order_number}`)}
                        className="whitespace-nowrap text-xs font-medium text-accent hover:underline"
                      >
                        مشاهده جزئیات
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </CustomerShell>
  );
};

/* ============================================================================
 * 7. Order Details Page (/account/orders/:orderNumber)
 * ============================================================================ */
export const OrderDetailPage: React.FC<{ orderNumber: string }> = ({ orderNumber }) => {
  const { user, navigate, notify } = useApp();
  const [order, setOrder] = useState<OrderDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.getOrderByNumber(orderNumber);
      setOrder(res.data);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در دریافت جزئیات سفارش.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user, orderNumber]);

  const remaining = useDeadlineCountdown(order?.status === 'PENDING_PAYMENT' ? order.payment_deadline_at : undefined);

  const handlePayNow = async () => {
    if (!order) return;
    setActing(true);
    try {
      const res = await paymentsApi.initiatePayment(order.order_number);
      notify(
        res.data.reused
          ? 'تلاش پرداخت معلق قبلی بازیابی شد (جلوگیری از تراکنش تکراری).'
          : 'شناسه پرداخت آزمایشی جدید ایجاد شد.',
        'info',
      );
      navigate(`/payments/${res.data.payment.authority}`);
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در آغاز پرداخت.', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setActing(true);
    try {
      const res = await ordersApi.cancelOrder(order.order_number, 'لغو توسط مشتری از صفحه جزئیات سفارش');
      setOrder(res.data);
      notify(
        order.status === 'PAID'
          ? 'سفارش لغو شد، موجودی بازگردانده شد و بازپرداخت در وضعیت PENDING ثبت گردید.'
          : 'سفارش لغو شد و رزرو موجودی آزاد گردید.',
        'success',
      );
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'امکان لغو این سفارش وجود ندارد.', 'error');
    } finally {
      setActing(false);
    }
  };

  return (
    <CustomerShell>
      {loading ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : error || !order ? (
        <ErrorBanner message={error ?? 'سفارش یافت نشد.'} onRetry={() => void load()} />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={`سفارش ${order.order_number}`}
            subtitle={`ثبت‌شده در ${formatPersianDateTime(order.created_at)} · وضعیت فعلی: ${ORDER_STATUS_META[order.status].label}`}
            action={
              <button
                type="button"
                onClick={() => navigate('/account/orders')}
                className="text-sm font-medium text-accent hover:underline"
              >
                بازگشت به فهرست
              </button>
            }
          />

          <InlineNotice
            tone={
              order.status === 'PAID' || order.status === 'DELIVERED'
                ? 'success'
                : order.status === 'CANCELLED'
                ? 'danger'
                : order.status === 'PENDING_PAYMENT'
                ? 'warning'
                : 'info'
            }
            title={ORDER_STATUS_META[order.status].label}
          >
            <p>{ORDER_STATUS_META[order.status].description}</p>
            {order.status === 'PENDING_PAYMENT' && (
              <p className="mt-2 font-medium text-ink">
                زمان باقی‌مانده تا انقضای رزرو:{' '}
                <span className="tabular-nums font-mono">{formatCountdown(remaining)}</span>
              </p>
            )}
          </InlineNotice>

          {/* Actions */}
          {(order.status === 'PENDING_PAYMENT' || order.status === 'PAID') && (
            <div className="flex flex-wrap gap-3">
              {order.status === 'PENDING_PAYMENT' && (
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => void handlePayNow()}
                  className="h-10 rounded-[var(--radius-control)] bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  پرداخت از طریق درگاه آزمایشی
                </button>
              )}
              <button
                type="button"
                disabled={acting}
                onClick={() => void handleCancel()}
                className="h-10 rounded-[var(--radius-control)] border border-danger/40 bg-surface px-5 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-50"
              >
                {order.status === 'PAID' ? 'لغو سفارش (بازپرداخت PENDING)' : 'لغو سفارش و آزادسازی رزرو'}
              </button>
            </div>
          )}

          {/* Items Table */}
          <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
            <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">اقلام سفارش (قیمت ثابت‌شده)</h2>
            <table className="w-full min-w-[520px] text-right text-sm">
              <thead className="bg-navy text-xs text-canvas">
                <tr>
                  <th className="px-5 py-2.5 font-medium">نام کالا</th>
                  <th className="px-5 py-2.5 font-medium">تعداد</th>
                  <th className="px-5 py-2.5 font-medium">قیمت واحد</th>
                  <th className="px-5 py-2.5 font-medium">جمع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{item.product_name_snapshot}</p>
                      <p className="ltr-inline text-right font-mono text-[11px] text-ink-muted">
                        {item.product_sku_snapshot}
                      </p>
                    </td>
                    <td className="tabular-nums px-5 py-3">{toPersianDigits(item.quantity)}</td>
                    <td className="tabular-nums px-5 py-3">{formatToman(item.unit_price_rial)}</td>
                    <td className="tabular-nums px-5 py-3 font-semibold">{formatToman(item.line_total_rial)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-col items-end gap-1 border-t border-line bg-surface-muted/50 px-5 py-4 text-sm">
              <p className="text-ink-secondary">
                هزینه ارسال: {order.shipping_rial === 0 ? 'رایگان' : formatToman(order.shipping_rial)}
              </p>
              <p className="tabular-nums text-base font-bold text-ink">مبلغ کل: {formatToman(order.total_rial)}</p>
              <p className="tabular-nums text-[11px] text-ink-muted">معادل ریالی ثبت‌شده: {formatRial(order.total_rial)}</p>
            </div>
          </section>

          {/* Reservations & Payments */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="mb-3 text-sm font-bold text-ink">وضعیت رزرو موجودی</h2>
              {order.reservations.length === 0 ? (
                <p className="text-xs text-ink-muted">رکورد رزرو فعالی وجود ندارد.</p>
              ) : (
                <ul className="divide-y divide-line text-xs">
                  {order.reservations.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div>
                        <p className="font-medium text-ink">{r.product_name}</p>
                        <p className="text-ink-muted">{toPersianDigits(r.quantity)} عدد</p>
                      </div>
                      <span className={`font-medium ${RESERVATION_STATUS_META[r.status].toneClass}`}>
                        {RESERVATION_STATUS_META[r.status].label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="mb-3 text-sm font-bold text-ink">تلاش‌های پرداخت</h2>
              {order.payments.length === 0 ? (
                <p className="text-xs text-ink-muted">هنوز تلاش پرداختی ثبت نشده است.</p>
              ) : (
                <ul className="divide-y divide-line text-xs">
                  {order.payments.map((p) => (
                    <li key={p.id} className="space-y-1 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ltr-inline font-mono text-ink">{p.authority}</span>
                        <span className={`font-medium ${PAYMENT_STATUS_META[p.status].toneClass}`}>
                          {PAYMENT_STATUS_META[p.status].label}
                        </span>
                      </div>
                      {p.refund_status !== 'NONE' && (
                        <p className={`font-medium ${REFUND_STATUS_META[p.refund_status].toneClass}`}>
                          {REFUND_STATUS_META[p.refund_status].label}
                        </p>
                      )}
                      {p.refund_note && <p className="text-ink-muted">{p.refund_note}</p>}
                      <button
                        type="button"
                        onClick={() => navigate(`/payments/${p.authority}`)}
                        className="text-accent hover:underline"
                      >
                        مشاهده صفحه وضعیت پرداخت
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Order Status History */}
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="mb-4 text-sm font-bold text-ink">تاریخچه تغییر وضعیت‌ها</h2>
            <ol className="divide-y divide-line text-sm">
              {order.history.map((h) => (
                <li key={h.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {h.from_status ? `${ORDER_STATUS_META[h.from_status].label} ← ` : ''}
                      <span className={ORDER_STATUS_META[h.to_status].toneClass}>
                        {ORDER_STATUS_META[h.to_status].label}
                      </span>
                    </span>
                    <span className="text-xs text-ink-muted">
                      {ACTOR_ROLE_LABELS[h.actor_role]} · {formatPersianDateTime(h.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{h.note}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Shipping Snapshot */}
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 text-sm">
            <h2 className="mb-2 text-sm font-bold text-ink">نشانی ثبت‌شده روی سفارش (Snapshot)</h2>
            <p className="text-ink-secondary">
              {order.address_snapshot.recipient_name} · {order.address_snapshot.province}،{' '}
              {order.address_snapshot.city}، {order.address_snapshot.street_address}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              کد پستی: <span className="ltr-inline font-mono">{order.address_snapshot.postal_code}</span> · تماس:{' '}
              <span className="ltr-inline font-mono">{order.address_snapshot.phone}</span>
            </p>
          </section>
        </div>
      )}
    </CustomerShell>
  );
};

/* ============================================================================
 * 8. Payment Status & Sandbox Gateway (/payments/:authority)
 * ============================================================================ */
export const PaymentStatusPage: React.FC<{ authority: string }> = ({ authority }) => {
  const { user, navigate, notify, switchRole } = useApp();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [order, setOrder] = useState<OrderDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await paymentsApi.getPaymentByAuthority(authority);
      setPayment(res.data.payment);
      setOrder(res.data.order);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'تراکنش یافت نشد.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user, authority]);

  if (!user) {
    return (
      <RoleGuardNotice
        requiredRole="CUSTOMER"
        onAction={() => navigate('/login')}
        onSwitchPreview={() => void switchRole('CUSTOMER')}
      />
    );
  }

  const sendCallback = async (outcome: 'SUCCEEDED' | 'FAILED' | 'CANCELLED') => {
    setVerifying(true);
    setError(null);
    try {
      const res = await paymentsApi.verifySandboxCallback(authority, outcome);
      setPayment(res.data.payment);
      setOrder(res.data.order);
      setServerMessage(res.data.message);
      notify(res.data.message, res.data.idempotent_replay ? 'info' : outcome === 'SUCCEEDED' ? 'success' : 'error');
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در استعلام درگاه آزمایشی.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="table" rows={4} />;
  if (error || !payment || !order) {
    return <ErrorBanner message={error ?? 'تراکنش یافت نشد.'} onRetry={() => void load()} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="وضعیت پرداخت و درگاه آزمایشی"
        subtitle="نتیجه پرداخت تنها پس از تأیید سمت سرور (Mock API / Django) نمایش داده می‌شود."
      />

      <InlineNotice tone="info" title="امنیت اطلاعات بانکی">
        دفترک هرگز شماره کارت، رمز دوم یا CVV2 را دریافت، ذخیره یا لاگ نمی‌کند. این صفحه صرفاً برای آزمایش چرخه OP-13 و OP-14 در محیط Sandbox طراحی شده است.
      </InlineNotice>

      {serverMessage && (
        <InlineNotice tone={payment.status === 'SUCCEEDED' ? 'success' : 'warning'} title="پاسخ سرور">
          {serverMessage}
        </InlineNotice>
      )}

      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
        <dl className="divide-y divide-line text-sm">
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">شماره سفارش</dt>
            <dd className="ltr-inline font-mono font-medium text-ink">{order.order_number}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">شناسه authority</dt>
            <dd className="ltr-inline font-mono text-xs text-ink">{payment.authority}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">وضعیت پرداخت</dt>
            <dd className={`font-semibold ${PAYMENT_STATUS_META[payment.status].toneClass}`}>
              {PAYMENT_STATUS_META[payment.status].label}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">وضعیت سفارش</dt>
            <dd className={`font-semibold ${ORDER_STATUS_META[order.status].toneClass}`}>
              {ORDER_STATUS_META[order.status].label}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">وضعیت بازپرداخت</dt>
            <dd className={`font-semibold ${REFUND_STATUS_META[payment.refund_status].toneClass}`}>
              {REFUND_STATUS_META[payment.refund_status].label}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-ink-muted">مبلغ پرداخت</dt>
            <dd className="text-left">
              <span className="tabular-nums block font-bold text-ink">{formatToman(payment.amount_rial)}</span>
              <span className="tabular-nums text-[11px] text-ink-muted">{formatRial(payment.amount_rial)}</span>
            </dd>
          </div>
          {payment.gateway_ref_id && (
            <div className="flex items-center justify-between py-3">
              <dt className="text-ink-muted">کد رهگیری درگاه</dt>
              <dd className="ltr-inline font-mono text-ink">{payment.gateway_ref_id}</dd>
            </div>
          )}
        </dl>

        {/* Sandbox server-side callback triggers */}
        <div className="mt-6 border-t border-line pt-5">
          <p className="mb-3 text-xs font-medium text-ink-muted">
            ارسال پاسخ آزمایشی از درگاه Sandbox به بک‌اند (بدون تغییر مستقیم وضعیت در فرانت‌اند):
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void sendCallback('SUCCEEDED')}
              className="h-10 rounded-[var(--radius-control)] bg-success px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {payment.status === 'SUCCEEDED' ? 'تست بازگشت تکراری (Idempotent)' : 'تأیید پرداخت موفق در سرور'}
            </button>
            <button
              type="button"
              disabled={verifying || payment.status === 'SUCCEEDED'}
              onClick={() => void sendCallback('FAILED')}
              className="h-10 rounded-[var(--radius-control)] border border-danger/40 px-4 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-40"
            >
              خطای درگاه
            </button>
            <button
              type="button"
              disabled={verifying || payment.status === 'SUCCEEDED'}
              onClick={() => void sendCallback('CANCELLED')}
              className="h-10 rounded-[var(--radius-control)] border border-line-strong px-4 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-40"
            >
              لغو در درگاه
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(`/account/orders/${order.order_number}`)}
          className="text-sm font-medium text-accent hover:underline"
        >
          مشاهده جزئیات کامل سفارش و تاریخچه وضعیت‌ها
        </button>
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="text-sm text-ink-secondary hover:text-ink"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    </div>
  );
};
