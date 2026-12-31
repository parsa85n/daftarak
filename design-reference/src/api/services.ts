import type {
  Address,
  ApiResult,
  CartSummary,
  Category,
  OrderDetailView,
  OrderStatus,
  OrderStatusHistory,
  PaginatedResponse,
  Payment,
  Product,
  ProductQueryParams,
  ProductView,
  SalesReport,
  SchedulerRunSummary,
  StockMovement,
  StockReservation,
  User,
  UserRole,
} from '../types/domain';
import {
  API_ENDPOINTS,
  ApiException,
  BackendUnreachableError,
  nowIso,
  requestBackend,
  withMockFallback,
} from './client';
import {
  mockAccounts,
  mockCart,
  mockCatalog,
  mockInventory,
  mockOrders,
  mockPayments,
  mockReports,
} from './mockServices';

function wrap<T>(result: { data: T; source: 'django' | 'mock' }): ApiResult<T> {
  return {
    data: result.data,
    meta: {
      source: result.source,
      timestamp: nowIso(),
    },
  };
}

/* ============================================================================
 * 1. accountsApi — Base route: /api/auth/
 * ============================================================================ */
export const accountsApi = {
  async getSession(): Promise<ApiResult<User | null>> {
    return wrap(
      await withMockFallback(
        () => requestBackend<User | null>(`${API_ENDPOINTS.auth}session/`),
        () => mockAccounts.getSession(),
      ),
    );
  },

  async login(email: string, password: string): Promise<ApiResult<User>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<User>(`${API_ENDPOINTS.auth}login/`, {
            method: 'POST',
            body: { email, password },
          }),
        () => mockAccounts.login(email, password),
      ),
    );
  },

  /**
   * Local preview-only helper to inspect UI visibility for Guest / Customer / Manager.
   * Actual authorization is strictly enforced by the Django backend.
   */
  async switchPreviewRole(role: UserRole): Promise<ApiResult<User | null>> {
    const data = await mockAccounts.switchPreviewRole(role);
    return wrap({ data, source: 'mock' });
  },

  async register(payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<ApiResult<User>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<User>(`${API_ENDPOINTS.auth}register/`, {
            method: 'POST',
            body: payload,
          }),
        () => mockAccounts.register(payload),
      ),
    );
  },

  async logout(): Promise<ApiResult<null>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<null>(`${API_ENDPOINTS.auth}logout/`, {
            method: 'POST',
          }),
        () => mockAccounts.logout(),
      ),
    );
  },

  async updateProfile(payload: { full_name: string; phone: string }): Promise<ApiResult<User>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<User>(`${API_ENDPOINTS.auth}profile/`, {
            method: 'PATCH',
            body: payload,
          }),
        () => mockAccounts.updateProfile(payload),
      ),
    );
  },

  async listAddresses(): Promise<ApiResult<Address[]>> {
    return wrap(
      await withMockFallback(
        () => requestBackend<Address[]>(`${API_ENDPOINTS.auth}addresses/`),
        () => mockAccounts.listAddresses(),
      ),
    );
  },

  async saveAddress(
    payload: Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
    editId?: number,
  ): Promise<ApiResult<Address>> {
    return wrap(
      await withMockFallback(
        () =>
          editId !== undefined
            ? requestBackend<Address>(`${API_ENDPOINTS.auth}addresses/${editId}/`, {
                method: 'PATCH',
                body: payload,
              })
            : requestBackend<Address>(`${API_ENDPOINTS.auth}addresses/`, {
                method: 'POST',
                body: payload,
              }),
        () => mockAccounts.saveAddress(payload, editId),
      ),
    );
  },

  async deleteAddress(addressId: number): Promise<ApiResult<null>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<null>(`${API_ENDPOINTS.auth}addresses/${addressId}/`, {
            method: 'DELETE',
          }),
        () => mockAccounts.deleteAddress(addressId),
      ),
    );
  },

  resetDemoData(): void {
    mockAccounts.resetDemoData();
  },
};

/* ============================================================================
 * 2. catalogApi — Base route: /api/catalog/
 * ============================================================================ */
export const catalogApi = {
  async listCategories(includeInactive = false): Promise<ApiResult<Array<Category & { product_count: number }>>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<Array<Category & { product_count: number }>>(`${API_ENDPOINTS.catalog}categories/`, {
            query: includeInactive ? { include_inactive: true } : undefined,
          }),
        () => mockCatalog.listCategories(includeInactive),
      ),
    );
  },

  async saveCategory(
    payload: { name: string; slug: string; description: string; sort_order: number; is_active: boolean },
    editId?: number,
  ): Promise<ApiResult<Category>> {
    return wrap(
      await withMockFallback(
        () =>
          editId !== undefined
            ? requestBackend<Category>(`${API_ENDPOINTS.catalog}categories/${editId}/`, {
                method: 'PATCH',
                body: payload,
              })
            : requestBackend<Category>(`${API_ENDPOINTS.catalog}categories/`, {
                method: 'POST',
                body: payload,
              }),
        () => mockCatalog.saveCategory(payload, editId),
      ),
    );
  },

  async toggleCategoryActive(categoryId: number): Promise<ApiResult<Category>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<Category>(`${API_ENDPOINTS.catalog}categories/${categoryId}/toggle-active/`, {
            method: 'POST',
          }),
        () => mockCatalog.toggleCategoryActive(categoryId),
      ),
    );
  },

  async listProducts(params: ProductQueryParams = {}): Promise<ApiResult<PaginatedResponse<ProductView>>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<PaginatedResponse<ProductView>>(`${API_ENDPOINTS.catalog}products/`, {
            query: {
              q: params.q,
              category_slug: params.category_slug,
              in_stock_only: params.in_stock_only,
              include_inactive: params.include_inactive,
              min_price_rial: params.min_price_rial,
              max_price_rial: params.max_price_rial,
              sort: params.sort,
              page: params.page,
              page_size: params.page_size,
            },
          }),
        () => mockCatalog.listProducts(params),
      ),
    );
  },

  async getProductBySlug(slug: string): Promise<ApiResult<{ product: ProductView; related: ProductView[] }>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<{ product: ProductView; related: ProductView[] }>(
            `${API_ENDPOINTS.catalog}products/${encodeURIComponent(slug)}/`,
          ),
        () => mockCatalog.getProductBySlug(slug),
      ),
    );
  },

  async saveProduct(
    payload: {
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
    },
    editId?: number,
  ): Promise<ApiResult<ProductView>> {
    return wrap(
      await withMockFallback(
        () =>
          editId !== undefined
            ? requestBackend<ProductView>(`${API_ENDPOINTS.catalog}products/${editId}/`, {
                method: 'PATCH',
                body: payload,
              })
            : requestBackend<ProductView>(`${API_ENDPOINTS.catalog}products/`, {
                method: 'POST',
                body: payload,
              }),
        () => mockCatalog.saveProduct(payload, editId),
      ),
    );
  },

  async toggleProductActive(productId: number): Promise<ApiResult<ProductView>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<ProductView>(`${API_ENDPOINTS.catalog}products/${productId}/toggle-active/`, {
            method: 'POST',
          }),
        () => mockCatalog.toggleProductActive(productId),
      ),
    );
  },
};

/* ============================================================================
 * 3. inventoryApi — Base route: /api/inventory/
 * ============================================================================ */
export const inventoryApi = {
  async getSnapshot(): Promise<
    ApiResult<{
      products: ProductView[];
      reservations: Array<StockReservation & { product_name: string; order_number: string }>;
      movements: Array<StockMovement & { product_name: string; sku: string; order_number: string | null }>;
    }>
  > {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<{
            products: ProductView[];
            reservations: Array<StockReservation & { product_name: string; order_number: string }>;
            movements: Array<StockMovement & { product_name: string; sku: string; order_number: string | null }>;
          }>(`${API_ENDPOINTS.inventory}snapshot/`),
        () => mockInventory.getSnapshot(),
      ),
    );
  },

  async adjustStock(productId: number, delta: number, reason: string): Promise<ApiResult<ProductView>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<ProductView>(`${API_ENDPOINTS.inventory}adjust/`, {
            method: 'POST',
            body: { product_id: productId, delta, reason },
          }),
        () => mockInventory.adjustStock(productId, delta, reason),
      ),
    );
  },
};

/* ============================================================================
 * 4. cartApi — Base route: /api/cart/
 * ============================================================================ */
export const cartApi = {
  async getCart(): Promise<ApiResult<CartSummary | null>> {
    return wrap(
      await withMockFallback(
        () => requestBackend<CartSummary | null>(API_ENDPOINTS.cart),
        () => mockCart.getCart(),
      ),
    );
  },

  async addItem(productId: number, quantity = 1): Promise<ApiResult<CartSummary>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<CartSummary>(`${API_ENDPOINTS.cart}items/`, {
            method: 'POST',
            body: { product_id: productId, quantity },
          }),
        () => mockCart.addItem(productId, quantity),
      ),
    );
  },

  async updateItemQuantity(cartItemId: number, quantity: number): Promise<ApiResult<CartSummary>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<CartSummary>(`${API_ENDPOINTS.cart}items/${cartItemId}/`, {
            method: 'PATCH',
            body: { quantity },
          }),
        () => mockCart.updateItemQuantity(cartItemId, quantity),
      ),
    );
  },

  async removeItem(cartItemId: number): Promise<ApiResult<CartSummary>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<CartSummary>(`${API_ENDPOINTS.cart}items/${cartItemId}/`, {
            method: 'DELETE',
          }),
        () => mockCart.removeItem(cartItemId),
      ),
    );
  },
};

/* ============================================================================
 * 5. ordersApi — Base route: /api/orders/
 * ============================================================================ */
export const ordersApi = {
  async createOrderFromCart(addressId: number, customerNote = ''): Promise<ApiResult<OrderDetailView>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<OrderDetailView>(API_ENDPOINTS.orders, {
            method: 'POST',
            body: { address_id: addressId, customer_note: customerNote },
          }),
        () => mockOrders.createOrderFromCart(addressId, customerNote),
      ),
    );
  },

  async listMyOrders(statusFilter?: OrderStatus): Promise<ApiResult<OrderDetailView[]>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<OrderDetailView[]>(`${API_ENDPOINTS.orders}my/`, {
            query: statusFilter ? { status: statusFilter } : undefined,
          }),
        () => mockOrders.listMyOrders(statusFilter),
      ),
    );
  },

  async listAllOrders(statusFilter?: OrderStatus): Promise<ApiResult<OrderDetailView[]>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<OrderDetailView[]>(`${API_ENDPOINTS.orders}all/`, {
            query: statusFilter ? { status: statusFilter } : undefined,
          }),
        () => mockOrders.listAllOrders(statusFilter),
      ),
    );
  },

  async getOrderByNumber(orderNumber: string): Promise<ApiResult<OrderDetailView>> {
    return wrap(
      await withMockFallback(
        () => requestBackend<OrderDetailView>(`${API_ENDPOINTS.orders}${encodeURIComponent(orderNumber)}/`),
        () => mockOrders.getOrderByNumber(orderNumber),
      ),
    );
  },

  async cancelOrder(orderNumber: string, reason = ''): Promise<ApiResult<OrderDetailView>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<OrderDetailView>(`${API_ENDPOINTS.orders}${encodeURIComponent(orderNumber)}/cancel/`, {
            method: 'POST',
            body: { reason },
          }),
        () => mockOrders.cancelOrder(orderNumber, reason),
      ),
    );
  },

  async transitionOrderStatus(orderNumber: string, toStatus: OrderStatus, note = ''): Promise<ApiResult<OrderDetailView>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<OrderDetailView>(`${API_ENDPOINTS.orders}${encodeURIComponent(orderNumber)}/status/`, {
            method: 'POST',
            body: { to_status: toStatus, note },
          }),
        () => mockOrders.transitionOrderStatus(orderNumber, toStatus, note),
      ),
    );
  },

  async runScheduler(forceExpireAllPending = false): Promise<ApiResult<SchedulerRunSummary>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<SchedulerRunSummary>(`${API_ENDPOINTS.orders}scheduler/run/`, {
            method: 'POST',
            body: { force_expire_all_pending: forceExpireAllPending },
          }),
        () => mockOrders.runScheduler(forceExpireAllPending),
      ),
    );
  },

  async listGlobalHistory(): Promise<ApiResult<OrderStatusHistory[]>> {
    return wrap(
      await withMockFallback(
        () => requestBackend<OrderStatusHistory[]>(`${API_ENDPOINTS.orders}history/`),
        () => mockOrders.listGlobalHistory(),
      ),
    );
  },
};

/* ============================================================================
 * 6. paymentsApi — Base route: /api/payments/
 * CRITICAL: Never artificially mark a payment as SUCCEEDED when offline.
 * ============================================================================ */
export const paymentsApi = {
  async initiatePayment(
    orderNumber: string,
  ): Promise<ApiResult<{ payment: Payment; order: OrderDetailView; reused: boolean }>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<{ payment: Payment; order: OrderDetailView; reused: boolean }>(
            `${API_ENDPOINTS.payments}initiate/`,
            {
              method: 'POST',
              body: { order_number: orderNumber },
            },
          ),
        () => mockPayments.initiatePayment(orderNumber),
      ),
    );
  },

  async getPaymentByAuthority(authority: string): Promise<ApiResult<{ payment: Payment; order: OrderDetailView }>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<{ payment: Payment; order: OrderDetailView }>(
            `${API_ENDPOINTS.payments}authority/${encodeURIComponent(authority)}/`,
          ),
        () => mockPayments.getPaymentByAuthority(authority),
      ),
    );
  },

  /**
   * Real server-side payment verification.
   * Never falls back to a fake SUCCEEDED status when the backend is unreachable.
   */
  async verifySandboxCallback(
    authority: string,
    outcome: 'SUCCEEDED' | 'FAILED' | 'CANCELLED',
  ): Promise<
    ApiResult<{
      payment: Payment;
      order: OrderDetailView;
      message: string;
      idempotent_replay: boolean;
    }>
  > {
    try {
      const data = await requestBackend<{
        payment: Payment;
        order: OrderDetailView;
        message: string;
        idempotent_replay: boolean;
      }>(`${API_ENDPOINTS.payments}verify/`, {
        method: 'POST',
        body: { authority, outcome },
      });
      return wrap({ data, source: 'django' });
    } catch (err) {
      if (err instanceof BackendUnreachableError) {
        throw new ApiException({
          code: 'NETWORK_ERROR',
          message:
            'اتصال به بک‌اند برقرار نیست؛ نتیجه پرداخت تأیید نشد و هیچ پرداختی به‌صورت مصنوعی «موفق» ثبت نمی‌گردد.',
        });
      }
      throw err;
    }
  },

  async listAllPayments(): Promise<
    ApiResult<Array<Payment & { order_number: string; order_status: OrderStatus; customer_name: string }>>
  > {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<
            Array<Payment & { order_number: string; order_status: OrderStatus; customer_name: string }>
          >(API_ENDPOINTS.payments),
        () => mockPayments.listAllPayments(),
      ),
    );
  },

  async completeRefund(paymentId: number, note = ''): Promise<ApiResult<Payment>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<Payment>(`${API_ENDPOINTS.payments}${paymentId}/complete-refund/`, {
            method: 'POST',
            body: { note },
          }),
        () => mockPayments.completeRefund(paymentId, note),
      ),
    );
  },
};

/* ============================================================================
 * 7. reportsApi — Base route: /api/reports/
 * ============================================================================ */
export const reportsApi = {
  async getSalesReport(dateFrom?: string, dateTo?: string): Promise<ApiResult<SalesReport>> {
    return wrap(
      await withMockFallback(
        () =>
          requestBackend<SalesReport>(`${API_ENDPOINTS.reports}sales/`, {
            query: {
              date_from: dateFrom,
              date_to: dateTo,
            },
          }),
        () => mockReports.getSalesReport(dateFrom, dateTo),
      ),
    );
  },
};
