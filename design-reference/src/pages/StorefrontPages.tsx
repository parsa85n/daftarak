import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Minus,
  PackageCheck,
  Search as SearchIcon,
  ShieldCheck,
  Layers,
  Plus,
} from 'lucide-react';
import { accountsApi, catalogApi } from '../api/services';
import { ApiException } from '../api/client';
import { HERO_IMAGE } from '../api/mockSeed';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { QuickViewModal } from '../components/QuickViewModal';
import {
  AuthStudioIllustration,
  CategoryIllustration,
  HandDrawnUnderline,
  HeroDeskComposition,
} from '../components/StationeryIllustrations';
import {
  EmptyState,
  ErrorBanner,
  InlineNotice,
  LoadingSkeleton,
  PageHeader,
  ScrollReveal,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import type { Category, PaginatedResponse, ProductView } from '../types/domain';
import { formatRial, formatToman, toPersianDigits } from '../utils/format';

/* Soft palette tint cycle strictly derived from 60-30-10 system */
const CATEGORY_TINTS = [
  'bg-navy-soft border-navy/15',
  'bg-accent-soft border-accent/15',
  'bg-surface-muted border-line-strong',
  'bg-navy-soft/75 border-navy/15',
  'bg-accent-soft/75 border-accent/15',
];

/* Reusable interactive Category Card with independently animating SVG objects */
const InteractiveCategoryCard: React.FC<{
  category: Category & { product_count: number };
  tintClass: string;
  onClick: () => void;
  compact?: boolean;
}> = ({ category, tintClass, onClick, compact = false }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      whileTap={{ scale: 0.98 }}
      className={`group flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border text-right transition-shadow duration-300 ${tintClass} ${
        hovered ? 'shadow-[var(--shadow-lift)]' : 'shadow-[var(--shadow-card)]'
      } ${compact ? 'p-4' : 'p-5'}`}
    >
      <div className="mb-3 flex items-center justify-center rounded-[var(--radius-inner)] bg-surface/80 p-2">
        <CategoryIllustration
          slug={category.slug}
          hovered={hovered}
          className={compact ? 'h-24 w-full' : 'h-32 w-full'}
        />
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <h3 className={`font-extrabold text-navy transition-colors group-hover:text-accent ${compact ? 'text-[15px]' : 'text-lg'}`}>
            {category.name}
          </h3>
          <span className="tabular-nums shrink-0 text-xs font-semibold text-navy/70">
            {toPersianDigits(category.product_count)} قلم
          </span>
        </div>

        {!compact && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
            {category.description}
          </p>
        )}

        <div className="mt-auto flex items-center gap-1.5 pt-4 text-xs font-bold text-accent">
          <span>مشاهده اقلام</span>
          <motion.span
            animate={{ x: hovered ? -5 : 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        </div>
      </div>
    </motion.button>
  );
};

/* ============================================================================
 * 1. Home Page
 * ============================================================================ */
export const HomePage: React.FC = () => {
  const { navigate, addToCart } = useApp();
  const [products, setProducts] = useState<ProductView[]>([]);
  const [categories, setCategories] = useState<Array<Category & { product_count: number }>>([]);
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductView | null>(null);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroVisualY = useTransform(scrollYProgress, [0, 1], [0, 32]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, 14]);

  const loadInitial = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        catalogApi.listProducts({ page_size: 6, sort: 'newest' }),
        catalogApi.listCategories(false),
      ]);
      setProducts(prodRes.data.items);
      setCategories(catRes.data);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در دریافت محصولات.');
    } finally {
      setLoading(false);
    }
  };

  const loadFiltered = async (slug: string) => {
    setActiveCategory(slug);
    setProductsLoading(true);
    setError(null);
    try {
      const res = await catalogApi.listProducts({
        category_slug: slug || undefined,
        page_size: 6,
        sort: 'newest',
      });
      setProducts(res.data.items);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در فیلتر محصولات.');
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    void loadInitial();
  }, []);

  const benefits = [
    {
      icon: Layers,
      title: 'کاغذ آرشیوی و ابزار ماندگار',
      description: 'انتخاب‌شده برای نوشتن روان با خودنویس و مطالعه بدون خستگی',
    },
    {
      icon: PackageCheck,
      title: 'نمایش دقیق موجودی انبار',
      description: 'وضعیت واقعی موجود و ناموجود بودن اقلام پیش از ثبت سفارش',
    },
    {
      icon: ShieldCheck,
      title: 'پرداخت شفاف و امن',
      description: 'بدون دریافت یا ذخیره اطلاعات کارت بانکی در دفترک',
    },
  ];

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Section 1: Layered Stationery Desk Hero + Truthful Benefits */}
      <div className="space-y-8">
        <section
          ref={heroRef}
          className="bg-dot-grid relative grid items-center gap-10 overflow-hidden rounded-[1.25rem] border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12"
        >
          {/* Decorative top washi corner accent */}
          <span
            aria-hidden="true"
            className="washi-tape-navy washi-tape pointer-events-none absolute -top-2 left-10 hidden h-5 w-24 opacity-80 sm:block"
          />

          <motion.div
            style={{ y: heroTextY }}
            className="flex flex-col justify-center lg:col-span-5"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="washi-tape text-xs font-bold">
                فروشگاه تخصصی لوازم‌التحریر
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 text-[28px] font-extrabold leading-[1.4] tracking-tight text-navy sm:text-[36px] lg:text-[42px]"
            >
              نوشتن آرام با ابزارهایی که برای{' '}
              <span className="relative inline-block whitespace-nowrap text-accent">
                ماندگاری
                <HandDrawnUnderline className="absolute -bottom-1 right-0" delay={0.48} />
              </span>{' '}
              ساخته شده‌اند
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 max-w-lg text-[15px] leading-8 text-ink-secondary"
            >
              دفترهای صحافی‌شده ۱۸۰ درجه، خودنویس‌های متعادل و لوازم میز کار با کاغذ گرم‌بالا؛ برای نظم روزانه و ایده‌های تازه روی میز شما.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 flex flex-wrap items-center gap-3"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/catalog')}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-6 text-sm font-bold text-white shadow-[var(--shadow-card)] transition-colors hover:bg-accent-hover sm:flex-none"
              >
                <span>مشاهده محصولات</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/categories')}
                className="inline-flex h-12 flex-1 items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] border-2 border-navy bg-surface px-5 text-sm font-bold text-navy transition-colors hover:bg-navy hover:text-canvas sm:flex-none"
              >
                مرور دسته‌بندی‌ها
              </motion.button>
            </motion.div>
          </motion.div>

          <motion.div style={{ y: heroVisualY }} className="lg:col-span-7">
            <HeroDeskComposition heroImage={HERO_IMAGE} />
          </motion.div>
        </section>

        {/* 3 Grounded Desk Benefits Cards */}
        <ScrollReveal>
          <section
            aria-label="ویژگی‌های دفترک"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {benefits.map((item, idx) => {
              const Icon = item.icon;
              const iconBg = idx === 1 ? 'bg-accent-soft text-accent' : 'bg-navy-soft text-navy';
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-4 shadow-[var(--shadow-card)]"
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-inner)] ${iconBg}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </section>
        </ScrollReveal>
      </div>

      {/* Section 2: Featured Collection with Sliding Active Pill Filter Bar */}
      <ScrollReveal>
        <section aria-labelledby="featured-heading">
          <div className="mb-5 flex items-end justify-between gap-4 border-b border-dashed border-line-strong pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                <h2 id="featured-heading" className="text-2xl font-extrabold text-navy">
                  منتخب فصل
                </h2>
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                تازه‌ترین دفترها و ابزارهای نوشتاری روی میز دفترک
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(activeCategory ? `/categories/${activeCategory}` : '/catalog')}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-accent transition-colors hover:text-accent-hover"
            >
              <span>همه محصولات</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Quick Category Tabs with sliding layoutId pill */}
          {categories.length > 0 && (
            <div
              className="no-scrollbar mb-7 flex items-center gap-2 overflow-x-auto pb-2"
              role="tablist"
              aria-label="فیلتر سریع دسته‌بندی‌ها"
            >
              {[{ id: 0, slug: '', name: 'همه' }, ...categories].map((tab) => {
                const isActive = activeCategory === tab.slug;
                return (
                  <button
                    key={tab.slug || 'all'}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => void loadFiltered(tab.slug)}
                    className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                      isActive ? 'text-white' : 'text-navy hover:bg-navy-soft'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="home-cat-pill"
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 rounded-full bg-accent shadow-[var(--shadow-card)]"
                      />
                    )}
                    <span className="relative z-10">{tab.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {(loading || productsLoading) && <LoadingSkeleton rows={6} />}
          {!loading && !productsLoading && error && (
            <ErrorBanner message={error} onRetry={() => void loadFiltered(activeCategory)} />
          )}
          {!loading && !productsLoading && !error && products.length === 0 && (
            <EmptyState
              title="محصول فعالی در این دسته یافت نشد"
              description="دسته دیگری را انتخاب کنید یا همه محصولات را ببینید."
              actionLabel="نمایش همه"
              onAction={() => void loadFiltered('')}
            />
          )}
          {!loading && !productsLoading && !error && products.length > 0 && (
            <motion.div
              layout
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpen={(slug) => navigate(`/products/${slug}`)}
                  onAddToCart={(id) => addToCart(id, 1)}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              ))}
            </motion.div>
          )}
        </section>
      </ScrollReveal>

      {/* Section 3: Bold 30% Ink Navy Editorial Desk Band */}
      <ScrollReveal>
        <section className="bg-navy-grid relative overflow-hidden rounded-[1.25rem] p-8 text-canvas shadow-[var(--shadow-lift)] sm:p-12">
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="washi-tape text-xs font-bold">پالت کاغذ و جوهر</span>
              <h2 className="text-2xl font-extrabold leading-snug text-canvas sm:text-3xl">
                میز کار مرتب، ذهن آرام‌تر برای نوشتن و برنامه‌ریزی
              </h2>
              <p className="max-w-xl text-sm leading-8 text-canvas/85 sm:text-[15px]">
                از دفترهای نقطه‌دار و شطرنجی تا خودنویس، جوهر لاجوردی و نظم‌دهنده‌های رومیزی؛ همه ابزارها را با یک سبک ساده و هماهنگ در دسته‌بندی‌های دفترک ببینید.
              </p>
              <div className="pt-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/catalog')}
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-accent px-6 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
                >
                  <span>ورود به فروشگاه</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </motion.button>
              </div>
            </div>

            <div className="flex items-center justify-center lg:col-span-5">
              <div className="w-full max-w-xs rounded-[var(--radius-card)] border border-canvas/20 bg-surface/95 p-4 text-navy shadow-[var(--shadow-lift)]">
                <div className="bg-lined-paper rounded-[var(--radius-inner)] border border-line p-5">
                  <p className="text-xs font-bold text-accent">یادداشت روز</p>
                  <p className="mt-2 text-base font-extrabold leading-relaxed text-navy">
                    «هر ایده خوب با یک صفحه تمیز و یک قلم مطمئن شروع می‌شود.»
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-navy" />
                    <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                    <span className="h-2.5 w-6 rounded-full bg-surface-subtle" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Section 4: Categories Band with Unique Layered Illustrations & Palette Tints */}
      <ScrollReveal>
        <section aria-labelledby="categories-heading">
          <div className="mb-7 flex items-end justify-between gap-4 border-b border-dashed border-line-strong pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-navy" aria-hidden="true" />
                <h2 id="categories-heading" className="text-2xl font-extrabold text-navy">
                  دسته‌بندی‌های فروشگاه
                </h2>
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                هر بخش را جداگانه مرور کنید و ابزار مناسب میزتان را پیدا کنید
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-navy hover:text-accent"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat, idx) => (
              <InteractiveCategoryCard
                key={cat.id}
                category={cat}
                tintClass={CATEGORY_TINTS[idx % CATEGORY_TINTS.length]}
                onClick={() => navigate(`/categories/${cat.slug}`)}
                compact
              />
            ))}
          </div>
        </section>
      </ScrollReveal>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onOpenFull={(slug) => navigate(`/products/${slug}`)}
      />
    </div>
  );
};

/* ============================================================================
 * 2. Product Catalog Page
 * ============================================================================ */
export const CatalogPage: React.FC<{ initialCategorySlug?: string }> = ({ initialCategorySlug }) => {
  const { navigate, addToCart } = useApp();
  const [data, setData] = useState<PaginatedResponse<ProductView> | null>(null);
  const [categories, setCategories] = useState<Array<Category & { product_count: number }>>([]);
  const [categorySlug, setCategorySlug] = useState<string>(initialCategorySlug ?? '');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'name'>('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductView | null>(null);

  useEffect(() => {
    setCategorySlug(initialCategorySlug ?? '');
    setPage(1);
  }, [initialCategorySlug]);

  useEffect(() => {
    void catalogApi.listCategories(false).then((res) => setCategories(res.data));
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.listProducts({
        q: appliedQuery,
        category_slug: categorySlug || undefined,
        in_stock_only: inStockOnly,
        sort,
        page,
        page_size: 9,
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در بارگذاری فهرست کالاها.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, [appliedQuery, categorySlug, inStockOnly, sort, page]);

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  return (
    <div>
      <PageHeader
        title={activeCategory ? activeCategory.name : 'همه محصولات'}
        subtitle={
          activeCategory
            ? activeCategory.description
            : 'جستجو، فیلتر بر اساس دسته‌بندی و مرتب‌سازی اقلام موجود در دفترک.'
        }
      />

      {/* Filter Toolbar */}
      <div className="mb-8 flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedQuery(searchInput);
              setPage(1);
            }}
            className="flex flex-1 gap-2 md:max-w-md"
          >
            <div className="relative flex-1">
              <SearchIcon
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="جستجوی نام محصول..."
                aria-label="جستجوی محصول"
                className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas pr-9 pl-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              className="h-10 shrink-0 whitespace-nowrap rounded-[var(--radius-control)] bg-navy px-4 text-sm font-bold text-canvas transition-colors hover:bg-navy-deep"
            >
              جستجو
            </motion.button>
          </form>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-line-strong accent-[#C2410C]"
              />
              <span>فقط کالاهای موجود</span>
            </label>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as typeof sort);
                setPage(1);
              }}
              aria-label="مرتب‌سازی محصولات"
              className="h-10 rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3 text-sm font-medium text-navy focus:border-accent focus:outline-none"
            >
              <option value="newest">جدیدترین</option>
              <option value="price_asc">ارزان‌ترین</option>
              <option value="price_desc">گران‌ترین</option>
              <option value="name">نام (الفبا)</option>
            </select>
          </div>
        </div>

        {/* Category segmented buttons with sliding pill */}
        <div
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-dashed border-line pt-3.5"
          role="group"
          aria-label="فیلتر دسته‌بندی"
        >
          {[{ id: 0, slug: '', name: 'همه' }, ...categories].map((cat) => {
            const isActive = categorySlug === cat.slug;
            return (
              <button
                key={cat.slug || 'all'}
                type="button"
                onClick={() => {
                  setCategorySlug(cat.slug);
                  setPage(1);
                }}
                className={`relative whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  isActive ? 'text-white' : 'text-navy hover:bg-navy-soft'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="catalog-cat-pill"
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded-full bg-accent"
                  />
                )}
                <span className="relative z-10">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading && <LoadingSkeleton rows={6} />}
      {!loading && error && <ErrorBanner message={error} onRetry={() => void loadProducts()} />}
      {!loading && !error && data && data.items.length === 0 && (
        <EmptyState
          title="محصولی مطابق فیلترها پیدا نشد"
          description="عبارت جستجو یا دسته‌بندی انتخاب‌شده را تغییر دهید تا همه اقلام نمایش داده شوند."
          actionLabel="پاک‌کردن فیلترها"
          onAction={() => {
            setSearchInput('');
            setAppliedQuery('');
            setCategorySlug('');
            setInStockOnly(false);
            setPage(1);
          }}
        />
      )}

      {!loading && !error && data && data.items.length > 0 && (
        <>
          <div className="mb-4 flex items-center justify-between text-xs font-medium text-ink-secondary">
            <span>{toPersianDigits(data.total)} محصول یافت شد</span>
            <span>
              صفحه {toPersianDigits(data.page)} از {toPersianDigits(data.total_pages)}
            </span>
          </div>

          <motion.div
            layout
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {data.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={(slug) => navigate(`/products/${slug}`)}
                onAddToCart={(id) => addToCart(id, 1)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </motion.div>

          {data.total_pages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2 border-t border-dashed border-line-strong pt-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-9 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-sm font-semibold text-navy hover:bg-navy-soft disabled:opacity-40"
              >
                قبلی
              </button>
              <span className="tabular-nums px-3 text-sm font-semibold text-navy">
                {toPersianDigits(page)} / {toPersianDigits(data.total_pages)}
              </span>
              <button
                type="button"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="h-9 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-sm font-semibold text-navy hover:bg-navy-soft disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          )}
        </>
      )}

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onOpenFull={(slug) => navigate(`/products/${slug}`)}
      />
    </div>
  );
};

/* ============================================================================
 * 3. Product Details Page
 * ============================================================================ */
export const ProductDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, addToCart, triggerFlyToCart } = useApp();
  const [product, setProduct] = useState<ProductView | null>(null);
  const [related, setRelated] = useState<ProductView[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductView | null>(null);
  const visualRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.getProductBySlug(slug);
      setProduct(res.data.product);
      setRelated(res.data.related);
      setQuantity(1);
      setAdded(false);
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'خطا در دریافت اطلاعات کالا.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [slug]);

  if (loading) return <LoadingSkeleton variant="detail" />;
  if (error || !product) {
    return (
      <div className="space-y-6">
        <ErrorBanner message={error ?? 'محصول یافت نشد.'} onRetry={() => void load()} />
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="text-sm font-bold text-accent hover:underline"
        >
          بازگشت به فهرست محصولات
        </button>
      </div>
    );
  }

  const isOut = !product.is_active || product.available_qty <= 0;

  const handleAdd = async () => {
    if (isOut || adding) return;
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
    <div className="pb-20 sm:pb-0">
      {/* Breadcrumb */}
      <nav aria-label="مسیر صفحه" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <button type="button" onClick={() => navigate('/')} className="hover:text-navy">
          خانه
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/categories/${product.category_slug}`)}
          className="hover:text-navy"
        >
          {product.category_name}
        </button>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-navy">{product.name}</span>
      </nav>

      {/* Contiguous Purchase Module */}
      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div ref={visualRef} className="lg:sticky lg:top-24 lg:col-span-7">
          <div className="overflow-hidden rounded-[var(--radius-card)] border-4 border-surface shadow-[var(--shadow-lift)]">
            <ProductVisual
              name={product.name}
              imageUrl={product.image_url}
              illustrationKey={product.illustration_key}
              className="aspect-[4/3] w-full"
            />
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-card)] lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="washi-tape text-[11px] font-bold">{product.category_name}</span>
            {!product.is_active && (
              <span className="font-semibold text-danger">غیرفعال (توقف فروش)</span>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold leading-snug text-navy sm:text-[28px]">
            {product.name}
          </h1>
          <p className="mt-3 text-sm leading-7 text-ink-secondary">{product.summary}</p>

          <div className="mt-6 border-y border-dashed border-line-strong py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <span className="tabular-nums text-2xl font-extrabold text-navy sm:text-[28px]">
                {formatToman(product.price_rial)}
              </span>
              <span className="text-[11px] text-ink-muted">مقدار API: {formatRial(product.price_rial)}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className={isOut ? 'font-bold text-danger' : 'font-bold text-success'}>
                {isOut
                  ? 'ناموجود در انبار'
                  : `قابل خرید: ${toPersianDigits(product.available_qty)} عدد`}
              </span>
              {product.reserved_qty > 0 && (
                <span className="text-ink-muted">
                  ({toPersianDigits(product.reserved_qty)} عدد در سفارش‌های در انتظار پرداخت)
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-line-strong bg-canvas">
                <button
                  type="button"
                  disabled={isOut || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="کاهش تعداد"
                  className="flex h-full w-10 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="tabular-nums w-10 text-center text-sm font-bold text-navy">
                  {toPersianDigits(quantity)}
                </span>
                <button
                  type="button"
                  disabled={isOut || quantity >= product.available_qty}
                  onClick={() => setQuantity((q) => Math.min(product.available_qty, q + 1))}
                  aria-label="افزایش تعداد"
                  className="flex h-full w-10 items-center justify-center text-navy hover:bg-surface-muted disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={isOut || adding}
                onClick={() => void handleAdd()}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] px-6 text-sm font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  added ? 'bg-success' : 'bg-accent hover:bg-accent-hover'
                }`}
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>به سبد اضافه شد</span>
                  </>
                ) : (
                  <span>
                    {isOut ? 'ناموجود' : adding ? 'در حال افزودن...' : 'افزودن به سبد خرید'}
                  </span>
                )}
              </motion.button>
            </div>

            <InlineNotice tone="info">
              افزودن کالا به سبد خرید موجودی را رزرو نمی‌کند. بررسی و رزرو موجودی تنها هنگام ثبت نهایی سفارش در سرور انجام می‌شود.
            </InlineNotice>
          </div>

          <div className="mt-8 space-y-6">
            <div>
              <h2 className="mb-2 text-sm font-bold text-navy">توضیحات</h2>
              <p className="text-sm leading-8 text-ink-secondary">{product.description}</p>
            </div>

            {product.specs.length > 0 && (
              <div>
                <h2 className="mb-2 text-sm font-bold text-navy">مشخصات</h2>
                <dl className="divide-y divide-line border-y border-line text-sm">
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-ink-muted">{spec.label}</dt>
                      <dd className="font-semibold text-navy">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <ScrollReveal>
          <section className="mt-16 border-t border-dashed border-line-strong pt-12">
            <h2 className="mb-6 text-xl font-extrabold text-navy">محصولات مشابه</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onOpen={(s) => navigate(`/products/${s}`)}
                  onAddToCart={(id) => addToCart(id, 1)}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 py-3 shadow-[var(--shadow-lift)] sm:hidden">
        <span className="tabular-nums text-base font-extrabold text-navy">{formatToman(product.price_rial)}</span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={isOut || adding}
          onClick={() => void handleAdd()}
          className={`h-10 rounded-[var(--radius-control)] px-5 text-sm font-bold text-white disabled:opacity-45 ${
            added ? 'bg-success' : 'bg-accent'
          }`}
        >
          {isOut ? 'ناموجود' : added ? 'اضافه شد' : 'افزودن به سبد'}
        </motion.button>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onOpenFull={(s) => navigate(`/products/${s}`)}
      />
    </div>
  );
};

/* ============================================================================
 * 4. Categories Browsing Page (NO English slugs!)
 * ============================================================================ */
export const CategoriesPage: React.FC = () => {
  const { navigate } = useApp();
  const [categories, setCategories] = useState<Array<Category & { product_count: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void catalogApi
      .listCategories(false)
      .then((res) => setCategories(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="دسته‌بندی‌های لوازم‌التحریر"
        subtitle="برای مشاهده سریع محصولات مرتبط، یکی از دسته‌های فعال فروشگاه را انتخاب کنید."
      />

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <ScrollReveal key={cat.id} delay={idx * 0.05}>
              <InteractiveCategoryCard
                category={cat}
                tintClass={CATEGORY_TINTS[idx % CATEGORY_TINTS.length]}
                onClick={() => navigate(`/categories/${cat.slug}`)}
              />
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 5. Search Results Page
 * ============================================================================ */
export const SearchPage: React.FC = () => {
  const { searchParams, navigate, addToCart } = useApp();
  const initialQ = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<ProductView[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductView | null>(null);

  const runSearch = async (q: string) => {
    setLoading(true);
    setSearched(true);
    try {
      const res = await catalogApi.listProducts({ q, page_size: 24 });
      setResults(res.data.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch(initialQ);
  }, [initialQ]);

  return (
    <div>
      <PageHeader title="جستجو در دفترک" subtitle="نام محصول یا دسته‌بندی موردنظرتان را جستجو کنید." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
          void runSearch(query);
        }}
        className="mb-8 flex max-w-2xl gap-2"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="مثال: دفتر کتان، خودنویس، پلنر هفتگی..."
          aria-label="عبارت جستجو"
          className="h-12 flex-1 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
        <motion.button
          type="submit"
          whileTap={{ scale: 0.97 }}
          className="h-12 shrink-0 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-6 text-sm font-bold text-white hover:bg-accent-hover"
        >
          جستجو
        </motion.button>
      </form>

      {loading && <LoadingSkeleton rows={6} />}
      {!loading && searched && results.length === 0 && (
        <EmptyState
          title="نتیجه‌ای یافت نشد"
          description="عبارت دیگری امتحان کنید یا کل فهرست محصولات را مرور نمایید."
          actionLabel="مشاهده همه محصولات"
          onAction={() => navigate('/catalog')}
        />
      )}
      {!loading && results.length > 0 && (
        <>
          <p className="mb-5 text-xs font-medium text-ink-secondary">
            {toPersianDigits(results.length)} نتیجه
            {initialQ ? ` برای «${initialQ}»` : ''}
          </p>
          <motion.div
            layout
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {results.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={(s) => navigate(`/products/${s}`)}
                onAddToCart={(id) => addToCart(id, 1)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </motion.div>
        </>
      )}

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onOpenFull={(s) => navigate(`/products/${s}`)}
      />
    </div>
  );
};

/* ============================================================================
 * 6. Login Page (Split Layout with Illustration Panel)
 * ============================================================================ */
export const LoginPage: React.FC = () => {
  const { navigate, refreshSession, notify } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await accountsApi.login(email, password);
      await refreshSession();
      notify(`خوش آمدید، ${res.data.full_name}`, 'success');
      navigate(res.data.role === 'MANAGER' ? '/admin' : '/account');
    } catch (err) {
      setError(err instanceof ApiException ? err.message : 'ورود با خطا مواجه شد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <div className="flex h-full flex-col justify-center rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="flex items-center gap-2">
            <span className="h-6 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <h1 className="text-2xl font-extrabold text-navy">ورود به دفترک</h1>
          </div>
          <p className="mt-2 text-sm text-ink-secondary">
            برای مدیریت سبد خرید، نشانی‌ها و سفارش‌ها وارد شوید.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && <ErrorBanner message={error} />}

            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-navy">
                نشانی ایمیل
              </label>
              <input
                id="login-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.ir"
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-navy">
                گذرواژه
              </label>
              <input
                id="login-password"
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              className="h-11 w-full rounded-[var(--radius-control)] bg-accent text-sm font-bold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting ? 'در حال بررسی...' : 'ورود به حساب'}
            </motion.button>
          </form>

          <div className="mt-6 border-t border-dashed border-line pt-5">
            <p className="mb-2.5 text-xs text-ink-muted">
              حساب‌های موقت برای آزمایش محلی (بدون رمز واقعی):
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEmail('sara.rahimi@example.ir');
                  setPassword('demo-customer');
                }}
                className="rounded-[var(--radius-control)] border border-navy/25 bg-navy-soft/60 px-3 py-2 text-xs font-semibold text-navy transition-colors hover:bg-navy-soft"
              >
                تکمیل حساب مشتری
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('manager@daftarak.ir');
                  setPassword('demo-manager');
                }}
                className="rounded-[var(--radius-control)] border border-accent/30 bg-accent-soft/60 px-3 py-2 text-xs font-semibold text-accent-hover transition-colors hover:bg-accent-soft"
              >
                تکمیل حساب مدیر
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            حساب کاربری ندارید؟{' '}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="font-bold text-accent hover:underline"
            >
              ثبت‌نام کنید
            </button>
          </p>
        </div>
      </div>

      <div className="hidden lg:col-span-6 lg:block">
        <AuthStudioIllustration mode="login" />
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. Registration Page (Split Layout with Illustration Panel)
 * ============================================================================ */
export const RegisterPage: React.FC = () => {
  const { navigate, refreshSession, notify } = useApp();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setFieldErrors({ confirm_password: 'تکرار گذرواژه با گذرواژه مطابقت ندارد.' });
      return;
    }
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await accountsApi.register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      await refreshSession();
      notify('حساب کاربری شما با موفقیت ایجاد شد.', 'success');
      navigate('/account');
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.message);
        setFieldErrors(err.fieldErrors ?? {});
      } else {
        setError('ثبت‌نام با خطا مواجه شد.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <div className="flex h-full flex-col justify-center rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="flex items-center gap-2">
            <span className="h-6 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <h1 className="text-2xl font-extrabold text-navy">ایجاد حساب کاربری</h1>
          </div>
          <p className="mt-2 text-sm text-ink-secondary">
            ثبت‌نام ساده برای پیگیری سفارش‌ها و ذخیره نشانی‌های ارسال.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}

            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-sm font-semibold text-navy">
                نام و نام خانوادگی
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              {fieldErrors.full_name && <p className="mt-1 text-xs text-danger">{fieldErrors.full_name}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold text-navy">
                نشانی ایمیل
              </label>
              <input
                id="reg-email"
                type="email"
                required
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-danger">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold text-navy">
                شماره همراه
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                dir="ltr"
                placeholder="09123456789"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              {fieldErrors.phone && <p className="mt-1 text-xs text-danger">{fieldErrors.phone}</p>}
            </div>

            <div>
              <label htmlFor="reg-pass" className="mb-1.5 block text-sm font-semibold text-navy">
                گذرواژه (حداقل ۸ کاراکتر)
              </label>
              <input
                id="reg-pass"
                type="password"
                required
                dir="ltr"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              {fieldErrors.password && <p className="mt-1 text-xs text-danger">{fieldErrors.password}</p>}
            </div>

            <div>
              <label htmlFor="reg-pass-confirm" className="mb-1.5 block text-sm font-semibold text-navy">
                تکرار گذرواژه
              </label>
              <input
                id="reg-pass-confirm"
                type="password"
                required
                dir="ltr"
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              {fieldErrors.confirm_password && (
                <p className="mt-1 text-xs text-danger">{fieldErrors.confirm_password}</p>
              )}
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent text-sm font-bold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'در حال ثبت...' : 'ایجاد حساب'}</span>
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            پیش‌تر ثبت‌نام کرده‌اید؟{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="font-bold text-accent hover:underline"
            >
              ورود به حساب
            </button>
          </p>
        </div>
      </div>

      <div className="hidden lg:col-span-6 lg:block">
        <AuthStudioIllustration mode="register" />
      </div>
    </div>
  );
};
