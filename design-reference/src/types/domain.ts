/**
 * Domain types aligned with the 12-table PostgreSQL / Django schema
 * and 7 modules described in the backend specification (123.txt):
 * accounts, catalog, inventory, cart, orders, payments, reports.
 *
 * Monetary fields strictly use integer Rials (*_rial).
 * Display conversion to Toman happens solely in the presentation layer.
 */

export type UserRole = 'GUEST' | 'CUSTOMER' | 'MANAGER';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXPIRED';

export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

export type RefundStatus = 'NONE' | 'PENDING' | 'COMPLETED';

export type ReservationStatus = 'ACTIVE' | 'CONSUMED' | 'RELEASED';

export type StockMovementType =
  | 'INITIAL'
  | 'RESERVE'
  | 'RELEASE'
  | 'SALE_OUT'
  | 'CANCEL_RETURN'
  | 'MANUAL_ADJUST';

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: Exclude<UserRole, 'GUEST'>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: number;
  user_id: number;
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  street_address: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  sort_order: number;
  has_history: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  sku: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  price_rial: number;
  stock_qty: number;
  reserved_qty: number;
  image_url: string | null;
  illustration_key:
    | 'notebook'
    | 'pen'
    | 'planner'
    | 'markers'
    | 'organizer'
    | 'paper'
    | 'ink'
    | 'ruler'
    | 'binder'
    | 'eraser';
  specs: Array<{ label: string; value: string }>;
  is_active: boolean;
  has_history: boolean;
  meta_title: string;
  meta_description: string;
  created_at: string;
  updated_at: string;
}

export interface ProductView extends Product {
  category_name: string;
  category_slug: string;
  available_qty: number;
}

export interface Cart {
  id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: number;
  cart_id: number;
  product_id: number;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export interface CartItemView extends CartItem {
  product: ProductView;
  line_total_rial: number;
  is_available: boolean;
  availability_issue: string | null;
}

export interface CartSummary {
  cart: Cart;
  items: CartItemView[];
  total_items: number;
  subtotal_rial: number;
  shipping_rial: number;
  total_rial: number;
  has_issues: boolean;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number;
  address_snapshot: Omit<Address, 'id' | 'user_id' | 'is_default' | 'created_at' | 'updated_at'>;
  status: OrderStatus;
  subtotal_rial: number;
  shipping_rial: number;
  total_rial: number;
  payment_deadline_at: string;
  customer_note: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name_snapshot: string;
  product_sku_snapshot: string;
  unit_price_rial: number;
  quantity: number;
  line_total_rial: number;
}

export interface Payment {
  id: number;
  order_id: number;
  authority: string;
  gateway_ref_id: string | null;
  amount_rial: number;
  status: PaymentStatus;
  refund_status: RefundStatus;
  refund_note: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StockReservation {
  id: number;
  order_id: number;
  order_item_id: number;
  product_id: number;
  quantity: number;
  status: ReservationStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: number;
  product_id: number;
  order_id: number | null;
  movement_type: StockMovementType;
  quantity_delta: number;
  balance_after: number;
  reason: string;
  actor_name: string;
  created_at: string;
}

export interface OrderStatusHistory {
  id: number;
  order_id: number;
  order_number: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  actor_role: UserRole | 'SANDBOX_GATEWAY' | 'SCHEDULER';
  actor_name: string;
  note: string;
  created_at: string;
}

export interface OrderDetailView extends Order {
  customer_name: string;
  customer_email: string;
  items: OrderItem[];
  payments: Payment[];
  reservations: Array<StockReservation & { product_name: string }>;
  history: OrderStatusHistory[];
}

export interface ApiError {
  code:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'INSUFFICIENT_STOCK'
    | 'PRODUCT_INACTIVE'
    | 'EMPTY_CART'
    | 'INVALID_TRANSITION'
    | 'ORDER_EXPIRED'
    | 'AMOUNT_MISMATCH'
    | 'ALREADY_PAID'
    | 'NETWORK_ERROR';
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface ApiResult<T> {
  data: T;
  meta?: {
    source: 'mock' | 'django';
    total?: number;
    page?: number;
    page_size?: number;
    timestamp: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProductQueryParams {
  q?: string;
  category_slug?: string;
  in_stock_only?: boolean;
  include_inactive?: boolean;
  min_price_rial?: number;
  max_price_rial?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'name';
  page?: number;
  page_size?: number;
}

export interface SalesReport {
  date_from: string;
  date_to: string;
  paid_orders_count: number;
  gross_sales_rial: number;
  refunds_pending_rial: number;
  refunds_pending_count: number;
  average_order_rial: number;
  cancelled_orders_count: number;
  expired_orders_count: number;
  daily_series: Array<{ date_label: string; iso_date: string; revenue_rial: number; orders_count: number }>;
  by_category: Array<{ category_name: string; units_sold: number; revenue_rial: number }>;
  top_products: Array<{ product_id: number; product_name: string; sku: string; units_sold: number; revenue_rial: number }>;
  low_stock_products: ProductView[];
}

export interface SchedulerRunSummary {
  expired_orders_count: number;
  released_reservations_count: number;
  reconciled_payments_count: number;
  ran_at: string;
}
