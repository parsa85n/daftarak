import type {
  OrderStatus,
  PaymentStatus,
  RefundStatus,
  ReservationStatus,
  StockMovementType,
  UserRole,
} from '../types/domain';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; toneClass: string; description: string }
> = {
  PENDING_PAYMENT: {
    label: 'در انتظار پرداخت',
    toneClass: 'text-warning',
    description: 'موجودی اقلام به‌صورت موقت رزرو شده و مهلت پرداخت در حال سپری‌شدن است.',
  },
  PAID: {
    label: 'پرداخت‌شده',
    toneClass: 'text-success',
    description: 'تراکنش توسط سرور تأیید شده و سفارش آماده پردازش در انبار است.',
  },
  PROCESSING: {
    label: 'در حال آماده‌سازی',
    toneClass: 'text-accent',
    description: 'اقلام سفارش در حال بسته‌بندی و کنترل کیفی هستند.',
  },
  SHIPPED: {
    label: 'ارسال‌شده',
    toneClass: 'text-accent',
    description: 'مرسوله تحویل شرکت حمل‌ونقل شده است.',
  },
  DELIVERED: {
    label: 'تحویل‌شده',
    toneClass: 'text-success',
    description: 'سفارش با موفقیت تحویل گیرنده شده است.',
  },
  CANCELLED: {
    label: 'لغوشده',
    toneClass: 'text-danger',
    description: 'سفارش لغو شده و در صورت پرداخت قبلی، بازپرداخت در صف بررسی قرار می‌گیرد.',
  },
  EXPIRED: {
    label: 'منقضی‌شده',
    toneClass: 'text-ink-muted',
    description: 'مهلت پرداخت به پایان رسیده و رزرو موجودی آزاد شده است.',
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; toneClass: string }> = {
  PENDING: { label: 'در انتظار تأیید درگاه', toneClass: 'text-warning' },
  SUCCEEDED: { label: 'موفق (تأییدشده)', toneClass: 'text-success' },
  FAILED: { label: 'ناموفق', toneClass: 'text-danger' },
  CANCELLED: { label: 'لغوشده در درگاه', toneClass: 'text-ink-muted' },
};

export const REFUND_STATUS_META: Record<RefundStatus, { label: string; toneClass: string }> = {
  NONE: { label: 'ندارد', toneClass: 'text-ink-muted' },
  PENDING: { label: 'بازپرداخت در انتظار اقدام', toneClass: 'text-warning' },
  COMPLETED: { label: 'بازپرداخت انجام‌شده', toneClass: 'text-success' },
};

export const RESERVATION_STATUS_META: Record<ReservationStatus, { label: string; toneClass: string }> = {
  ACTIVE: { label: 'رزرو فعال', toneClass: 'text-warning' },
  CONSUMED: { label: 'کسر‌شده (فروش قطعی)', toneClass: 'text-success' },
  RELEASED: { label: 'آزادشده', toneClass: 'text-ink-muted' },
};

export const MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  INITIAL: 'موجودی اولیه',
  RESERVE: 'رزرو سفارش',
  RELEASE: 'آزادسازی رزرو',
  SALE_OUT: 'خروج بابت فروش',
  CANCEL_RETURN: 'برگشت بابت لغو',
  MANUAL_ADJUST: 'تعدیل دستی انبار',
};

export const ACTOR_ROLE_LABELS: Record<UserRole | 'SANDBOX_GATEWAY' | 'SCHEDULER', string> = {
  GUEST: 'مهمان',
  CUSTOMER: 'مشتری',
  MANAGER: 'مدیر فروشگاه',
  SANDBOX_GATEWAY: 'درگاه آزمایشی',
  SCHEDULER: 'زمان‌بند خودکار',
};

export const ALLOWED_MANAGER_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PAID: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
};

export const FREE_SHIPPING_THRESHOLD_RIAL = 15_000_000; // ۱,۵۰۰,۰۰۰ تومان
export const FLAT_SHIPPING_RIAL = 650_000; // ۶۵,۰۰۰ تومان
export const PAYMENT_DEADLINE_MINUTES = 15;
