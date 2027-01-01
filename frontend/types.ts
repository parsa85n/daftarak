export interface User {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  description: string;
  price_irr: number;
  category: Category;
  in_stock: boolean;
}

export interface Page<T> {
  count: number;
  page: number;
  page_size: number;
  results: T[];
}

export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  quantity: number;
  unit_price_irr: number;
  line_total_irr: number;
}

export interface Cart {
  items: CartItem[];
  total_irr: number;
}

export type OrderStatus = "pending_payment" | "paid" | "cancelled" | "expired";

export interface OrderItem {
  product_id: number;
  name: string;
  quantity: number;
  unit_price_irr: number;
  line_total_irr: number;
}

export interface Order {
  id: number;
  status: OrderStatus;
  total_irr: number;
  expires_at: string;
  created_at: string;
  items: OrderItem[];
}

export type PaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "reconciliation_required";

export interface Payment {
  id: number;
  order_id: number;
  amount_irr: number;
  status: PaymentStatus;
  checkout_url: string;
  created_at: string;
}

export interface StockItem {
  product_id: number;
  product_name: string;
  on_hand: number;
  reserved: number;
  available: number;
}

export interface SalesReport {
  paid_order_count: number;
  revenue_irr: number;
  reconciliation_required_count: number;
  sold_units: number;
  top_products: Array<{
    product_id: number;
    product_name: string;
    quantity: number;
    revenue_irr: number;
  }>;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  fields: Record<string, string | string[]>;
}
