import React, { useEffect, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { accountsApi, catalogApi, inventoryApi, ordersApi, paymentsApi, reportsApi } from '../api/services';
import { ApiException } from '../api/client';
import {
  EmptyState,
  ErrorBanner,
  InlineNotice,
  LoadingSkeleton,
  PageHeader,
  RoleGuardNotice,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import type {
  Category,
  OrderDetailView,
  OrderStatus,
  OrderStatusHistory,
  Payment,
  Product,
  ProductView,
  SalesReport,
  StockMovement,
  StockReservation,
} from '../types/domain';
import {
  downloadCsvFile,
  formatPersianDate,
  formatPersianDateTime,
  formatRial,
  formatToman,
  toPersianDigits,
} from '../utils/format';
import {
  ACTOR_ROLE_LABELS,
  ALLOWED_MANAGER_TRANSITIONS,
  MOVEMENT_TYPE_LABELS,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  REFUND_STATUS_META,
  RESERVATION_STATUS_META,
} from '../utils/labels';

/* ============================================================================
 * Shared Store Manager Shell
 * ============================================================================ */
const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, navigate, role, switchRole } = useApp();

  if (role !== 'MANAGER') {
    return (
      <RoleGuardNotice
        requiredRole="MANAGER"
        onAction={() => navigate('/login')}
        onSwitchPreview={() => void switchRole('MANAGER')}
      />
    );
  }

  const navItems = [
    { label: 'نمای کلی', to: '/admin', match: (r: string) => r === '/admin' },
    { label: 'محصولات', to: '/admin/products', match: (r: string) => r.startsWith('/admin/products') },
    { label: 'دسته‌بندی‌ها', to: '/admin/categories', match: (r: string) => r.startsWith('/admin/categories') },
    { label: 'انبار و رزروها', to: '/admin/inventory', match: (r: string) => r.startsWith('/admin/inventory') },
    { label: 'سفارش‌ها', to: '/admin/orders', match: (r: string) => r.startsWith('/admin/orders') },
    { label: 'تاریخچه وضعیت‌ها', to: '/admin/order-history', match: (r: string) => r.startsWith('/admin/order-history') },
    { label: 'پرداخت و بازپرداخت', to: '/admin/payments', match: (r: string) => r.startsWith('/admin/payments') },
    { label: 'گزارش‌های فروش', to: '/admin/reports', match: (r: string) => r.startsWith('/admin/reports') },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <aside className="lg:col-span-3 xl:col-span-2">
        <div className="bg-navy-grid rounded-[var(--radius-card)] p-4 text-canvas shadow-[var(--shadow-card)] lg:sticky lg:top-24">
          <p className="mb-3 border-b border-canvas/15 pb-2.5 text-xs font-bold text-canvas/80">
            پنل مدیریت فروشگاه
          </p>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="منوی مدیریت">
            {navItems.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`whitespace-nowrap shrink-0 rounded-[var(--radius-control)] px-3 py-2 text-right text-sm font-semibold transition-colors ${
                  item.match(route)
                    ? 'bg-accent text-white'
                    : 'text-canvas/80 hover:bg-navy-deep hover:text-canvas'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</div>
    </div>
  );
};

/* ============================================================================
 * 1. Admin Overview (/admin)
 * ============================================================================ */
export const AdminOverviewPage: React.FC = () => {
  const { navigate, notify } = useApp();
  const [report, setReport] = useState<SalesReport | null>(null);
  const [orders, setOrders] = useState<OrderDetailView[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningScheduler, setRunningScheduler] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [repRes, ordRes] = await Promise.all([reportsApi.getSalesReport(), ordersApi.listAllOrders()]);
      setReport(repRes.data);
      setOrders(ordRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleScheduler = async () => {
    setRunningScheduler(true);
    try {
      const res = await ordersApi.runScheduler(true);
      notify(
        `زمان‌بند اجرا شد: ${toPersianDigits(res.data.expired_orders_count)} سفارش منقضی و ${toPersianDigits(res.data.released_reservations_count)} رزرو آزاد شد.`,
        'success',
      );
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در اجرای زمان‌بند.', 'error');
    } finally {
      setRunningScheduler(false);
    }
  };

  const maxRevenue = Math.max(1, ...(report?.daily_series.map((d) => d.revenue_rial) ?? [1]));

  return (
    <AdminShell>
      <PageHeader
        title="نمای کلی مدیریت"
        subtitle="پایش فروش، رزروهای فعال، کمبود موجودی و بازپرداخت‌های در انتظار اقدام."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={runningScheduler}
              onClick={() => void handleScheduler()}
              className="h-9 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-50"
            >
              اجرای زمان‌بند انقضا (OP-15)
            </button>
            <button
              type="button"
              onClick={() => {
                accountsApi.resetDemoData();
                notify('داده‌های نمونه به حالت اولیه بازنشانی شدند.', 'info');
                void load();
              }}
              className="h-9 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              بازنشانی داده نمونه
            </button>
          </div>
        }
      />

      {loading || !report ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">فروش ناخالص تأییدشده</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-ink">{formatToman(report.gross_sales_rial)}</p>
              <p className="mt-1 text-xs text-ink-muted">{toPersianDigits(report.paid_orders_count)} سفارش پرداخت‌شده</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">بازپرداخت در انتظار اقدام</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-warning">
                {formatToman(report.refunds_pending_rial)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">{toPersianDigits(report.refunds_pending_count)} تراکنش PENDING</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">سفارش‌های در انتظار پرداخت</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-accent">
                {toPersianDigits(orders.filter((o) => o.status === 'PENDING_PAYMENT').length)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">دارای رزرو فعال</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">کالاهای کم‌موجودی</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-danger">
                {toPersianDigits(report.low_stock_products.length)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">موجودی ۵ عدد یا کمتر</p>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            {/* Simple crisp SVG bar chart for 7-day sales */}
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 xl:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">فروش ۷ روز اخیر (تومان)</h2>
                <button
                  type="button"
                  onClick={() => navigate('/admin/reports')}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  گزارش کامل
                </button>
              </div>
              <div className="grid h-48 grid-cols-7 items-end gap-2 pt-4">
                {report.daily_series.map((day) => {
                  const pct = Math.max(4, Math.round((day.revenue_rial / maxRevenue) * 100));
                  return (
                    <div key={day.iso_date} className="flex h-full flex-col items-center justify-end gap-2">
                      <span className="tabular-nums text-[10px] text-ink-muted">
                        {day.revenue_rial > 0 ? `${toPersianDigits(Math.round(day.revenue_rial / 10_000))}هـ` : '۰'}
                      </span>
                      <div
                        className="w-full max-w-[36px] rounded-t bg-navy transition-colors hover:bg-accent"
                        style={{ height: `${day.revenue_rial > 0 ? pct : 3}%`, opacity: day.revenue_rial > 0 ? 1 : 0.2 }}
                        title={`${day.date_label}: ${formatToman(day.revenue_rial)}`}
                      />
                      <span className="whitespace-nowrap text-[11px] text-ink-secondary">{day.date_label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Low-stock watch */}
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 xl:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">هشدار کمبود موجودی</h2>
                <button
                  type="button"
                  onClick={() => navigate('/admin/inventory')}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  مدیریت انبار
                </button>
              </div>
              {report.low_stock_products.length === 0 ? (
                <p className="py-8 text-center text-xs text-ink-muted">موجودی تمام کالاهای فعال مناسب است.</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {report.low_stock_products.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{p.name}</p>
                        <p className="ltr-inline text-right font-mono text-[11px] text-ink-muted">{p.sku}</p>
                      </div>
                      <span className={`tabular-nums shrink-0 text-xs font-semibold ${p.available_qty === 0 ? 'text-danger' : 'text-warning'}`}>
                        {p.available_qty === 0 ? 'ناموجود' : `${toPersianDigits(p.available_qty)} عدد`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent orders */}
          <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-sm font-bold text-ink">آخرین سفارش‌ها</h2>
              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
                className="text-xs font-medium text-accent hover:underline"
              >
                مشاهده همه
              </button>
            </div>
            <table className="w-full min-w-[600px] text-right text-sm">
              <thead className="bg-navy text-xs text-canvas">
                <tr>
                  <th className="px-5 py-2.5 font-medium">شماره سفارش</th>
                  <th className="px-5 py-2.5 font-medium">مشتری</th>
                  <th className="px-5 py-2.5 font-medium">وضعیت</th>
                  <th className="px-5 py-2.5 font-medium">مبلغ کل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="ltr-inline px-5 py-3 text-right font-mono text-xs">{o.order_number}</td>
                    <td className="px-5 py-3 text-xs">{o.customer_name}</td>
                    <td className={`px-5 py-3 text-xs font-medium ${ORDER_STATUS_META[o.status].toneClass}`}>
                      {ORDER_STATUS_META[o.status].label}
                    </td>
                    <td className="tabular-nums px-5 py-3 font-semibold">{formatToman(o.total_rial)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 2. Product Management (/admin/products)
 * ============================================================================ */
export const AdminProductsPage: React.FC = () => {
  const { notify } = useApp();
  const [products, setProducts] = useState<ProductView[]>([]);
  const [categories, setCategories] = useState<Array<Category & { product_count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<{
    name: string;
    slug: string;
    sku: string;
    category_id: number;
    summary: string;
    description: string;
    price_rial: number;
    stock_qty: number;
    is_active: boolean;
    illustration_key: Product['illustration_key'];
  }>({
    name: '',
    slug: '',
    sku: '',
    category_id: 1,
    summary: '',
    description: '',
    price_rial: 2_500_000,
    stock_qty: 10,
    is_active: true,
    illustration_key: 'notebook',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        catalogApi.listProducts({ include_inactive: true, page_size: 50 }),
        catalogApi.listCategories(true),
      ]);
      setProducts(prodRes.data.items);
      setCategories(catRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditId(null);
    setForm({
      name: '',
      slug: '',
      sku: `DF-NEW-${Math.floor(100 + Math.random() * 899)}`,
      category_id: categories[0]?.id ?? 1,
      summary: '',
      description: '',
      price_rial: 2_500_000,
      stock_qty: 15,
      is_active: true,
      illustration_key: 'notebook',
    });
    setError(null);
    setShowForm(true);
  };

  const openEdit = (p: ProductView) => {
    setEditId(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category_id: p.category_id,
      summary: p.summary,
      description: p.description,
      price_rial: p.price_rial,
      stock_qty: p.stock_qty,
      is_active: p.is_active,
      illustration_key: p.illustration_key,
    });
    setError(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await catalogApi.saveProduct(form, editId ?? undefined);
      notify(editId ? 'محصول با موفقیت ویرایش شد.' : 'محصول جدید ثبت شد.', 'success');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در ذخیره محصول.');
    }
  };

  const toggleActive = async (id: number) => {
    try {
      await catalogApi.toggleProductActive(id);
      notify('وضعیت فعال/غیرفعال محصول به‌روز شد (حذف فیزیکی انجام نمی‌شود).', 'info');
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در تغییر وضعیت.', 'error');
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="مدیریت محصولات"
        subtitle="قیمت‌ها به ریال (عدد صحیح) در دیتابیس ذخیره شده و برای کاربر به تومان نمایش داده می‌شوند. کالاهای دارای سابقه تنها غیرفعال می‌شوند."
        action={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>افزودن محصول</span>
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="mb-8 space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 className="text-base font-bold text-ink">{editId ? 'ویرایش محصول' : 'ثبت محصول جدید'}</h2>
          {error && <ErrorBanner message={error} />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">نام محصول</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">اسلاگ انگلیسی (URL)</label>
              <input
                required
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="linen-notebook-a5"
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">کد کالا (SKU)</label>
              <input
                required
                dir="ltr"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">دسته‌بندی</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-sm focus:border-accent focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">قیمت (ریال صحیح)</label>
              <input
                type="number"
                required
                min={1000}
                step={1000}
                value={form.price_rial}
                onChange={(e) => setForm({ ...form, price_rial: Number(e.target.value) })}
                className="tabular-nums h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-ink-muted">نمایش به کاربر: {formatToman(form.price_rial || 0)}</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">موجودی کل انبار</label>
              <input
                type="number"
                required
                min={0}
                value={form.stock_qty}
                onChange={(e) => setForm({ ...form, stock_qty: Number(e.target.value) })}
                className="tabular-nums h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-ink">خلاصه معرفی</label>
              <input
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">نوع تصویر پیش‌فرض</label>
              <select
                value={form.illustration_key}
                onChange={(e) => setForm({ ...form, illustration_key: e.target.value as Product['illustration_key'] })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-sm"
              >
                <option value="notebook">دفتر</option>
                <option value="pen">خودنویس</option>
                <option value="planner">پلنر</option>
                <option value="paper">کاغذ</option>
                <option value="ink">جوهر</option>
                <option value="ruler">خط‌کش</option>
                <option value="binder">کلاسور</option>
                <option value="eraser">پاک‌کن</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="h-10 rounded-[var(--radius-control)] bg-accent px-5 text-sm font-medium text-white">
              ذخیره محصول
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-10 rounded-[var(--radius-control)] border border-line-strong px-5 text-sm"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSkeleton variant="table" rows={6} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">محصول</th>
                <th className="px-4 py-3 font-medium">دسته</th>
                <th className="px-4 py-3 font-medium">قیمت (تومان)</th>
                <th className="px-4 py-3 font-medium">موجودی کل / رزرو</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
                <th className="px-4 py-3 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-canvas/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{p.name}</p>
                    <p className="ltr-inline text-right font-mono text-[11px] text-ink-muted">{p.sku}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">{p.category_name}</td>
                  <td className="px-4 py-3">
                    <span className="tabular-nums block font-semibold">{formatToman(p.price_rial)}</span>
                    <span className="tabular-nums text-[10px] text-ink-muted">{formatRial(p.price_rial)}</span>
                  </td>
                  <td className="tabular-nums px-4 py-3 text-xs">
                    {toPersianDigits(p.stock_qty)} /{' '}
                    <span className={p.reserved_qty > 0 ? 'font-semibold text-warning' : 'text-ink-muted'}>
                      {toPersianDigits(p.reserved_qty)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className={p.is_active ? 'font-medium text-success' : 'text-ink-muted'}>
                      {p.is_active ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 text-xs">
                      <button type="button" onClick={() => openEdit(p)} className="font-medium text-accent hover:underline">
                        ویرایش
                      </button>
                      <button type="button" onClick={() => void toggleActive(p.id)} className="text-ink-secondary hover:text-ink">
                        {p.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 3. Category Management (/admin/categories)
 * ============================================================================ */
export const AdminCategoriesPage: React.FC = () => {
  const { notify } = useApp();
  const [categories, setCategories] = useState<Array<Category & { product_count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', slug: '', description: '', sort_order: 6, is_active: true });
  const [editId, setEditId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await catalogApi.listCategories(true);
      setCategories(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await catalogApi.saveCategory(form, editId ?? undefined);
      notify(editId ? 'دسته‌بندی ویرایش شد.' : 'دسته‌بندی جدید ایجاد شد.', 'success');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در ذخیره دسته‌بندی.');
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="مدیریت دسته‌بندی‌ها"
        subtitle="دسته‌بندی‌های دارای سابقه فروش حذف نمی‌شوند و صرفاً قابل غیرفعال‌سازی هستند."
        action={
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({ name: '', slug: '', description: '', sort_order: categories.length + 1, is_active: true });
              setShowForm(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-accent px-4 text-sm font-medium text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>دسته جدید</span>
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="mb-8 space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          {error && <ErrorBanner message={error} />}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">نام دسته</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">اسلاگ انگلیسی</label>
              <input
                required
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">ترتیب نمایش</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                className="tabular-nums h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-ink">توضیح کوتاه</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong px-3 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="h-10 rounded-[var(--radius-control)] bg-accent px-5 text-sm font-medium text-white">
              ذخیره
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="h-10 rounded-[var(--radius-control)] border border-line-strong px-5 text-sm">
              انصراف
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSkeleton variant="table" rows={4} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[600px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">نام دسته</th>
                <th className="px-4 py-3 font-medium">اسلاگ</th>
                <th className="px-4 py-3 font-medium">تعداد کالا</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
                <th className="px-4 py-3 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-3 font-medium text-ink">{cat.name}</td>
                  <td className="ltr-inline px-4 py-3 text-right font-mono text-xs text-ink-muted">{cat.slug}</td>
                  <td className="tabular-nums px-4 py-3 text-xs">{toPersianDigits(cat.product_count)}</td>
                  <td className={`px-4 py-3 text-xs font-medium ${cat.is_active ? 'text-success' : 'text-ink-muted'}`}>
                    {cat.is_active ? 'فعال' : 'غیرفعال'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(cat.id);
                          setForm({
                            name: cat.name,
                            slug: cat.slug,
                            description: cat.description,
                            sort_order: cat.sort_order,
                            is_active: cat.is_active,
                          });
                          setShowForm(true);
                        }}
                        className="font-medium text-accent hover:underline"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await catalogApi.toggleCategoryActive(cat.id);
                          notify('وضعیت دسته‌بندی به‌روزرسانی شد.', 'info');
                          await load();
                        }}
                        className="text-ink-secondary hover:text-ink"
                      >
                        {cat.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 4. Inventory Management (/admin/inventory)
 * ============================================================================ */
export const AdminInventoryPage: React.FC = () => {
  const { notify } = useApp();
  const [products, setProducts] = useState<ProductView[]>([]);
  const [reservations, setReservations] = useState<Array<StockReservation & { product_name: string; order_number: string }>>([]);
  const [movements, setMovements] = useState<
    Array<StockMovement & { product_name: string; sku: string; order_number: string | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [adjustProductId, setAdjustProductId] = useState<number>(1);
  const [delta, setDelta] = useState<number>(5);
  const [reason, setReason] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getSnapshot();
      setProducts(res.data.products);
      setReservations(res.data.reservations);
      setMovements(res.data.movements);
      if (res.data.products.length > 0 && !res.data.products.some((p) => p.id === adjustProductId)) {
        setAdjustProductId(res.data.products[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await inventoryApi.adjustStock(adjustProductId, delta, reason);
      notify('تعدیل دستی انبار ثبت و در دفتر گردش موجودی (stock_movements) درج شد.', 'success');
      setReason('');
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در تعدیل موجودی.', 'error');
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="مدیریت انبار و رزروها"
        subtitle="پایش موجودی واقعی، مقدار رزروشده در سفارش‌های در انتظار پرداخت و دفتر غیرقابل حذف گردش کالا."
      />

      {/* Manual adjustment form */}
      <form onSubmit={handleAdjust} className="mb-8 rounded-[var(--radius-card)] border border-line bg-surface p-5">
        <h2 className="mb-3 text-sm font-bold text-ink">تعدیل دستی موجودی (ثبت MANUAL_ADJUST)</h2>
        <div className="grid gap-3 md:grid-cols-12">
          <select
            value={adjustProductId}
            onChange={(e) => setAdjustProductId(Number(e.target.value))}
            className="h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-sm md:col-span-4"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (موجود: {toPersianDigits(p.available_qty)})
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(Number(e.target.value))}
            placeholder="تغییر (+/-)"
            className="tabular-nums h-10 rounded-[var(--radius-control)] border border-line-strong px-3 text-sm md:col-span-2"
          />
          <input
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="دلیل تعدیل (مثلاً شارژ جدید انبار)..."
            className="h-10 rounded-[var(--radius-control)] border border-line-strong px-3 text-sm md:col-span-4"
          />
          <button
            type="submit"
            className="h-10 rounded-[var(--radius-control)] bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover md:col-span-2"
          >
            ثبت تعدیل
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingSkeleton variant="table" rows={6} />
      ) : (
        <div className="space-y-8">
          {/* Active Reservations */}
          <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
            <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
              سوابق رزرو موجودی (stock_reservations)
            </h2>
            <table className="w-full min-w-[620px] text-right text-sm">
              <thead className="bg-navy text-xs text-canvas">
                <tr>
                  <th className="px-4 py-2.5 font-medium">سفارش</th>
                  <th className="px-4 py-2.5 font-medium">کالا</th>
                  <th className="px-4 py-2.5 font-medium">تعداد</th>
                  <th className="px-4 py-2.5 font-medium">وضعیت رزرو</th>
                  <th className="px-4 py-2.5 font-medium">انقضا</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {reservations.map((r) => (
                  <tr key={r.id}>
                    <td className="ltr-inline px-4 py-2.5 text-right font-mono">{r.order_number}</td>
                    <td className="px-4 py-2.5 font-medium text-ink">{r.product_name}</td>
                    <td className="tabular-nums px-4 py-2.5">{toPersianDigits(r.quantity)}</td>
                    <td className={`px-4 py-2.5 font-medium ${RESERVATION_STATUS_META[r.status].toneClass}`}>
                      {RESERVATION_STATUS_META[r.status].label}
                    </td>
                    <td className="px-4 py-2.5 text-ink-muted">{formatPersianDateTime(r.expires_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Stock Movements */}
          <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
            <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
              دفتر گردش موجودی (stock_movements · غیرقابل حذف)
            </h2>
            <table className="w-full min-w-[700px] text-right text-sm">
              <thead className="bg-navy text-xs text-canvas">
                <tr>
                  <th className="px-4 py-2.5 font-medium">زمان</th>
                  <th className="px-4 py-2.5 font-medium">کالا</th>
                  <th className="px-4 py-2.5 font-medium">نوع عملیات</th>
                  <th className="px-4 py-2.5 font-medium">تغییر</th>
                  <th className="px-4 py-2.5 font-medium">دلیل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {movements.slice(0, 20).map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 text-ink-muted">{formatPersianDateTime(m.created_at)}</td>
                    <td className="px-4 py-2.5 font-medium text-ink">{m.product_name}</td>
                    <td className="px-4 py-2.5 text-ink-secondary">{MOVEMENT_TYPE_LABELS[m.movement_type]}</td>
                    <td
                      className={`ltr-inline tabular-nums px-4 py-2.5 text-right font-mono font-semibold ${
                        m.quantity_delta >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                    </td>
                    <td className="px-4 py-2.5 text-ink-secondary">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 5. Order Management (/admin/orders)
 * ============================================================================ */
export const AdminOrdersPage: React.FC = () => {
  const { navigate, notify } = useApp();
  const [orders, setOrders] = useState<OrderDetailView[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await ordersApi.listAllOrders(statusFilter === 'ALL' ? undefined : statusFilter);
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter]);

  const handleTransition = async (orderNumber: string, toStatus: OrderStatus) => {
    setBusyOrder(orderNumber);
    try {
      await ordersApi.transitionOrderStatus(orderNumber, toStatus);
      notify(`وضعیت سفارش ${orderNumber} به ${ORDER_STATUS_META[toStatus].label} تغییر کرد.`, 'success');
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در تغییر وضعیت سفارش.', 'error');
    } finally {
      setBusyOrder(null);
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="مدیریت سفارش‌ها"
        subtitle="اجرای انتقال‌های مجاز وضعیت (PAID ← PROCESSING ← SHIPPED ← DELIVERED) و لغو سفارش در حال آماده‌سازی توسط مدیر."
      />

      <div className="mb-6 flex gap-1.5 overflow-x-auto pb-1">
        {(['ALL', 'PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'EXPIRED'] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`whitespace-nowrap shrink-0 rounded-[var(--radius-control)] px-3 py-1.5 text-xs font-medium ${
                statusFilter === st ? 'bg-accent text-white' : 'bg-surface-muted text-ink-secondary'
              }`}
            >
              {st === 'ALL' ? 'همه' : ORDER_STATUS_META[st].label}
            </button>
          ),
        )}
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : orders.length === 0 ? (
        <EmptyState title="سفارشی یافت نشد" description="در این وضعیت سفارشی ثبت نشده است." />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">سفارش</th>
                <th className="px-4 py-3 font-medium">مشتری</th>
                <th className="px-4 py-3 font-medium">وضعیت فعلی</th>
                <th className="px-4 py-3 font-medium">مبلغ کل</th>
                <th className="px-4 py-3 font-medium">تغییر وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => {
                const nextStatuses = ALLOWED_MANAGER_TRANSITIONS[order.status] ?? [];
                return (
                  <tr key={order.id}>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/account/orders/${order.order_number}`)}
                        className="ltr-inline font-mono text-xs font-medium text-accent hover:underline"
                      >
                        {order.order_number}
                      </button>
                      <p className="text-[11px] text-ink-muted">{formatPersianDate(order.created_at)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{order.customer_name}</td>
                    <td className={`px-4 py-3 text-xs font-semibold ${ORDER_STATUS_META[order.status].toneClass}`}>
                      {ORDER_STATUS_META[order.status].label}
                    </td>
                    <td className="tabular-nums px-4 py-3 font-semibold">{formatToman(order.total_rial)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {nextStatuses.map((next) => (
                          <button
                            key={next}
                            type="button"
                            disabled={busyOrder === order.order_number}
                            onClick={() => void handleTransition(order.order_number, next)}
                            className={`whitespace-nowrap rounded-[var(--radius-control)] border px-2.5 py-1 text-[11px] font-medium ${
                              next === 'CANCELLED'
                                ? 'border-danger/35 text-danger hover:bg-danger-soft'
                                : 'border-accent/35 text-accent hover:bg-accent-soft'
                            }`}
                          >
                            {next === 'CANCELLED' ? 'لغو (CANCEL_RETURN)' : `تغییر به ${ORDER_STATUS_META[next].label}`}
                          </button>
                        ))}
                        {nextStatuses.length === 0 && <span className="text-xs text-ink-muted">—</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 6. Order Status History (/admin/order-history)
 * ============================================================================ */
export const AdminOrderHistoryPage: React.FC = () => {
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void ordersApi
      .listGlobalHistory()
      .then((res) => setHistory(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell>
      <PageHeader
        title="تاریخچه تغییر وضعیت سفارش‌ها"
        subtitle="گزارش حسابرسی (order_status_history) غیرقابل حذف برای تمام تغییرات سفارش."
      />
      {loading ? (
        <LoadingSkeleton variant="table" rows={6} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">زمان</th>
                <th className="px-4 py-3 font-medium">شماره سفارش</th>
                <th className="px-4 py-3 font-medium">تغییر وضعیت</th>
                <th className="px-4 py-3 font-medium">کنشگر</th>
                <th className="px-4 py-3 font-medium">توضیح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-3 text-ink-muted">{formatPersianDateTime(h.created_at)}</td>
                  <td className="ltr-inline px-4 py-3 text-right font-mono">{h.order_number}</td>
                  <td className="px-4 py-3 font-medium">
                    {h.from_status ? `${ORDER_STATUS_META[h.from_status].label} ← ` : ''}
                    <span className={ORDER_STATUS_META[h.to_status].toneClass}>
                      {ORDER_STATUS_META[h.to_status].label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {ACTOR_ROLE_LABELS[h.actor_role]} ({h.actor_name})
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">{h.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 7. Payment Management (/admin/payments)
 * ============================================================================ */
export const AdminPaymentsPage: React.FC = () => {
  const { notify, navigate } = useApp();
  const [payments, setPayments] = useState<
    Array<Payment & { order_number: string; order_status: OrderStatus; customer_name: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await paymentsApi.listAllPayments();
      setPayments(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCompleteRefund = async (paymentId: number) => {
    try {
      await paymentsApi.completeRefund(paymentId, 'بازپرداخت پس از بررسی حسابداری مدیر تأیید شد.');
      notify('وضعیت بازپرداخت به COMPLETED تغییر یافت.', 'success');
      await load();
    } catch (err) {
      notify(err instanceof ApiException ? err.message : 'خطا در ثبت بازپرداخت.', 'error');
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="مدیریت پرداخت‌ها و بازپرداخت"
        subtitle="بدون ذخیره اطلاعات کارت بانکی؛ پیگیری تراکنش‌های Sandbox و تسویه بازپرداخت‌های PENDING."
      />
      {loading ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead className="bg-navy text-xs text-canvas">
              <tr>
                <th className="px-4 py-3 font-medium">authority / سفارش</th>
                <th className="px-4 py-3 font-medium">مشتری</th>
                <th className="px-4 py-3 font-medium">مبلغ (تومان)</th>
                <th className="px-4 py-3 font-medium">وضعیت پرداخت</th>
                <th className="px-4 py-3 font-medium">بازپرداخت</th>
                <th className="px-4 py-3 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="ltr-inline text-right font-mono text-ink">{p.authority}</p>
                    <p className="ltr-inline text-right font-mono text-[11px] text-ink-muted">{p.order_number}</p>
                  </td>
                  <td className="px-4 py-3">{p.customer_name}</td>
                  <td className="tabular-nums px-4 py-3 font-semibold text-ink">{formatToman(p.amount_rial)}</td>
                  <td className={`px-4 py-3 font-medium ${PAYMENT_STATUS_META[p.status].toneClass}`}>
                    {PAYMENT_STATUS_META[p.status].label}
                  </td>
                  <td className={`px-4 py-3 font-medium ${REFUND_STATUS_META[p.refund_status].toneClass}`}>
                    {REFUND_STATUS_META[p.refund_status].label}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/payments/${p.authority}`)}
                        className="text-accent hover:underline"
                      >
                        صفحه درگاه
                      </button>
                      {p.refund_status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => void handleCompleteRefund(p.id)}
                          className="rounded-[var(--radius-control)] border border-success/40 px-2.5 py-1 font-medium text-success hover:bg-success-soft"
                        >
                          ثبت تسویه بازپرداخت
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
};

/* ============================================================================
 * 8. Reports (/admin/reports)
 * ============================================================================ */
export const AdminReportsPage: React.FC = () => {
  const [report, setReport] = useState<SalesReport | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.getSalesReport(dateFrom || undefined, dateTo || undefined);
      setReport(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const exportCsv = () => {
    if (!report) return;
    downloadCsvFile(
      'daftarak-sales-report.csv',
      ['کالا', 'SKU', 'تعداد فروش', 'درآمد (ریال)', 'درآمد (تومان)'],
      report.top_products.map((p) => [p.product_name, p.sku, p.units_sold, p.revenue_rial, Math.floor(p.revenue_rial / 10)]),
    );
  };

  return (
    <AdminShell>
      <PageHeader
        title="گزارش‌های فروش"
        subtitle="تحلیل درآمد تأییدشده، پرفروش‌ترین اقلام و سهم دسته‌بندی‌ها."
        action={
          <button
            type="button"
            disabled={!report}
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>خروجی CSV</span>
          </button>
        }
      />

      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4">
        <div>
          <label className="mb-1 block text-xs text-ink-muted">از تاریخ</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 rounded-[var(--radius-control)] border border-line-strong px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted">تا تاریخ</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 rounded-[var(--radius-control)] border border-line-strong px-2.5 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="h-9 rounded-[var(--radius-control)] bg-accent px-4 text-xs font-medium text-white"
        >
          اعمال بازه
        </button>
      </div>

      {loading || !report ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : (
        <div className="space-y-6">
          <InlineNotice tone="info">
            ارقام گزارش بر اساس سفارش‌های پرداخت‌شده و تحویل‌شده محاسبه می‌شوند. مقادیر خام ریالی نیز در فایل خروجی CSV درج می‌گردند.
          </InlineNotice>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">فروش ناخالص</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-ink">{formatToman(report.gross_sales_rial)}</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">میانگین سبد خرید</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-ink">{formatToman(report.average_order_rial)}</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <p className="text-xs text-ink-muted">لغوشده / منقضی‌شده</p>
              <p className="tabular-nums mt-2 text-xl font-bold text-ink">
                {toPersianDigits(report.cancelled_orders_count)} / {toPersianDigits(report.expired_orders_count)}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
              <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">فروش به تفکیک دسته‌بندی</h2>
              <table className="w-full text-right text-sm">
                <thead className="bg-navy text-xs text-canvas">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">دسته‌بندی</th>
                    <th className="px-4 py-2.5 font-medium">تعداد</th>
                    <th className="px-4 py-2.5 font-medium">فروش</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs">
                  {report.by_category.map((row) => (
                    <tr key={row.category_name}>
                      <td className="px-4 py-3 font-medium text-ink">{row.category_name}</td>
                      <td className="tabular-nums px-4 py-3">{toPersianDigits(row.units_sold)}</td>
                      <td className="tabular-nums px-4 py-3 font-semibold">{formatToman(row.revenue_rial)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
              <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">محصولات پرفروش</h2>
              <table className="w-full text-right text-sm">
                <thead className="bg-navy text-xs text-canvas">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">محصول</th>
                    <th className="px-4 py-2.5 font-medium">تعداد</th>
                    <th className="px-4 py-2.5 font-medium">فروش</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs">
                  {report.top_products.map((row) => (
                    <tr key={row.product_id}>
                      <td className="px-4 py-3 font-medium text-ink">{row.product_name}</td>
                      <td className="tabular-nums px-4 py-3">{toPersianDigits(row.units_sold)}</td>
                      <td className="tabular-nums px-4 py-3 font-semibold">{formatToman(row.revenue_rial)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
