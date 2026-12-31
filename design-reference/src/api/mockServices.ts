import type {
  Address,
  Cart,
  CartItemView,
  CartSummary,
  Category,
  Order,
  OrderDetailView,
  OrderItem,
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
  ALLOWED_MANAGER_TRANSITIONS,
  FLAT_SHIPPING_RIAL,
  FREE_SHIPPING_THRESHOLD_RIAL,
  PAYMENT_DEADLINE_MINUTES,
} from '../utils/labels';
import { sanitizeSlug } from '../utils/format';
import { ApiException, loadMockDb, nextId, nowIso, resetMockDb, saveMockDb, simulatedLatency } from './client';
import type { MockDatabase } from './mockSeed';

function getCurrentUser(db: MockDatabase): User | null {
  if (db.current_user_id === null) return null;
  return db.users.find((u) => u.id === db.current_user_id && u.is_active) ?? null;
}

function requireUser(db: MockDatabase): User {
  const user = getCurrentUser(db);
  if (!user) {
    throw new ApiException({
      code: 'UNAUTHENTICATED',
      message: 'برای انجام این عملیات باید ابتدا وارد حساب کاربری خود شوید.',
    });
  }
  return user;
}

function requireManager(db: MockDatabase): User {
  const user = requireUser(db);
  if (user.role !== 'MANAGER') {
    throw new ApiException({
      code: 'FORBIDDEN',
      message: 'این بخش تنها در دسترس مدیر فروشگاه است.',
    });
  }
  return user;
}

function hydrateProduct(db: MockDatabase, product: Product): ProductView {
  const category = db.categories.find((c) => c.id === product.category_id);
  const available_qty = Math.max(0, product.stock_qty - product.reserved_qty);
  return {
    ...product,
    category_name: category?.name ?? 'دسته‌بندی نامشخص',
    category_slug: category?.slug ?? 'uncategorized',
    available_qty,
  };
}

function getOrCreateCart(db: MockDatabase, userId: number): Cart {
  let cart = db.carts.find((c) => c.user_id === userId);
  if (!cart) {
    const ts = nowIso();
    cart = { id: nextId(db, 'carts'), user_id: userId, created_at: ts, updated_at: ts };
    db.carts.push(cart);
  }
  return cart;
}

function buildCartSummary(db: MockDatabase, userId: number): CartSummary {
  const cart = getOrCreateCart(db, userId);
  const rawItems = db.cart_items.filter((i) => i.cart_id === cart.id);
  let subtotal_rial = 0;
  let total_items = 0;
  let has_issues = false;

  const items: CartItemView[] = rawItems.map((item) => {
    const productRaw = db.products.find((p) => p.id === item.product_id);
    if (!productRaw) {
      has_issues = true;
      return {
        ...item,
        product: {
          id: item.product_id,
          category_id: 0,
          category_name: 'ناموجود',
          category_slug: '',
          sku: '-',
          name: 'کالای حذف‌شده',
          slug: '',
          summary: '',
          description: '',
          price_rial: 0,
          stock_qty: 0,
          reserved_qty: 0,
          available_qty: 0,
          image_url: null,
          illustration_key: 'notebook',
          specs: [],
          is_active: false,
          has_history: true,
          meta_title: '',
          meta_description: '',
          created_at: nowIso(),
          updated_at: nowIso(),
        },
        line_total_rial: 0,
        is_available: false,
        availability_issue: 'این کالا دیگر در فهرست فروشگاه وجود ندارد.',
      };
    }

    const product = hydrateProduct(db, productRaw);
    const line_total_rial = product.price_rial * item.quantity;
    subtotal_rial += line_total_rial;
    total_items += item.quantity;

    let is_available = true;
    let availability_issue: string | null = null;
    if (!product.is_active) {
      is_available = false;
      availability_issue = 'این کالا غیرفعال شده و امکان خرید آن وجود ندارد.';
      has_issues = true;
    } else if (product.available_qty === 0) {
      is_available = false;
      availability_issue = 'موجودی این کالا به پایان رسیده است.';
      has_issues = true;
    } else if (item.quantity > product.available_qty) {
      is_available = false;
      availability_issue = `حداکثر موجودی قابل خرید ${product.available_qty} عدد است.`;
      has_issues = true;
    }

    return { ...item, product, line_total_rial, is_available, availability_issue };
  });

  const shipping_rial =
    items.length === 0 || subtotal_rial >= FREE_SHIPPING_THRESHOLD_RIAL ? 0 : FLAT_SHIPPING_RIAL;

  return {
    cart,
    items,
    total_items,
    subtotal_rial,
    shipping_rial,
    total_rial: subtotal_rial + shipping_rial,
    has_issues,
  };
}

function hydrateOrderDetail(db: MockDatabase, order: Order): OrderDetailView {
  const customer = db.users.find((u) => u.id === order.user_id);
  const items = db.order_items.filter((i) => i.order_id === order.id);
  const payments = db.payments
    .filter((p) => p.order_id === order.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const reservations = db.stock_reservations
    .filter((r) => r.order_id === order.id)
    .map((r) => ({
      ...r,
      product_name: db.products.find((p) => p.id === r.product_id)?.name ?? `کالا #${r.product_id}`,
    }));
  const history = db.order_status_history
    .filter((h) => h.order_id === order.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  return {
    ...order,
    customer_name: customer?.full_name ?? 'کاربر ناشناس',
    customer_email: customer?.email ?? '-',
    items,
    payments,
    reservations,
    history,
  };
}

function appendHistory(
  db: MockDatabase,
  order: Order,
  from_status: OrderStatus | null,
  to_status: OrderStatus,
  actor_role: OrderStatusHistory['actor_role'],
  actor_name: string,
  note: string,
): void {
  db.order_status_history.push({
    id: nextId(db, 'order_status_history'),
    order_id: order.id,
    order_number: order.order_number,
    from_status,
    to_status,
    actor_role,
    actor_name,
    note,
    created_at: nowIso(),
  });
}

function appendMovement(
  db: MockDatabase,
  product: Product,
  order_id: number | null,
  movement_type: StockMovement['movement_type'],
  quantity_delta: number,
  reason: string,
  actor_name: string,
): void {
  db.stock_movements.push({
    id: nextId(db, 'stock_movements'),
    product_id: product.id,
    order_id,
    movement_type,
    quantity_delta,
    balance_after: Math.max(0, product.stock_qty - product.reserved_qty),
    reason,
    actor_name,
    created_at: nowIso(),
  });
}

function expireOrderInternal(db: MockDatabase, order: Order, reasonNote: string): number {
  if (order.status !== 'PENDING_PAYMENT') return 0;
  const ts = nowIso();
  const prev = order.status;
  order.status = 'EXPIRED';
  order.updated_at = ts;

  let released = 0;
  const activeReservations = db.stock_reservations.filter(
    (r) => r.order_id === order.id && r.status === 'ACTIVE',
  );
  for (const res of activeReservations) {
    res.status = 'RELEASED';
    res.updated_at = ts;
    released += 1;
    const product = db.products.find((p) => p.id === res.product_id);
    if (product) {
      product.reserved_qty = Math.max(0, product.reserved_qty - res.quantity);
      product.updated_at = ts;
      appendMovement(db, product, order.id, 'RELEASE', res.quantity, reasonNote, 'زمان‌بند خودکار');
    }
  }

  for (const payment of db.payments.filter((p) => p.order_id === order.id && p.status === 'PENDING')) {
    payment.status = 'CANCELLED';
    payment.updated_at = ts;
  }

  appendHistory(db, order, prev, 'EXPIRED', 'SCHEDULER', 'زمان‌بند خودکار', reasonNote);
  return released;
}

/* ============================================================================
 * Isolated fallback mock implementations (used only when backend is unreachable)
 * ============================================================================ */
export const mockAccounts = {
  async getSession(): Promise<User | null> {
    await simulatedLatency(80);
    return getCurrentUser(loadMockDb());
  },

  async login(email: string, password: string): Promise<User> {
    await simulatedLatency(160);
    const db = loadMockDb();
    if (!email.trim() || !password.trim()) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'نشانی ایمیل و گذرواژه الزامی هستند.' });
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !user.is_active) {
      throw new ApiException({
        code: 'UNAUTHENTICATED',
        message: 'حساب کاربری با این ایمیل یافت نشد یا غیرفعال است.',
      });
    }
    db.current_user_id = user.id;
    saveMockDb(db);
    return user;
  },

  async switchPreviewRole(role: UserRole): Promise<User | null> {
    await simulatedLatency(60);
    const db = loadMockDb();
    if (role === 'GUEST') {
      db.current_user_id = null;
      saveMockDb(db);
      return null;
    }
    const target = db.users.find((u) => u.role === role && u.is_active) ?? null;
    db.current_user_id = target?.id ?? null;
    saveMockDb(db);
    return target;
  },

  async register(payload: { full_name: string; email: string; phone: string; password: string }): Promise<User> {
    await simulatedLatency(180);
    const db = loadMockDb();
    const fieldErrors: Record<string, string> = {};
    if (payload.full_name.trim().length < 2) fieldErrors.full_name = 'نام و نام خانوادگی باید حداقل ۲ حرف باشد.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) fieldErrors.email = 'نشانی ایمیل معتبر نیست.';
    if (!/^09\d{9}$/.test(payload.phone.trim())) fieldErrors.phone = 'شماره همراه باید با ۰۹ شروع شود و ۱۱ رقم باشد.';
    if (payload.password.length < 8) fieldErrors.password = 'گذرواژه باید حداقل ۸ کاراکتر باشد.';
    if (db.users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      fieldErrors.email = 'این ایمیل پیش‌تر ثبت شده است.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiException({
        code: 'VALIDATION_ERROR',
        message: 'لطفاً خطاهای فرم ثبت‌نام را برطرف کنید.',
        fieldErrors,
      });
    }

    const ts = nowIso();
    const user: User = {
      id: nextId(db, 'users'),
      email: payload.email.trim().toLowerCase(),
      full_name: payload.full_name.trim(),
      phone: payload.phone.trim(),
      role: 'CUSTOMER',
      is_active: true,
      created_at: ts,
      updated_at: ts,
    };
    db.users.push(user);
    db.current_user_id = user.id;
    getOrCreateCart(db, user.id);
    saveMockDb(db);
    return user;
  },

  async logout(): Promise<null> {
    await simulatedLatency(60);
    const db = loadMockDb();
    db.current_user_id = null;
    saveMockDb(db);
    return null;
  },

  async updateProfile(payload: { full_name: string; phone: string }): Promise<User> {
    await simulatedLatency(150);
    const db = loadMockDb();
    const user = requireUser(db);
    if (payload.full_name.trim().length < 2) {
      throw new ApiException({
        code: 'VALIDATION_ERROR',
        message: 'نام و نام خانوادگی معتبر نیست.',
        fieldErrors: { full_name: 'حداقل ۲ حرف وارد کنید.' },
      });
    }
    if (!/^09\d{9}$/.test(payload.phone.trim())) {
      throw new ApiException({
        code: 'VALIDATION_ERROR',
        message: 'شماره همراه باید با ۰۹ شروع شود و ۱۱ رقم باشد.',
        fieldErrors: { phone: 'فرمت شماره همراه صحیح نیست.' },
      });
    }
    user.full_name = payload.full_name.trim();
    user.phone = payload.phone.trim();
    user.updated_at = nowIso();
    saveMockDb(db);
    return user;
  },

  async listAddresses(): Promise<Address[]> {
    await simulatedLatency(100);
    const db = loadMockDb();
    const user = requireUser(db);
    return db.addresses
      .filter((a) => a.user_id === user.id)
      .sort((a, b) => Number(b.is_default) - Number(a.is_default) || b.id - a.id);
  },

  async saveAddress(
    payload: Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
    editId?: number,
  ): Promise<Address> {
    await simulatedLatency(150);
    const db = loadMockDb();
    const user = requireUser(db);
    const fieldErrors: Record<string, string> = {};
    if (!payload.recipient_name.trim()) fieldErrors.recipient_name = 'نام گیرنده الزامی است.';
    if (!/^09\d{9}$/.test(payload.phone.trim())) fieldErrors.phone = 'شماره همراه ۱۱ رقمی معتبر وارد کنید.';
    if (!payload.province.trim()) fieldErrors.province = 'استان الزامی است.';
    if (!payload.city.trim()) fieldErrors.city = 'شهر الزامی است.';
    if (payload.street_address.trim().length < 10) fieldErrors.street_address = 'نشانی کامل را وارد کنید.';
    if (!/^\d{10}$/.test(payload.postal_code.trim())) fieldErrors.postal_code = 'کد پستی باید ۱۰ رقم باشد.';
    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiException({
        code: 'VALIDATION_ERROR',
        message: 'اطلاعات نشانی ناقص یا نامعتبر است.',
        fieldErrors,
      });
    }
    const ts = nowIso();
    if (payload.is_default) {
      for (const a of db.addresses.filter((x) => x.user_id === user.id)) {
        a.is_default = false;
        a.updated_at = ts;
      }
    }
    if (editId !== undefined) {
      const existing = db.addresses.find((a) => a.id === editId && a.user_id === user.id);
      if (!existing) throw new ApiException({ code: 'NOT_FOUND', message: 'نشانی موردنظر یافت نشد.' });
      Object.assign(existing, payload, { updated_at: ts });
      saveMockDb(db);
      return existing;
    }
    const hasAny = db.addresses.some((a) => a.user_id === user.id);
    const created: Address = {
      id: nextId(db, 'addresses'),
      user_id: user.id,
      ...payload,
      is_default: hasAny ? payload.is_default : true,
      created_at: ts,
      updated_at: ts,
    };
    db.addresses.push(created);
    saveMockDb(db);
    return created;
  },

  async deleteAddress(addressId: number): Promise<null> {
    await simulatedLatency(120);
    const db = loadMockDb();
    const user = requireUser(db);
    const idx = db.addresses.findIndex((a) => a.id === addressId && a.user_id === user.id);
    if (idx === -1) throw new ApiException({ code: 'NOT_FOUND', message: 'نشانی یافت نشد.' });
    const wasDefault = db.addresses[idx].is_default;
    db.addresses.splice(idx, 1);
    if (wasDefault) {
      const firstRemaining = db.addresses.find((a) => a.user_id === user.id);
      if (firstRemaining) {
        firstRemaining.is_default = true;
        firstRemaining.updated_at = nowIso();
      }
    }
    saveMockDb(db);
    return null;
  },

  resetDemoData(): void {
    resetMockDb();
  },
};

export const mockCatalog = {
  async listCategories(includeInactive = false): Promise<Array<Category & { product_count: number }>> {
    await simulatedLatency(100);
    const db = loadMockDb();
    return db.categories
      .filter((c) => includeInactive || c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        ...c,
        product_count: db.products.filter((p) => p.category_id === c.id && p.is_active).length,
      }));
  },

  async saveCategory(
    payload: { name: string; slug: string; description: string; sort_order: number; is_active: boolean },
    editId?: number,
  ): Promise<Category> {
    await simulatedLatency(150);
    const db = loadMockDb();
    requireManager(db);
    const cleanSlug = sanitizeSlug(payload.slug || payload.name);
    if (!payload.name.trim()) throw new ApiException({ code: 'VALIDATION_ERROR', message: 'نام دسته‌بندی الزامی است.' });
    if (!cleanSlug) throw new ApiException({ code: 'VALIDATION_ERROR', message: 'اسلاگ انگلیسی معتبر وارد کنید.' });
    if (db.categories.find((c) => c.slug === cleanSlug && c.id !== editId)) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'این اسلاگ قبلاً ثبت شده است.' });
    }
    const ts = nowIso();
    if (editId !== undefined) {
      const cat = db.categories.find((c) => c.id === editId);
      if (!cat) throw new ApiException({ code: 'NOT_FOUND', message: 'دسته‌بندی یافت نشد.' });
      Object.assign(cat, { ...payload, slug: cleanSlug, updated_at: ts });
      saveMockDb(db);
      return cat;
    }
    const created: Category = {
      id: nextId(db, 'categories'),
      name: payload.name.trim(),
      slug: cleanSlug,
      description: payload.description.trim(),
      sort_order: payload.sort_order || db.categories.length + 1,
      is_active: payload.is_active,
      has_history: false,
      created_at: ts,
      updated_at: ts,
    };
    db.categories.push(created);
    saveMockDb(db);
    return created;
  },

  async toggleCategoryActive(categoryId: number): Promise<Category> {
    await simulatedLatency(120);
    const db = loadMockDb();
    requireManager(db);
    const cat = db.categories.find((c) => c.id === categoryId);
    if (!cat) throw new ApiException({ code: 'NOT_FOUND', message: 'دسته‌بندی یافت نشد.' });
    cat.is_active = !cat.is_active;
    cat.updated_at = nowIso();
    saveMockDb(db);
    return cat;
  },

  async listProducts(params: ProductQueryParams = {}): Promise<PaginatedResponse<ProductView>> {
    await simulatedLatency(120);
    const db = loadMockDb();
    const q = (params.q ?? '').trim().toLowerCase();
    const page = Math.max(1, params.page ?? 1);
    const page_size = Math.max(1, Math.min(50, params.page_size ?? 9));

    let items = db.products.map((p) => hydrateProduct(db, p));
    if (!params.include_inactive) items = items.filter((p) => p.is_active);
    if (params.category_slug) items = items.filter((p) => p.category_slug === params.category_slug);
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q),
      );
    }
    if (params.in_stock_only) items = items.filter((p) => p.available_qty > 0);
    if (params.min_price_rial !== undefined) items = items.filter((p) => p.price_rial >= params.min_price_rial!);
    if (params.max_price_rial !== undefined) items = items.filter((p) => p.price_rial <= params.max_price_rial!);

    switch (params.sort) {
      case 'price_asc':
        items.sort((a, b) => a.price_rial - b.price_rial);
        break;
      case 'price_desc':
        items.sort((a, b) => b.price_rial - a.price_rial);
        break;
      case 'name':
        items.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
        break;
      default:
        items.sort((a, b) => b.id - a.id);
    }

    const total = items.length;
    const total_pages = Math.max(1, Math.ceil(total / page_size));
    return {
      items: items.slice((page - 1) * page_size, page * page_size),
      total,
      page,
      page_size,
      total_pages,
    };
  },

  async getProductBySlug(slug: string): Promise<{ product: ProductView; related: ProductView[] }> {
    await simulatedLatency(120);
    const db = loadMockDb();
    const raw = db.products.find((p) => p.slug === slug);
    if (!raw) throw new ApiException({ code: 'NOT_FOUND', message: 'محصول موردنظر یافت نشد.' });
    return {
      product: hydrateProduct(db, raw),
      related: db.products
        .filter((p) => p.is_active && p.id !== raw.id && p.category_id === raw.category_id)
        .slice(0, 3)
        .map((p) => hydrateProduct(db, p)),
    };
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
  ): Promise<ProductView> {
    await simulatedLatency(160);
    const db = loadMockDb();
    const manager = requireManager(db);
    const cleanSlug = sanitizeSlug(payload.slug || payload.sku);
    if (!payload.name.trim() || !cleanSlug || !payload.sku.trim()) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'نام، کد کالا (SKU) و اسلاگ محصول الزامی هستند.' });
    }
    if (!Number.isInteger(payload.price_rial) || payload.price_rial <= 0) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'قیمت باید عدد صحیح مثبت به ریال باشد.' });
    }
    if (!Number.isInteger(payload.stock_qty) || payload.stock_qty < 0) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'موجودی نمی‌تواند منفی باشد.' });
    }
    if (db.products.some((p) => p.slug === cleanSlug && p.id !== editId)) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'اسلاگ واردشده تکراری است.' });
    }
    const ts = nowIso();
    if (editId !== undefined) {
      const product = db.products.find((p) => p.id === editId);
      if (!product) throw new ApiException({ code: 'NOT_FOUND', message: 'محصول یافت نشد.' });
      const stockDiff = payload.stock_qty - product.stock_qty;
      Object.assign(product, {
        name: payload.name.trim(),
        slug: cleanSlug,
        sku: payload.sku.trim().toUpperCase(),
        category_id: payload.category_id,
        summary: payload.summary.trim(),
        description: payload.description.trim(),
        price_rial: payload.price_rial,
        stock_qty: payload.stock_qty,
        is_active: payload.is_active,
        illustration_key: payload.illustration_key,
        meta_title: `${payload.name.trim()} | دفترک`,
        meta_description: payload.summary.trim(),
        updated_at: ts,
      });
      if (stockDiff !== 0) {
        appendMovement(
          db,
          product,
          null,
          'MANUAL_ADJUST',
          stockDiff,
          'به‌روزرسانی موجودی از فرم ویرایش کالا',
          manager.full_name,
        );
      }
      saveMockDb(db);
      return hydrateProduct(db, product);
    }

    const created: Product = {
      id: nextId(db, 'products'),
      category_id: payload.category_id,
      sku: payload.sku.trim().toUpperCase(),
      name: payload.name.trim(),
      slug: cleanSlug,
      summary: payload.summary.trim(),
      description: payload.description.trim() || payload.summary.trim(),
      price_rial: payload.price_rial,
      stock_qty: payload.stock_qty,
      reserved_qty: 0,
      image_url: null,
      illustration_key: payload.illustration_key,
      specs: [{ label: 'کد کالا', value: payload.sku.trim().toUpperCase() }],
      is_active: payload.is_active,
      has_history: false,
      meta_title: `${payload.name.trim()} | دفترک`,
      meta_description: payload.summary.trim(),
      created_at: ts,
      updated_at: ts,
    };
    db.products.push(created);
    if (created.stock_qty > 0) {
      appendMovement(db, created, null, 'INITIAL', created.stock_qty, 'ثبت موجودی اولیه کالای جدید', manager.full_name);
    }
    saveMockDb(db);
    return hydrateProduct(db, created);
  },

  async toggleProductActive(productId: number): Promise<ProductView> {
    await simulatedLatency(120);
    const db = loadMockDb();
    requireManager(db);
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new ApiException({ code: 'NOT_FOUND', message: 'محصول یافت نشد.' });
    product.is_active = !product.is_active;
    product.updated_at = nowIso();
    saveMockDb(db);
    return hydrateProduct(db, product);
  },
};

export const mockInventory = {
  async getSnapshot(): Promise<{
    products: ProductView[];
    reservations: Array<StockReservation & { product_name: string; order_number: string }>;
    movements: Array<StockMovement & { product_name: string; sku: string; order_number: string | null }>;
  }> {
    await simulatedLatency(120);
    const db = loadMockDb();
    requireManager(db);
    return {
      products: db.products.map((p) => hydrateProduct(db, p)).sort((a, b) => a.available_qty - b.available_qty),
      reservations: db.stock_reservations
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((r) => ({
          ...r,
          product_name: db.products.find((p) => p.id === r.product_id)?.name ?? '-',
          order_number: db.orders.find((o) => o.id === r.order_id)?.order_number ?? `#${r.order_id}`,
        })),
      movements: db.stock_movements
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((m) => {
          const prod = db.products.find((p) => p.id === m.product_id);
          const ord = m.order_id ? db.orders.find((o) => o.id === m.order_id) : undefined;
          return {
            ...m,
            product_name: prod?.name ?? '-',
            sku: prod?.sku ?? '-',
            order_number: ord?.order_number ?? null,
          };
        }),
    };
  },

  async adjustStock(productId: number, delta: number, reason: string): Promise<ProductView> {
    await simulatedLatency(150);
    const db = loadMockDb();
    const manager = requireManager(db);
    if (!Number.isInteger(delta) || delta === 0) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'تعداد تغییر موجودی باید عدد صحیح غیرصفر باشد.' });
    }
    if (reason.trim().length < 3) {
      throw new ApiException({ code: 'VALIDATION_ERROR', message: 'ذکر دلیل تعدیل انبار الزامی است.' });
    }
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new ApiException({ code: 'NOT_FOUND', message: 'محصول یافت نشد.' });
    if (product.stock_qty + delta < product.reserved_qty) {
      throw new ApiException({
        code: 'INSUFFICIENT_STOCK',
        message: `موجودی کل نمی‌تواند کمتر از تعداد رزروشده (${product.reserved_qty} عدد) شود.`,
      });
    }
    product.stock_qty += delta;
    product.updated_at = nowIso();
    appendMovement(db, product, null, 'MANUAL_ADJUST', delta, reason.trim(), manager.full_name);
    saveMockDb(db);
    return hydrateProduct(db, product);
  },
};

export const mockCart = {
  async getCart(): Promise<CartSummary | null> {
    await simulatedLatency(80);
    const db = loadMockDb();
    const user = getCurrentUser(db);
    if (!user) return null;
    return buildCartSummary(db, user.id);
  },

  async addItem(productId: number, quantity = 1): Promise<CartSummary> {
    await simulatedLatency(120);
    const db = loadMockDb();
    const user = requireUser(db);
    const product = db.products.find((p) => p.id === productId);
    if (!product || !product.is_active) {
      throw new ApiException({ code: 'PRODUCT_INACTIVE', message: 'این کالا در حال حاضر فعال نیست.' });
    }
    const available = Math.max(0, product.stock_qty - product.reserved_qty);
    if (available <= 0) {
      throw new ApiException({ code: 'INSUFFICIENT_STOCK', message: 'موجودی قابل خرید این کالا به پایان رسیده است.' });
    }
    const cart = getOrCreateCart(db, user.id);
    const existing = db.cart_items.find((i) => i.cart_id === cart.id && i.product_id === productId);
    const targetQty = (existing?.quantity ?? 0) + quantity;
    if (targetQty > available) {
      throw new ApiException({
        code: 'INSUFFICIENT_STOCK',
        message: `در حال حاضر حداکثر ${available} عدد از این کالا موجود است.`,
      });
    }
    const ts = nowIso();
    if (existing) {
      existing.quantity = targetQty;
      existing.updated_at = ts;
    } else {
      db.cart_items.push({
        id: nextId(db, 'cart_items'),
        cart_id: cart.id,
        product_id: productId,
        quantity,
        created_at: ts,
        updated_at: ts,
      });
    }
    cart.updated_at = ts;
    saveMockDb(db);
    return buildCartSummary(db, user.id);
  },

  async updateItemQuantity(cartItemId: number, quantity: number): Promise<CartSummary> {
    await simulatedLatency(120);
    const db = loadMockDb();
    const user = requireUser(db);
    const cart = getOrCreateCart(db, user.id);
    const item = db.cart_items.find((i) => i.id === cartItemId && i.cart_id === cart.id);
    if (!item) throw new ApiException({ code: 'NOT_FOUND', message: 'آیتم در سبد خرید یافت نشد.' });
    if (quantity <= 0) {
      db.cart_items = db.cart_items.filter((i) => i.id !== cartItemId);
    } else {
      const product = db.products.find((p) => p.id === item.product_id);
      if (!product || !product.is_active) {
        throw new ApiException({ code: 'PRODUCT_INACTIVE', message: 'این کالا غیرفعال است.' });
      }
      const available = Math.max(0, product.stock_qty - product.reserved_qty);
      if (quantity > available) {
        throw new ApiException({
          code: 'INSUFFICIENT_STOCK',
          message: `موجودی قابل خرید تنها ${available} عدد است.`,
        });
      }
      item.quantity = quantity;
      item.updated_at = nowIso();
    }
    cart.updated_at = nowIso();
    saveMockDb(db);
    return buildCartSummary(db, user.id);
  },

  async removeItem(cartItemId: number): Promise<CartSummary> {
    await simulatedLatency(100);
    const db = loadMockDb();
    const user = requireUser(db);
    const cart = getOrCreateCart(db, user.id);
    db.cart_items = db.cart_items.filter((i) => !(i.id === cartItemId && i.cart_id === cart.id));
    cart.updated_at = nowIso();
    saveMockDb(db);
    return buildCartSummary(db, user.id);
  },
};

export const mockOrders = {
  async createOrderFromCart(addressId: number, customerNote = ''): Promise<OrderDetailView> {
    await simulatedLatency(200);
    const db = loadMockDb();
    const user = requireUser(db);
    const address = db.addresses.find((a) => a.id === addressId && a.user_id === user.id);
    if (!address) throw new ApiException({ code: 'VALIDATION_ERROR', message: 'لطفاً یک نشانی تحویل معتبر انتخاب کنید.' });

    const cart = getOrCreateCart(db, user.id);
    const cartItems = db.cart_items
      .filter((i) => i.cart_id === cart.id)
      .sort((a, b) => a.product_id - b.product_id);
    if (cartItems.length === 0) throw new ApiException({ code: 'EMPTY_CART', message: 'سبد خرید شما خالی است.' });

    let subtotal_rial = 0;
    for (const item of cartItems) {
      const product = db.products.find((p) => p.id === item.product_id);
      if (!product || !product.is_active) {
        throw new ApiException({
          code: 'PRODUCT_INACTIVE',
          message: `کالای «${product?.name ?? item.product_id}» دیگر فعال نیست.`,
        });
      }
      const available = Math.max(0, product.stock_qty - product.reserved_qty);
      if (item.quantity > available) {
        throw new ApiException({
          code: 'INSUFFICIENT_STOCK',
          message: `موجودی «${product.name}» کافی نیست (قابل خرید: ${available} عدد).`,
        });
      }
      subtotal_rial += product.price_rial * item.quantity;
    }

    const shipping_rial = subtotal_rial >= FREE_SHIPPING_THRESHOLD_RIAL ? 0 : FLAT_SHIPPING_RIAL;
    const total_rial = subtotal_rial + shipping_rial;
    const ts = nowIso();
    const deadline = new Date(Date.now() + PAYMENT_DEADLINE_MINUTES * 60_000).toISOString();
    const orderId = nextId(db, 'orders');

    const order: Order = {
      id: orderId,
      order_number: `DFK-1405-${orderId}`,
      user_id: user.id,
      address_snapshot: {
        recipient_name: address.recipient_name,
        phone: address.phone,
        province: address.province,
        city: address.city,
        street_address: address.street_address,
        postal_code: address.postal_code,
      },
      status: 'PENDING_PAYMENT',
      subtotal_rial,
      shipping_rial,
      total_rial,
      payment_deadline_at: deadline,
      customer_note: customerNote.trim(),
      created_at: ts,
      updated_at: ts,
    };
    db.orders.push(order);

    for (const item of cartItems) {
      const product = db.products.find((p) => p.id === item.product_id)!;
      const orderItemId = nextId(db, 'order_items');
      const orderItem: OrderItem = {
        id: orderItemId,
        order_id: order.id,
        product_id: product.id,
        product_name_snapshot: product.name,
        product_sku_snapshot: product.sku,
        unit_price_rial: product.price_rial,
        quantity: item.quantity,
        line_total_rial: product.price_rial * item.quantity,
      };
      db.order_items.push(orderItem);

      product.reserved_qty += item.quantity;
      product.has_history = true;
      product.updated_at = ts;
      const cat = db.categories.find((c) => c.id === product.category_id);
      if (cat) cat.has_history = true;

      db.stock_reservations.push({
        id: nextId(db, 'stock_reservations'),
        order_id: order.id,
        order_item_id: orderItemId,
        product_id: product.id,
        quantity: item.quantity,
        status: 'ACTIVE',
        expires_at: deadline,
        created_at: ts,
        updated_at: ts,
      });

      appendMovement(
        db,
        product,
        order.id,
        'RESERVE',
        -item.quantity,
        `رزرو موقت هنگام ثبت سفارش ${order.order_number}`,
        user.full_name,
      );
    }

    db.cart_items = db.cart_items.filter((i) => i.cart_id !== cart.id);
    cart.updated_at = ts;
    appendHistory(
      db,
      order,
      null,
      'PENDING_PAYMENT',
      user.role,
      user.full_name,
      `ثبت سفارش و رزرو موجودی با مهلت پرداخت ${PAYMENT_DEADLINE_MINUTES} دقیقه‌ای.`,
    );
    saveMockDb(db);
    return hydrateOrderDetail(db, order);
  },

  async listMyOrders(statusFilter?: OrderStatus): Promise<OrderDetailView[]> {
    await simulatedLatency(100);
    const db = loadMockDb();
    const user = requireUser(db);
    return db.orders
      .filter((o) => o.user_id === user.id && (!statusFilter || o.status === statusFilter))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((o) => hydrateOrderDetail(db, o));
  },

  async listAllOrders(statusFilter?: OrderStatus): Promise<OrderDetailView[]> {
    await simulatedLatency(120);
    const db = loadMockDb();
    requireManager(db);
    return db.orders
      .filter((o) => !statusFilter || o.status === statusFilter)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((o) => hydrateOrderDetail(db, o));
  },

  async getOrderByNumber(orderNumber: string): Promise<OrderDetailView> {
    await simulatedLatency(100);
    const db = loadMockDb();
    const user = requireUser(db);
    const order = db.orders.find((o) => o.order_number === orderNumber);
    if (!order) throw new ApiException({ code: 'NOT_FOUND', message: 'سفارش موردنظر یافت نشد.' });
    if (user.role !== 'MANAGER' && order.user_id !== user.id) {
      throw new ApiException({ code: 'FORBIDDEN', message: 'شما مجاز به مشاهده این سفارش نیستید.' });
    }
    return hydrateOrderDetail(db, order);
  },

  async cancelOrder(orderNumber: string, reason = ''): Promise<OrderDetailView> {
    await simulatedLatency(160);
    const db = loadMockDb();
    const user = requireUser(db);
    const order = db.orders.find((o) => o.order_number === orderNumber);
    if (!order) throw new ApiException({ code: 'NOT_FOUND', message: 'سفارش یافت نشد.' });
    if (user.role !== 'MANAGER' && order.user_id !== user.id) {
      throw new ApiException({ code: 'FORBIDDEN', message: 'دسترسی به این سفارش مجاز نیست.' });
    }
    if (order.status === 'PENDING_PAYMENT') {
      const ts = nowIso();
      order.status = 'CANCELLED';
      order.updated_at = ts;
      for (const res of db.stock_reservations.filter((r) => r.order_id === order.id && r.status === 'ACTIVE')) {
        res.status = 'RELEASED';
        res.updated_at = ts;
        const product = db.products.find((p) => p.id === res.product_id);
        if (product) {
          product.reserved_qty = Math.max(0, product.reserved_qty - res.quantity);
          product.updated_at = ts;
          appendMovement(
            db,
            product,
            order.id,
            'RELEASE',
            res.quantity,
            `آزادسازی رزرو بابت لغو سفارش ${order.order_number}`,
            user.full_name,
          );
        }
      }
      for (const p of db.payments.filter((x) => x.order_id === order.id && x.status === 'PENDING')) {
        p.status = 'CANCELLED';
        p.updated_at = ts;
      }
      appendHistory(
        db,
        order,
        'PENDING_PAYMENT',
        'CANCELLED',
        user.role,
        user.full_name,
        reason.trim() || 'لغو سفارش در انتظار پرداخت و آزادسازی رزرو موجودی.',
      );
      saveMockDb(db);
      return hydrateOrderDetail(db, order);
    }

    if (order.status === 'PAID' || (order.status === 'PROCESSING' && user.role === 'MANAGER')) {
      const prev = order.status;
      const ts = nowIso();
      order.status = 'CANCELLED';
      order.updated_at = ts;
      for (const item of db.order_items.filter((i) => i.order_id === order.id)) {
        const product = db.products.find((p) => p.id === item.product_id);
        if (product) {
          product.stock_qty += item.quantity;
          product.updated_at = ts;
          appendMovement(
            db,
            product,
            order.id,
            'CANCEL_RETURN',
            item.quantity,
            `برگشت موجودی بابت لغو سفارش ${order.order_number}`,
            user.full_name,
          );
        }
      }
      const succeededPayment = db.payments.find((p) => p.order_id === order.id && p.status === 'SUCCEEDED');
      if (succeededPayment) {
        succeededPayment.refund_status = 'PENDING';
        succeededPayment.refund_note =
          reason.trim() || `لغو از وضعیت ${prev}؛ در انتظار بازپرداخت توسط مدیر فروشگاه.`;
        succeededPayment.updated_at = ts;
      }
      appendHistory(
        db,
        order,
        prev,
        'CANCELLED',
        user.role,
        user.full_name,
        reason.trim() || 'لغو سفارش؛ موجودی با CANCEL_RETURN برگشت داده شد و بازپرداخت PENDING ثبت گردید.',
      );
      saveMockDb(db);
      return hydrateOrderDetail(db, order);
    }

    throw new ApiException({
      code: 'INVALID_TRANSITION',
      message:
        order.status === 'PROCESSING'
          ? 'لغو سفارش در حال آماده‌سازی تنها توسط مدیر فروشگاه مجاز است.'
          : 'امکان لغو سفارش در وضعیت فعلی وجود ندارد.',
    });
  },

  async transitionOrderStatus(orderNumber: string, toStatus: OrderStatus, note = ''): Promise<OrderDetailView> {
    await simulatedLatency(140);
    const db = loadMockDb();
    const manager = requireManager(db);
    const order = db.orders.find((o) => o.order_number === orderNumber);
    if (!order) throw new ApiException({ code: 'NOT_FOUND', message: 'سفارش یافت نشد.' });
    if (toStatus === 'CANCELLED') return mockOrders.cancelOrder(orderNumber, note);

    const allowed = ALLOWED_MANAGER_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(toStatus)) {
      throw new ApiException({
        code: 'INVALID_TRANSITION',
        message: `تغییر وضعیت از ${order.status} به ${toStatus} مجاز نیست.`,
      });
    }
    const prev = order.status;
    order.status = toStatus;
    order.updated_at = nowIso();
    appendHistory(
      db,
      order,
      prev,
      toStatus,
      'MANAGER',
      manager.full_name,
      note.trim() || `تغییر وضعیت سفارش توسط مدیر فروشگاه به ${toStatus}.`,
    );
    saveMockDb(db);
    return hydrateOrderDetail(db, order);
  },

  async runScheduler(forceExpireAllPending = false): Promise<SchedulerRunSummary> {
    await simulatedLatency(180);
    const db = loadMockDb();
    requireManager(db);
    const now = Date.now();
    let expired_orders_count = 0;
    let released_reservations_count = 0;
    let reconciled_payments_count = 0;

    for (const order of db.orders.filter((o) => o.status === 'PENDING_PAYMENT')) {
      const deadline = new Date(order.payment_deadline_at).getTime();
      if (forceExpireAllPending || deadline <= now) {
        expired_orders_count += 1;
        released_reservations_count += expireOrderInternal(
          db,
          order,
          forceExpireAllPending
            ? 'اجرای دستی زمان‌بند (OP-15) جهت آزمایش انقضای سفارش پرداخت‌نشده.'
            : 'اتمام مهلت ۱۵ دقیقه‌ای پرداخت و آزادسازی رزرو توسط زمان‌بند.',
        );
      }
    }
    for (const p of db.payments.filter((x) => x.status === 'PENDING')) {
      const order = db.orders.find((o) => o.id === p.order_id);
      if (order && (order.status === 'EXPIRED' || order.status === 'CANCELLED')) {
        p.status = 'CANCELLED';
        p.updated_at = nowIso();
        reconciled_payments_count += 1;
      }
    }
    saveMockDb(db);
    return {
      expired_orders_count,
      released_reservations_count,
      reconciled_payments_count,
      ran_at: nowIso(),
    };
  },

  async listGlobalHistory(): Promise<OrderStatusHistory[]> {
    await simulatedLatency(100);
    const db = loadMockDb();
    requireManager(db);
    return db.order_status_history.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
};

export const mockPayments = {
  /**
   * Only creates/reuses a PENDING payment attempt for previewing the UI.
   * Never marks any payment as SUCCEEDED.
   */
  async initiatePayment(orderNumber: string): Promise<{ payment: Payment; order: OrderDetailView; reused: boolean }> {
    await simulatedLatency(150);
    const db = loadMockDb();
    const user = requireUser(db);
    const order = db.orders.find((o) => o.order_number === orderNumber);
    if (!order) throw new ApiException({ code: 'NOT_FOUND', message: 'سفارش یافت نشد.' });
    if (user.role !== 'MANAGER' && order.user_id !== user.id) {
      throw new ApiException({ code: 'FORBIDDEN', message: 'دسترسی به پرداخت این سفارش مجاز نیست.' });
    }
    if (order.status !== 'PENDING_PAYMENT') {
      throw new ApiException({
        code: 'INVALID_TRANSITION',
        message: 'ایجاد تلاش پرداخت تنها برای سفارش‌های در انتظار پرداخت مجاز است.',
      });
    }
    const existing = db.payments.find((p) => p.order_id === order.id && p.status === 'PENDING');
    if (existing) return { payment: existing, order: hydrateOrderDetail(db, order), reused: true };

    const ts = nowIso();
    const id = nextId(db, 'payments');
    const payment: Payment = {
      id,
      order_id: order.id,
      authority: `SBX-DFK-${order.id}-${String(id).padStart(3, '0')}${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      gateway_ref_id: null,
      amount_rial: order.total_rial,
      status: 'PENDING',
      refund_status: 'NONE',
      refund_note: null,
      verified_at: null,
      created_at: ts,
      updated_at: ts,
    };
    db.payments.push(payment);
    saveMockDb(db);
    return { payment, order: hydrateOrderDetail(db, order), reused: false };
  },

  async getPaymentByAuthority(authority: string): Promise<{ payment: Payment; order: OrderDetailView }> {
    await simulatedLatency(100);
    const db = loadMockDb();
    const user = requireUser(db);
    const payment = db.payments.find((p) => p.authority === authority);
    if (!payment) throw new ApiException({ code: 'NOT_FOUND', message: 'شناسه پرداخت یافت نشد.' });
    const order = db.orders.find((o) => o.id === payment.order_id);
    if (!order) throw new ApiException({ code: 'NOT_FOUND', message: 'سفارش مرتبط یافت نشد.' });
    if (user.role !== 'MANAGER' && order.user_id !== user.id) {
      throw new ApiException({ code: 'FORBIDDEN', message: 'مجوز مشاهده این تراکنش را ندارید.' });
    }
    return { payment, order: hydrateOrderDetail(db, order) };
  },

  async listAllPayments(): Promise<
    Array<Payment & { order_number: string; order_status: OrderStatus; customer_name: string }>
  > {
    await simulatedLatency(100);
    const db = loadMockDb();
    requireManager(db);
    return db.payments
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((p) => {
        const order = db.orders.find((o) => o.id === p.order_id);
        const customer = order ? db.users.find((u) => u.id === order.user_id) : undefined;
        return {
          ...p,
          order_number: order?.order_number ?? `#${p.order_id}`,
          order_status: order?.status ?? 'PENDING_PAYMENT',
          customer_name: customer?.full_name ?? '-',
        };
      });
  },

  async completeRefund(paymentId: number, note = ''): Promise<Payment> {
    await simulatedLatency(150);
    const db = loadMockDb();
    const manager = requireManager(db);
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) throw new ApiException({ code: 'NOT_FOUND', message: 'تراکنش یافت نشد.' });
    if (payment.refund_status !== 'PENDING') {
      throw new ApiException({
        code: 'INVALID_TRANSITION',
        message: 'تنها تراکنش‌های دارای بازپرداخت PENDING قابل تکمیل هستند.',
      });
    }
    payment.refund_status = 'COMPLETED';
    payment.refund_note = note.trim() || `بازپرداخت توسط ${manager.full_name} تأیید و ثبت شد.`;
    payment.updated_at = nowIso();
    saveMockDb(db);
    return payment;
  },
};

export const mockReports = {
  async getSalesReport(dateFrom?: string, dateTo?: string): Promise<SalesReport> {
    await simulatedLatency(140);
    const db = loadMockDb();
    requireManager(db);

    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : 0;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : Date.now() + 86_400_000;

    const ordersInRange = db.orders.filter((o) => {
      const t = new Date(o.created_at).getTime();
      return t >= fromTime && t <= toTime;
    });
    const paidOrders = ordersInRange.filter((o) =>
      ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(o.status),
    );
    const gross_sales_rial = paidOrders.reduce((acc, o) => acc + o.total_rial, 0);
    const average_order_rial = paidOrders.length > 0 ? Math.round(gross_sales_rial / paidOrders.length) : 0;
    const pendingRefundPayments = db.payments.filter((p) => p.refund_status === 'PENDING');
    const refunds_pending_rial = pendingRefundPayments.reduce((acc, p) => acc + p.amount_rial, 0);

    const dailyMap = new Map<string, { revenue_rial: number; orders_count: number }>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dailyMap.set(d.toISOString().slice(0, 10), { revenue_rial: 0, orders_count: 0 });
    }
    for (const o of paidOrders) {
      const entry = dailyMap.get(o.created_at.slice(0, 10));
      if (entry) {
        entry.revenue_rial += o.total_rial;
        entry.orders_count += 1;
      }
    }
    const faShort = new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' });
    const daily_series = Array.from(dailyMap.entries()).map(([iso_date, vals]) => ({
      iso_date,
      date_label: faShort.format(new Date(`${iso_date}T12:00:00`)),
      ...vals,
    }));

    const catAgg = new Map<string, { units_sold: number; revenue_rial: number }>();
    const prodAgg = new Map<number, { product_name: string; sku: string; units_sold: number; revenue_rial: number }>();

    for (const o of paidOrders) {
      for (const item of db.order_items.filter((i) => i.order_id === o.id)) {
        const prod = db.products.find((p) => p.id === item.product_id);
        const catName = db.categories.find((c) => c.id === prod?.category_id)?.name ?? 'سایر';
        const cEntry = catAgg.get(catName) ?? { units_sold: 0, revenue_rial: 0 };
        cEntry.units_sold += item.quantity;
        cEntry.revenue_rial += item.line_total_rial;
        catAgg.set(catName, cEntry);

        const pEntry = prodAgg.get(item.product_id) ?? {
          product_name: item.product_name_snapshot,
          sku: item.product_sku_snapshot,
          units_sold: 0,
          revenue_rial: 0,
        };
        pEntry.units_sold += item.quantity;
        pEntry.revenue_rial += item.line_total_rial;
        prodAgg.set(item.product_id, pEntry);
      }
    }

    return {
      date_from: dateFrom ?? '',
      date_to: dateTo ?? '',
      paid_orders_count: paidOrders.length,
      gross_sales_rial,
      refunds_pending_rial,
      refunds_pending_count: pendingRefundPayments.length,
      average_order_rial,
      cancelled_orders_count: ordersInRange.filter((o) => o.status === 'CANCELLED').length,
      expired_orders_count: ordersInRange.filter((o) => o.status === 'EXPIRED').length,
      daily_series,
      by_category: Array.from(catAgg.entries())
        .map(([category_name, vals]) => ({ category_name, ...vals }))
        .sort((a, b) => b.revenue_rial - a.revenue_rial),
      top_products: Array.from(prodAgg.entries())
        .map(([product_id, vals]) => ({ product_id, ...vals }))
        .sort((a, b) => b.revenue_rial - a.revenue_rial)
        .slice(0, 6),
      low_stock_products: db.products
        .filter((p) => p.is_active)
        .map((p) => hydrateProduct(db, p))
        .filter((p) => p.available_qty <= 5)
        .sort((a, b) => a.available_qty - b.available_qty),
    };
  },
};
