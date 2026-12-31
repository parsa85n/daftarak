import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Inbox } from 'lucide-react';
import type { ToastMessage } from '../context/AppContext';

export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="mb-8 flex flex-col gap-4 border-b border-dashed border-line-strong pb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5">
        <span className="inline-block h-6 w-1.5 rounded-full bg-accent" aria-hidden="true" />
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[30px]">{title}</h1>
      </div>
      {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{subtitle}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number; variant?: 'grid' | 'table' | 'detail' }> = ({
  rows = 6,
  variant = 'grid',
}) => {
  if (variant === 'table') {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="در حال بارگذاری اطلاعات">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 w-full animate-pulse rounded-[var(--radius-inner)] bg-surface-subtle" />
        ))}
      </div>
    );
  }
  if (variant === 'detail') {
    return (
      <div className="grid gap-8 lg:grid-cols-12" aria-busy="true" aria-label="در حال بارگذاری جزئیات">
        <div className="aspect-[4/3] animate-pulse rounded-[var(--radius-card)] bg-surface-subtle lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-6 w-1/3 animate-pulse rounded bg-surface-subtle" />
          <div className="h-9 w-3/4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-20 w-full animate-pulse rounded bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded bg-surface-subtle" />
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-[var(--radius-card)] border border-line bg-surface p-3">
          <div className="aspect-[4/3] w-full animate-pulse rounded-[var(--radius-inner)] bg-surface-subtle" />
          <div className="h-3.5 w-1/4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-5 w-3/4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-8 w-full animate-pulse rounded bg-surface-subtle" />
        </div>
      ))}
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-dot-grid flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-line-strong px-6 py-14 text-center">
    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-soft text-navy">
      <Inbox className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
    </span>
    <h3 className="text-base font-bold text-navy">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">{description}</p>
    {actionLabel && onAction && (
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onAction}
        className="mt-5 inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
      >
        {actionLabel}
      </motion.button>
    )}
  </div>
);

export const ErrorBanner: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed">{message}</p>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 self-start rounded-[var(--radius-control)] border border-danger/30 bg-surface px-3.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft sm:self-auto"
      >
        تلاش مجدد
      </button>
    )}
  </div>
);

export const InlineNotice: React.FC<{
  tone?: 'info' | 'warning' | 'success' | 'danger';
  title?: string;
  children: React.ReactNode;
}> = ({ tone = 'info', title, children }) => {
  const styles = {
    info: 'border-navy/20 bg-navy-soft text-navy',
    warning: 'border-warning/25 bg-warning-soft text-warning',
    success: 'border-success/25 bg-success-soft text-success',
    danger: 'border-danger/25 bg-danger-soft text-danger',
  }[tone];

  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;

  return (
    <div className={`rounded-[var(--radius-card)] border px-4 py-3.5 text-sm leading-relaxed ${styles}`}>
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          {title && <p className="mb-0.5 font-bold">{title}</p>}
          <div className="text-ink-secondary">{children}</div>
        </div>
      </div>
    </div>
  );
};

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => (
  <div
    className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:left-6 sm:items-start"
    aria-live="polite"
  >
    <AnimatePresence>
      {toasts.map((toast) => (
        <motion.div
          key={toast.id}
          layout
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-[var(--radius-card)] border bg-surface px-4 py-3 text-sm shadow-[var(--shadow-lift)] ${
            toast.kind === 'error'
              ? 'border-danger/35 text-danger'
              : toast.kind === 'success'
              ? 'border-success/35 text-success'
              : 'border-navy/25 text-navy'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : toast.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          )}
          <span className="font-medium text-ink">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="بستن اعلان"
            className="mr-1 shrink-0 text-xs font-medium text-ink-muted hover:text-navy"
          >
            بستن
          </button>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

export const RoleGuardNotice: React.FC<{
  requiredRole: 'CUSTOMER' | 'MANAGER';
  onAction: () => void;
  onSwitchPreview: () => void;
}> = ({ requiredRole, onAction, onSwitchPreview }) => (
  <div className="bg-lined-paper mx-auto my-12 max-w-lg rounded-[var(--radius-card)] border border-line-strong p-8 text-center shadow-[var(--shadow-card)]">
    <span className="washi-tape mx-auto mb-4 text-xs font-bold">دسترسی محدود</span>
    <h2 className="text-lg font-extrabold text-navy">
      {requiredRole === 'MANAGER'
        ? 'این بخش ویژه مدیر فروشگاه است'
        : 'برای دسترسی به این بخش وارد حساب کاربری شوید'}
    </h2>
    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
      پشتیبانی از نقش‌ها و کنترل دسترسی واقعی در بک‌اند Django اعمال می‌شود و مخفی‌سازی عناصر در فرانت‌اند به‌تنهایی معیار امنیت نیست.
    </p>
    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onAction}
        className="whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
      >
        رفتن به صفحه ورود
      </motion.button>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onSwitchPreview}
        className="whitespace-nowrap rounded-[var(--radius-control)] border border-navy/30 bg-surface px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-navy-soft"
      >
        {requiredRole === 'MANAGER' ? 'ورود نمایشی مدیر فروشگاه' : 'ورود نمایشی مشتری'}
      </motion.button>
    </div>
  </div>
);
