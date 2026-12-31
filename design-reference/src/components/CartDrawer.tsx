import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { cartApi } from '../api/services';
import { ApiException } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatToman, toPersianDigits } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Smooth RTL slide-over shopping bag drawer connected directly to cartApi.
 * Never reserves stock in cart and never simulates payment outcomes.
 */
export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose }) => {
  const { user, cart, refreshCart, navigate, notify } = useApp();
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleQty = async (itemId: number, qty: number) => {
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

  const handleRemove = async (itemId: number) => {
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

  const goTo = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-navy-deep/50 backdrop-blur-[1px]"
            onClick={onClose}
          />

          {/* Drawer panel (slides from left edge in RTL end-side) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="سبد خرید"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 flex w-full max-w-md flex-col bg-canvas shadow-[var(--shadow-drawer)]"
          >
            {/* Navy Header */}
            <div className="flex items-center justify-between bg-navy px-5 py-4 text-canvas">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-[18px] w-[18px] text-accent-soft" strokeWidth={1.8} aria-hidden="true" />
                <h2 className="text-base font-bold text-canvas">
                  سبد خرید
                  {cart && cart.total_items > 0 && (
                    <span className="tabular-nums mr-1.5 text-xs font-normal text-canvas/80">
                      ({toPersianDigits(cart.total_items)} قلم)
                    </span>
                  )}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن سبد خرید"
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-canvas/80 transition-colors hover:bg-navy-deep hover:text-canvas"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!user ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-10 w-10 text-navy/40" strokeWidth={1.4} aria-hidden="true" />
                  <p className="text-sm font-bold text-navy">برای مشاهده سبد خرید وارد شوید</p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-ink-muted">
                    اقلام سبد خرید شما پس از ورود به حساب کاربری همگام‌سازی می‌شوند.
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => goTo('/login')}
                    className="mt-5 h-10 rounded-[var(--radius-control)] bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                  >
                    ورود به حساب
                  </motion.button>
                </div>
              ) : !cart || cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-10 w-10 text-navy/40" strokeWidth={1.4} aria-hidden="true" />
                  <p className="text-sm font-bold text-navy">سبد خرید شما خالی است</p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-ink-muted">
                    دفترها و ابزارهای نوشتاری را ببینید و اقلام موردنظرتان را اضافه کنید.
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => goTo('/catalog')}
                    className="mt-5 h-10 rounded-[var(--radius-control)] border border-navy/30 bg-surface px-5 text-sm font-semibold text-navy transition-colors hover:bg-navy-soft"
                  >
                    مشاهده محصولات
                  </motion.button>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex gap-3.5 py-4">
                      <button
                        type="button"
                        onClick={() => goTo(`/products/${item.product.slug}`)}
                        className="h-20 w-24 shrink-0 overflow-hidden rounded-[var(--radius-inner)] border border-line bg-surface-muted"
                      >
                        <ProductVisual
                          name={item.product.name}
                          imageUrl={item.product.image_url}
                          illustrationKey={item.product.illustration_key}
                          className="h-full w-full"
                        />
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <button
                          type="button"
                          onClick={() => goTo(`/products/${item.product.slug}`)}
                          className="truncate text-right text-sm font-bold text-navy hover:text-accent"
                        >
                          {item.product.name}
                        </button>
                        <span className="tabular-nums mt-1 text-xs font-semibold text-ink-secondary">
                          {formatToman(item.line_total_rial)}
                        </span>
                        {item.availability_issue && (
                          <span className="mt-1 text-[11px] font-medium text-danger">
                            {item.availability_issue}
                          </span>
                        )}
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="inline-flex h-8 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleQty(item.id, item.quantity - 1)}
                              aria-label="کاهش تعداد"
                              className="flex h-full w-7 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="tabular-nums w-7 text-center text-xs font-semibold text-navy">
                              {toPersianDigits(item.quantity)}
                            </span>
                            <button
                              type="button"
                              disabled={busyId === item.id || item.quantity >= item.product.available_qty}
                              onClick={() => void handleQty(item.id, item.quantity + 1)}
                              aria-label="افزایش تعداد"
                              className="flex h-full w-7 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleRemove(item.id)}
                            aria-label="حذف کالا"
                            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {user && cart && cart.items.length > 0 && (
              <div className="border-t border-line bg-surface px-5 py-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <span className="text-sm text-ink-secondary">جمع کل (با هزینه ارسال)</span>
                  <span className="tabular-nums text-lg font-extrabold text-navy">
                    {formatToman(cart.total_rial)}
                  </span>
                </div>
                <p className="mb-3 text-[11px] text-ink-muted">
                  رزرو موجودی تنها هنگام ثبت نهایی سفارش در سرور انجام می‌شود.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => goTo('/cart')}
                    className="h-10 rounded-[var(--radius-control)] border border-line-strong bg-canvas text-xs font-semibold text-navy transition-colors hover:bg-navy-soft"
                  >
                    سبد کامل
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={cart.has_issues}
                    onClick={() => goTo('/checkout')}
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-[var(--radius-control)] bg-accent text-xs font-bold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>ادامه خرید</span>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </motion.button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
