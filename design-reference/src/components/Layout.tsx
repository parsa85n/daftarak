import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types/domain';
import { toPersianDigits } from '../utils/format';
import { CartDrawer } from './CartDrawer';
import { ProductIllustration } from './StationeryIllustrations';
import { ToastStack } from './UI';

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'GUEST', label: 'مهمان' },
  { value: 'CUSTOMER', label: 'مشتری' },
  { value: 'MANAGER', label: 'مدیر فروشگاه' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    user,
    role,
    cart,
    switchRole,
    toasts,
    dismissToast,
    dataSourceMode,
    cartTargetRef,
    flyItems,
    cartBumpKey,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [stripDismissed, setStripDismissed] = useState(false);

  const navLinks = [
    { label: 'خانه', to: '/', match: (r: string) => r === '/' },
    { label: 'محصولات', to: '/catalog', match: (r: string) => r.startsWith('/catalog') || r.startsWith('/products') },
    { label: 'دسته‌بندی‌ها', to: '/categories', match: (r: string) => r.startsWith('/categories') },
    ...(role !== 'GUEST'
      ? [{ label: 'سفارش‌ها', to: '/account/orders', match: (r: string) => r.startsWith('/account/orders') }]
      : []),
    ...(role === 'MANAGER'
      ? [{ label: 'مدیریت', to: '/admin', match: (r: string) => r.startsWith('/admin') }]
      : []),
  ];

  const handleNav = (to: string) => {
    setMobileMenuOpen(false);
    navigate(to);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Slim dismissible preview strip for isolated mock API fallback & role testing */}
      {dataSourceMode === 'mock' && !stripDismissed && (
        <div className="border-b border-navy/20 bg-surface-muted">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1 text-[11px] text-ink-secondary sm:px-6">
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="whitespace-nowrap font-semibold text-navy">داده موقت / پیش‌نمایش</span>
              <span aria-hidden="true" className="text-line-strong">
                ·
              </span>
              <span className="hidden whitespace-nowrap text-ink-muted sm:inline">پیش‌نمایش نقش:</span>
              <div className="flex items-center gap-1" role="group" aria-label="تغییر نقش پیش‌نمایش">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => void switchRole(opt.value)}
                    className={`whitespace-nowrap shrink-0 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      role === opt.value
                        ? 'bg-accent text-white'
                        : 'text-navy/80 hover:bg-surface hover:text-navy'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStripDismissed(true)}
              aria-label="بستن نوار اطلاع‌رسانی"
              className="shrink-0 text-ink-muted hover:text-navy"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Bold 30% Ink Navy Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-navy-deep bg-navy text-canvas shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-canvas transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-inner)] bg-accent text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                <path
                  d="M5 4.5C5 3.67 5.67 3 6.5 3H17.5C18.33 3 19 3.67 19 4.5V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                />
                <path d="M9.5 3V21" stroke="currentColor" strokeWidth="1.6" />
                <path d="M12.5 8.5H16M12.5 12H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <span>دفترک</span>
          </button>

          {/* Navigation Links with sliding active indicator */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="منوی اصلی">
            {navLinks.map((link) => {
              const active = link.match(route);
              return (
                <button
                  key={link.to}
                  type="button"
                  onClick={() => handleNav(link.to)}
                  className={`relative whitespace-nowrap shrink-0 px-1 py-1.5 text-sm font-semibold transition-colors ${
                    active ? 'text-canvas' : 'text-canvas/75 hover:text-canvas'
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-0 -bottom-[17px] h-[3px] rounded-t-full bg-accent"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Action Group */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleNav('/search')}
              aria-label="جستجو در محصولات"
              className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-canvas/85 transition-colors hover:bg-navy-deep hover:text-canvas"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <motion.button
              ref={cartTargetRef}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setCartDrawerOpen(true)}
              aria-label="بازکردن سبد خرید"
              className="relative flex h-10 items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] bg-navy-deep/75 px-3 text-sm font-semibold text-canvas transition-colors hover:bg-navy-deep"
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="hidden sm:inline">سبد</span>
              {cart && cart.total_items > 0 && (
                <motion.span
                  key={cartBumpKey}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: [1.35, 0.92, 1] }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white"
                >
                  {toPersianDigits(cart.total_items)}
                </motion.span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleNav(user ? (role === 'MANAGER' ? '/admin' : '/account') : '/login')}
              className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-4 text-sm font-bold text-white transition-colors hover:bg-accent-hover sm:inline-flex"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span>{user ? user.full_name.split(' ')[0] : 'ورود'}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="بازکردن منو"
              className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-canvas hover:bg-navy-deep md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Animated Mobile Slide-over Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="منوی موبایل">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-navy-deep/55"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-canvas p-6 shadow-[var(--shadow-drawer)]"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <span className="text-lg font-extrabold text-navy">دفترک</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="بستن منو"
                  className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-ink-muted hover:bg-surface-muted hover:text-navy"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="mt-5 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <button
                    key={link.to}
                    type="button"
                    onClick={() => handleNav(link.to)}
                    className={`rounded-[var(--radius-control)] px-3 py-2.5 text-right text-sm font-semibold transition-colors ${
                      link.match(route)
                        ? 'bg-accent text-white'
                        : 'text-navy hover:bg-surface-muted'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNav(user ? '/account' : '/login')}
                  className="mt-2 rounded-[var(--radius-control)] border border-navy/20 bg-surface px-3 py-2.5 text-right text-sm font-semibold text-navy hover:bg-navy-soft"
                >
                  {user ? `حساب کاربری (${user.full_name})` : 'ورود / ثبت‌نام'}
                </button>
              </nav>

              <div className="mt-auto border-t border-line pt-4">
                <p className="mb-2 text-xs text-ink-muted">پیش‌نمایش نقش کاربر</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {ROLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        void switchRole(opt.value);
                        setMobileMenuOpen(false);
                      }}
                      className={`rounded-[var(--radius-control)] px-2 py-2 text-[11px] font-semibold transition-colors ${
                        role === opt.value
                          ? 'bg-accent text-white'
                          : 'border border-line-strong bg-surface text-navy hover:bg-surface-muted'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>

      {/* Bold 30% Ink Navy Grid Footer */}
      <footer className="bg-navy-grid mt-16 border-t-4 border-accent text-canvas">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="text-xl font-extrabold text-canvas">دفترک</p>
            <p className="text-sm leading-relaxed text-canvas/80">
              فروشگاه منتخب لوازم‌التحریر، دفترهای صحافی‌شده و ابزار نوشتن برای مطالعه و کار روزمره.
            </p>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-canvas">فروشگاه</h3>
            <ul className="space-y-2 text-sm text-canvas/80">
              <li>
                <button type="button" onClick={() => navigate('/catalog')} className="hover:text-accent-soft">
                  همه محصولات
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/categories')} className="hover:text-accent-soft">
                  دسته‌بندی‌ها
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/search')} className="hover:text-accent-soft">
                  جستجو
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-canvas">حساب کاربری</h3>
            <ul className="space-y-2 text-sm text-canvas/80">
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-accent-soft">
                  پیشخوان مشتری
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account/orders')} className="hover:text-accent-soft">
                  تاریخچه سفارش‌ها
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account/addresses')} className="hover:text-accent-soft">
                  نشانی‌های ارسال
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-canvas">شفافیت تراکنش</h3>
            <p className="text-sm leading-relaxed text-canvas/80">
              مبالغ در قرارداد API به‌صورت عدد صحیح ریالی ذخیره شده و در رابط کاربری به تومان نمایش داده می‌شوند. درگاه فعلی صرفاً آزمایشی (Sandbox) است.
            </p>
          </div>
        </div>
        <div className="border-t border-canvas/15 py-4 text-center text-xs text-canvas/70">
          دفترک · طراحی‌شده با آرامش کاغذ و دقت جوهر
        </div>
      </footer>

      {/* Flying thumbnails overlay (transforms & opacity only) */}
      <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
        {flyItems.map((item) => (
          <motion.div
            key={item.id}
            initial={{
              x: item.startX - 28,
              y: item.startY - 28,
              scale: 1,
              opacity: 1,
              rotate: -6,
            }}
            animate={{
              x: item.endX - 18,
              y: item.endY - 18,
              scale: 0.35,
              opacity: 0.25,
              rotate: 12,
            }}
            transition={{
              duration: 0.54,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed left-0 top-0 h-14 w-14 overflow-hidden rounded-[var(--radius-inner)] border-2 border-accent bg-surface shadow-[var(--shadow-lift)]"
          >
            {item.imageUrl ? (
              <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ProductIllustration illustrationKey={item.illustrationKey} className="h-full w-full" />
            )}
          </motion.div>
        ))}
      </div>

      <CartDrawer open={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
