import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Minus, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ProductView } from '../types/domain';
import { formatToman, toPersianDigits } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface QuickViewModalProps {
  product: ProductView | null;
  onClose: () => void;
  onOpenFull: (slug: string) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
  onOpenFull,
}) => {
  const { addToCart, triggerFlyToCart } = useApp();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const visualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuantity(1);
    setAdded(false);
    setAdding(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  const handleAdd = async () => {
    if (!product || adding) return;
    setAdding(true);
    const ok = await addToCart(product.id, quantity);
    setAdding(false);
    if (ok) {
      triggerFlyToCart(visualRef.current, product.image_url, product.illustration_key);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    }
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`نمای سریع ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-navy-deep/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 grid w-full max-w-2xl overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-lift)] md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن نمای سریع"
              className="absolute left-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-navy shadow-[var(--shadow-card)] transition-colors hover:bg-navy hover:text-canvas"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div ref={visualRef} className="md:col-span-6">
              <ProductVisual
                name={product.name}
                imageUrl={product.image_url}
                illustrationKey={product.illustration_key}
                className="aspect-[4/3] h-full w-full md:aspect-auto md:min-h-[320px]"
              />
            </div>

            <div className="flex flex-col p-6 md:col-span-6">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="font-medium text-navy">{product.category_name}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    product.available_qty <= 0 || !product.is_active
                      ? 'font-medium text-danger'
                      : product.available_qty <= 5
                      ? 'font-medium text-accent'
                      : 'font-medium text-success'
                  }
                >
                  {product.available_qty <= 0 || !product.is_active
                    ? 'ناموجود'
                    : product.available_qty <= 5
                    ? `تنها ${toPersianDigits(product.available_qty)} عدد باقی‌مانده`
                    : 'موجود در انبار'}
                </span>
              </div>

              <h2 className="mt-2 text-lg font-bold leading-snug text-navy">{product.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{product.summary}</p>

              <p className="tabular-nums mt-5 text-2xl font-bold text-navy">
                {formatToman(product.price_rial)}
              </p>

              <div className="mt-auto space-y-3 pt-6">
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-line-strong bg-canvas">
                    <button
                      type="button"
                      disabled={product.available_qty <= 0 || quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="کاهش تعداد"
                      className="flex h-full w-9 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="tabular-nums w-8 text-center text-sm font-semibold text-navy">
                      {toPersianDigits(quantity)}
                    </span>
                    <button
                      type="button"
                      disabled={product.available_qty <= 0 || quantity >= product.available_qty}
                      onClick={() => setQuantity((q) => Math.min(product.available_qty, q + 1))}
                      aria-label="افزایش تعداد"
                      className="flex h-full w-9 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={product.available_qty <= 0 || !product.is_active || adding}
                    onClick={() => void handleAdd()}
                    className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-control)] px-4 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      added ? 'bg-success' : 'bg-accent hover:bg-accent-hover'
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>اضافه شد</span>
                      </>
                    ) : (
                      <span>
                        {product.available_qty <= 0 || !product.is_active
                          ? 'ناموجود'
                          : adding
                          ? 'در حال افزودن...'
                          : 'افزودن به سبد'}
                      </span>
                    )}
                  </motion.button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFull(product.slug);
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-line-strong text-xs font-semibold text-navy transition-colors hover:bg-navy-soft"
                >
                  <span>مشاهده جزئیات کامل</span>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
