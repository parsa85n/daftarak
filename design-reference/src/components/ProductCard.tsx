import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Check, Eye, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ProductView } from '../types/domain';
import { formatToman, toPersianDigits } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: ProductView;
  onOpen: (slug: string) => void;
  onAddToCart: (productId: number) => Promise<boolean>;
  onQuickView?: (product: ProductView) => void;
}

/**
 * Tactile stationery product card:
 * - No visible SKU codes
 * - Prominent name, price in Toman, and add-to-cart button
 * - Hover lifts 8px with cursor-following 3D tilt, 1.08 image zoom + angle crossfade,
 *   slide-up quick-view (always visible on touch), and drawn accent border
 * - Button morphs to checkmark and flies thumbnail ONLY after addToCart succeeds
 */
export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpen,
  onAddToCart,
  onQuickView,
}) => {
  const { triggerFlyToCart } = useApp();
  const isOut = product.available_qty <= 0 || !product.is_active;
  const isLow = !isOut && product.available_qty <= 5;

  const [hovered, setHovered] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const visualRef = useRef<HTMLDivElement>(null);

  /* Smooth 3D cursor tilt (GPU transform only) */
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springCfg = { stiffness: 260, damping: 22, mass: 0.6 };
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-4.5, 4.5]), springCfg);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [4.5, -4.5]), springCfg);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  const handleAddClick = async () => {
    if (isOut || adding) return;
    setAdding(true);
    const ok = await onAddToCart(product.id);
    setAdding(false);
    if (ok) {
      triggerFlyToCart(visualRef.current, product.image_url, product.illustration_key);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    }
  };

  return (
    <motion.div
      layout
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="perspective-card h-full"
    >
      <motion.article
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setHovered(true);
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={{ y: hovered ? -8 : 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={`group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface p-3 transition-shadow duration-300 ${
          hovered ? 'shadow-[var(--shadow-lift)]' : 'shadow-[var(--shadow-card)]'
        }`}
      >
        {/* Animated accent border drawing in via transform scaleX/scaleY */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] origin-right bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hovered ? 'scale-x-100' : 'scale-x-0'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2.5px] origin-left bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hovered ? 'scale-x-100' : 'scale-x-0'
          }`}
        />

        {/* Visual Frame */}
        <div
          ref={visualRef}
          className="relative overflow-hidden rounded-[var(--radius-inner)] border border-line/70"
        >
          <button
            type="button"
            onClick={() => onOpen(product.slug)}
            className="block w-full text-right"
            aria-label={`مشاهده ${product.name}`}
          >
            <ProductVisual
              name={product.name}
              imageUrl={product.image_url}
              illustrationKey={product.illustration_key}
              enableHoverCrossfade
              hovered={hovered}
              className="aspect-[4/3] w-full"
            />
          </button>

          {/* Bookmark-shaped status ribbon for low-stock / out-of-stock */}
          {(isLow || isOut) && (
            <span
              className={`bookmark-badge pointer-events-none absolute right-2.5 top-0 z-10 px-2.5 pt-1.5 text-[11px] font-bold text-white shadow-[var(--shadow-card)] ${
                isOut ? 'bg-navy' : 'bg-accent'
              }`}
            >
              {isOut ? 'ناموجود' : `${toPersianDigits(product.available_qty)} عدد`}
            </span>
          )}

          {/* Slide-up Quick View button (never hidden behind hover on touch!) */}
          {onQuickView && (
            <div className="touch-visible-action absolute inset-x-2.5 bottom-2.5 z-10 flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickView(product);
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-line/80 bg-surface/95 px-3 text-xs font-semibold text-navy shadow-[var(--shadow-card)] backdrop-blur-sm transition-colors hover:bg-navy hover:text-canvas"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نمای سریع</span>
              </button>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-1 flex-col px-1 pt-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="truncate font-medium text-navy/80">{product.category_name}</span>
            {!isOut && !isLow && <span className="shrink-0 text-success">موجود</span>}
          </div>

          <button
            type="button"
            onClick={() => onOpen(product.slug)}
            className="mt-1.5 text-right text-base font-bold leading-snug text-navy transition-colors hover:text-accent"
          >
            {product.name}
          </button>

          <div className="mt-auto flex items-center justify-between gap-2.5 border-t border-dashed border-line pt-3.5">
            <span className="tabular-nums text-[17px] font-extrabold text-navy">
              {formatToman(product.price_rial)}
            </span>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={isOut || adding}
              onClick={() => void handleAddClick()}
              aria-label={`افزودن ${product.name} به سبد خرید`}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] px-3.5 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted ${
                added
                  ? 'bg-success'
                  : 'bg-accent hover:bg-accent-hover'
              }`}
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>اضافه شد</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isOut ? 'ناموجود' : adding ? '...' : 'افزودن'}</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
};
