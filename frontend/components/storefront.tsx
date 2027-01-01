"use client";

import { FormEvent, PointerEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api, ApiError, normalizePersianSearch, toman } from "@/api";
import type { Cart, Order, Payment, Product, SalesReport, StockItem, User } from "@/types";
import QuickViewModal from "@/components/quick-view-modal";
import { AuthArt, ProductArt } from "@/components/product-art";
import { localProducts } from "@/catalog.local";

const routeName: Record<string, string> = {
  "": "خانه",
  catalog: "همه‌ی نوشت‌افزارها",
  categories: "دسته‌بندی‌ها",
  search: "جست‌وجو",
  login: "ورود",
  register: "ثبت‌نام",
  cart: "سبد خرید",
  checkout: "ثبت سفارش",
  account: "حساب کاربری",
  admin: "مدیریت فروشگاه",
};

const statusLabel: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
  pending: "در انتظار",
  succeeded: "موفق",
  failed: "ناموفق",
  reconciliation_required: "نیازمند بررسی مالی",
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "خطای نامشخصی رخ داد.";
}

function matchesSearch(product: Product, normalizedQuery: string): boolean {
  return normalizePersianSearch(
    `${product.name} ${product.sku} ${product.category.name} ${product.description}`,
  ).includes(normalizedQuery);
}

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${visible ? "is-visible" : ""} ${className}`}>{children}</div>;
}

function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "error" }) {
  return <div className={`notice notice-${tone}`} role="status">{children}</div>;
}

function Price({ rial }: { rial: number }) {
  return <span className="price">{toman(rial)} <small>تومان</small></span>;
}

function ProductCard({
  product,
  onAdd,
  onQuickView,
}: {
  product: Product;
  onAdd: (id: number, source: HTMLElement | null, category: string, quantity?: number) => Promise<boolean>;
  onQuickView: (product: Product) => void;
}) {
  const visualRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(hover: none), (prefers-reduced-motion: reduce)").matches
    ) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    setTilt({ x: y * -8, y: x * 8 });
  }

  async function handleAdd() {
    if (adding) return;
    setAdding(true);
    try {
      if (await onAdd(product.id, visualRef.current, product.category.name)) {
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <Reveal className="product-card-wrap">
      <article
        className={`product-card${hovered ? " is-tilting" : ""}`}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => { setHovered(false); setTilt({ x: 0, y: 0 }); }}
        style={hovered ? { transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(-8px)` } : undefined}
      >
        <div ref={visualRef} className="product-image">
          <Link href={`/products/${product.id}`} className="product-visual-link" aria-label={`جزئیات ${product.name}`}>
            <ProductArt category={product.category.name} />
          </Link>
          <span className="image-stamp">{product.category.name}</span>
          {product.sku.startsWith("SMP-DF-") && product.description.startsWith("نمونهٔ نمایشی؛") && (
            <span className="sample-stamp">نمونه نمایشی</span>
          )}
          <button type="button" className="quickview-trigger" onClick={() => onQuickView(product)}>
            نمای سریع
          </button>
        </div>
        <div className="product-info">
          <p className="eyebrow">{product.category.name}</p>
          <Link href={`/products/${product.id}`} className="product-title">{product.name}</Link>
          <p className={`stock-copy${product.in_stock ? "" : " is-out"}`} aria-label="وضعیت موجودی">
            {product.in_stock ? "موجود" : "ناموجود"}
          </p>
          <div className="product-bottom">
            <Price rial={product.price_irr} />
            <button className={`icon-button${added ? " is-added" : ""}`} onClick={() => void handleAdd()} disabled={adding || !product.in_stock} aria-label={`افزودن ${product.name} به سبد`}>
              {!product.in_stock ? "−" : added ? "✓" : adding ? "…" : "+"}
            </button>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

interface FlyingItem {
  id: number;
  left: number;
  top: number;
  deltaX: number;
  deltaY: number;
  category: string;
  active: boolean;
}

function formatApiError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return "این عملیات به دسترسی مدیر فروشگاه نیاز دارد.";
  if (error instanceof ApiError && error.status === 401) return "برای ادامه ابتدا وارد حساب کاربری شوید.";
  return messageOf(error);
}

export default function Storefront({
  initialQuery,
  initialCategory,
  initialProducts,
}: {
  initialQuery: string;
  initialCategory: number;
  initialProducts?: Product[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const root = segments[0] || "";
  const queryRoute = root === "search";
  const productId = root === "products" ? Number(segments[1]) : 0;
  const orderId = root === "account" && segments[1] === "orders" ? Number(segments[2]) || 0 : 0;
  const paymentId = root === "payments" ? Number(segments[1]) || 0 : 0;
  const [products, setProducts] = useState<Product[]>(initialProducts || (localProducts as Product[]));
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [flyItems, setFlyItems] = useState<FlyingItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [categoryId, setCategoryId] = useState(0);
  const [catalogSort, setCatalogSort] = useState("default");
  const [catalogPage, setCatalogPage] = useState(1);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [inventory, setInventory] = useState<StockItem[]>([]);
  const [report, setReport] = useState<SalesReport | null>(null);
  const [email, setEmail] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const cartTargetRef = useRef<HTMLAnchorElement>(null);
  const productVisualRef = useRef<HTMLDivElement>(null);
  const flySequence = useRef(0);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const heroVisualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (root !== "") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    let frame = 0;
    const updateParallax = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const hero = heroTextRef.current?.closest(".hero");
        if (!hero) return;
        const bounds = hero.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(bounds.height, 1)));
        if (heroTextRef.current) heroTextRef.current.style.transform = `translate3d(0, ${progress * 14}px, 0)`;
        if (heroVisualRef.current) heroVisualRef.current.style.transform = `translate3d(0, ${progress * 32}px, 0)`;
      });
    };

    window.addEventListener("scroll", updateParallax, { passive: true });
    updateParallax();
    return () => {
      window.removeEventListener("scroll", updateParallax);
      cancelAnimationFrame(frame);
      if (heroTextRef.current) heroTextRef.current.style.transform = "";
      if (heroVisualRef.current) heroVisualRef.current.style.transform = "";
    };
  }, [root]);

  useEffect(() => {
    let active = true;
    const token = window.sessionStorage.getItem("daftarak_token");
    if (token) {
      api.auth.me()
        .then(({ user: current }) => {
          if (!active) return;
          setUser(current);
          setEmail(current.email);
          return api.cart.get().then(setCart);
        })
        .catch((reason: unknown) => { if (active) setError(formatApiError(reason)); });
    }
    return () => { active = false; };
  }, []);

  useEffect(() => setQuery(initialQuery), [initialQuery]);
  useEffect(() => setCategoryId(initialCategory), [initialCategory]);
  useEffect(() => setCatalogPage(1), [initialCategory, initialQuery, pathname]);
  useEffect(() => {
    setMobileMenuOpen(false);
    setQuickViewProduct(null);
  }, [pathname]);
  useEffect(() => {
    setError("");
    setFormError("");
    setFormMessage("");
    setToast("");
    setProduct(null);
    setOrder(null);
    setPayment(null);
    if (productId) {
      api.catalog.product(productId).then(setProduct).catch((reason: unknown) => setError(messageOf(reason)));
    }
    if (user && root === "account" && !segments[1]) {
      Promise.all([api.orders.page(), api.cart.get()])
        .then(([page, currentCart]) => { setOrders(page.results); setCart(currentCart); })
        .catch((reason: unknown) => setError(formatApiError(reason)));
    }
    if (user && root === "account" && segments[1] === "orders" && !orderId) {
      api.orders.page().then((page) => setOrders(page.results)).catch((reason: unknown) => setError(formatApiError(reason)));
    }
    if (user && orderId) api.orders.detail(orderId).then(setOrder).catch((reason: unknown) => setError(formatApiError(reason)));
    if (user && paymentId) api.payments.detail(paymentId).then(setPayment).catch((reason: unknown) => setError(formatApiError(reason)));
    if (user && root === "admin" && segments[1] === "inventory") {
      api.inventory.page().then((page) => setInventory(page.results)).catch((reason: unknown) => setError(formatApiError(reason)));
    }
    if (user && root === "admin" && segments[1] === "reports") {
      api.reports.sales().then(setReport).catch((reason: unknown) => setError(formatApiError(reason)));
    }
  // The route key controls page-specific reads; the segments reference is derived on every path update.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, user]);

  const normalizedQuery = normalizePersianSearch(query);
  const suggestions = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    return products.filter((item) => matchesSearch(item, normalizedQuery)).slice(0, 5);
  }, [normalizedQuery, products]);
  const allCategories = useMemo(() => {
    const map = new Map<number, string>();
    products.forEach((item) => map.set(item.category.id, item.category.name));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);
  const visibleProducts = useMemo(() => {
    let result = products;
    if (categoryId) result = result.filter((item) => item.category.id === categoryId);
    if ((root === "catalog" || queryRoute) && normalizedQuery.length >= 2) {
      result = result.filter((item) => matchesSearch(item, normalizedQuery));
    }
    if (catalogSort === "price_asc") result = [...result].sort((a, b) => a.price_irr - b.price_irr || a.id - b.id);
    if (catalogSort === "price_desc") result = [...result].sort((a, b) => b.price_irr - a.price_irr || a.id - b.id);
    if (catalogSort === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name, "fa"));
    return result;
  }, [categoryId, catalogSort, normalizedQuery, products, queryRoute, root]);
  const pageSize = 9;
  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const pageProducts = visibleProducts.slice((catalogPage - 1) * pageSize, catalogPage * pageSize);

  function go(path: string) {
    setMobileMenuOpen(false);
    router.push(path);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function flyToCart(source: HTMLElement | null, category: string) {
    const target = cartTargetRef.current;
    if (!source || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const id = ++flySequence.current;
    setFlyItems((items) => [...items, {
      id,
      left: from.left + from.width / 2 - 28,
      top: from.top + from.height / 2 - 28,
      deltaX: to.left + to.width / 2 - (from.left + from.width / 2),
      deltaY: to.top + to.height / 2 - (from.top + from.height / 2),
      category,
      active: false,
    }]);
    window.requestAnimationFrame(() => {
      setFlyItems((items) => items.map((item) => item.id === id ? { ...item, active: true } : item));
    });
    window.setTimeout(() => {
      setFlyItems((items) => items.filter((item) => item.id !== id));
    }, 750);
  }

  async function addToCart(id: number, source: HTMLElement | null = null, category = "", quantity = 1): Promise<boolean> {
    if (!user) {
      setToast("برای افزودن کالا ابتدا وارد حساب شوید.");
      go("/login");
      return false;
    }
    setBusy(true);
    setError("");
    try {
      setCart(await api.cart.add(id, quantity));
      setToast("به سبد خرید اضافه شد.");
      flyToCart(source, category);
      return true;
    } catch (reason) {
      setError(formatApiError(reason));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function refreshCart() {
    setCart(await api.cart.get());
  }

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (normalizePersianSearch(value).length < 2) {
      setToast("برای جست‌وجو دست‌کم دو نویسه وارد کنید.");
      return;
    }
    go(`/search?q=${encodeURIComponent(value)}`);
    setSearchFocused(false);
  }

  function pageTitle(title?: string, subtitle?: string) {
    return <header className="page-heading"><span className="heading-rule" /><div><h1>{title || routeName[root] || "دفترک"}</h1>{subtitle && <p>{subtitle}</p>}</div></header>;
  }

  function productGrid(items: Product[]) {
    if (productsLoading) return <div className="empty-panel">در حال دریافت کالاها از سرور…</div>;
    if (productsError) return <Notice tone="error">{productsError}</Notice>;
    if (!items.length) return <div className="empty-panel">کالایی برای نمایش پیدا نشد.</div>;
    return <div className="product-grid">{items.map((item) => <ProductCard key={item.id} product={item} onAdd={addToCart} onQuickView={setQuickViewProduct} />)}</div>;
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setFormError(""); setFormMessage("");
    try {
      const result = await api.auth.login(String(data.get("username") || ""), String(data.get("password") || ""));
      window.sessionStorage.setItem("daftarak_token", result.token);
      setUser(result.user);
      setEmail(result.user.email);
      setCart(await api.cart.get());
      go("/account");
    } catch (reason) {
      setFormError(formatApiError(reason));
    } finally { setBusy(false); }
  }

  async function submitRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setFormError(""); setFormMessage("");
    const username = String(data.get("username") || "");
    const password = String(data.get("password") || "");
    const emailValue = String(data.get("email") || "").trim();
    if (password !== String(data.get("confirm") || "")) {
      setFormError("تکرار گذرواژه با گذرواژه یکسان نیست.");
      setBusy(false);
      return;
    }
    try {
      const result = await api.auth.register(username, password, emailValue || undefined);
      window.sessionStorage.setItem("daftarak_token", result.token);
      setUser(result.user);
      setEmail(result.user.email);
      go("/account");
    } catch (reason) {
      setFormError(formatApiError(reason));
    } finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    try {
      await api.auth.logout();
    } catch (reason) {
      setError(formatApiError(reason));
      setBusy(false);
      return;
    }
    window.sessionStorage.removeItem("daftarak_token");
    setUser(null); setCart(null); setBusy(false); go("/");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setProfileMessage(""); setError("");
    try {
      const result = await api.auth.updateEmail(email);
      setUser(result.user); setProfileMessage("نشانی ایمیل به‌روز شد.");
    } catch (reason) {
      setError(formatApiError(reason));
    } finally { setBusy(false); }
  }

  async function createOrder() {
    setBusy(true); setError("");
    try {
      const created = await api.orders.create();
      setOrder(created);
      setCart(await api.cart.get());
      go(`/account/orders/${created.id}`);
    } catch (reason) {
      setError(formatApiError(reason));
    } finally { setBusy(false); }
  }

  async function startPayment(currentOrder: Order) {
    setBusy(true); setError("");
    try {
      const started = await api.payments.start(currentOrder.id);
      setPayment(started);
      if (started.checkout_url) window.location.assign(started.checkout_url);
      else go(`/payments/${started.id}`);
    } catch (reason) {
      setError(formatApiError(reason));
    } finally { setBusy(false); }
  }

  async function setQuantity(itemId: number, quantity: number) {
    setBusy(true); setError("");
    try { setCart(await api.cart.quantity(itemId, quantity)); }
    catch (reason) { setError(formatApiError(reason)); }
    finally { setBusy(false); }
  }

  async function removeItem(itemId: number) {
    setBusy(true); setError("");
    try { await api.cart.remove(itemId); await refreshCart(); }
    catch (reason) { setError(formatApiError(reason)); }
    finally { setBusy(false); }
  }

  async function cancelOrder(currentOrder: Order) {
    setBusy(true); setError("");
    try { setOrder(await api.orders.cancel(currentOrder.id)); }
    catch (reason) { setError(formatApiError(reason)); }
    finally { setBusy(false); }
  }

  async function saveStock(event: FormEvent<HTMLFormElement>, productIdValue: number) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get("on_hand"));
    if (!Number.isInteger(amount) || amount < 0) { setError("موجودی باید عدد صحیح نامنفی باشد."); return; }
    setBusy(true); setError("");
    try {
      const saved = await api.inventory.set(productIdValue, amount);
      setInventory((values) => values.map((value) => value.product_id === productIdValue ? saved : value));
      setToast("موجودی ثبت شد.");
    } catch (reason) { setError(formatApiError(reason)); }
    finally { setBusy(false); }
  }

  const searchBox = (compact = false) => (
    <form className={`search-box ${compact ? "search-compact" : ""}`} onSubmit={submitSearch} role="search">
      <span aria-hidden="true">⌕</span>
      <input value={query} onChange={(event) => { setQuery(event.target.value); setCatalogPage(1); }} onFocus={() => setSearchFocused(true)} onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)} placeholder="دنبال چه چیزی می‌گردید؟" aria-label="جست‌وجوی کالا" />
      <button type="submit">جست‌وجو</button>
      {searchFocused && normalizedQuery.length >= 2 && suggestions.length > 0 && (
        <div className="suggestions">
          {suggestions.map((item) => <button type="button" key={item.id} onMouseDown={(event) => event.preventDefault()} onClick={() => { go(`/products/${item.id}`); setSearchFocused(false); }}>{item.name}<small><Price rial={item.price_irr} /></small></button>)}
          <button type="button" className="all-suggestions" onMouseDown={(event) => event.preventDefault()} onClick={() => { go(`/search?q=${encodeURIComponent(query)}`); setSearchFocused(false); }}>نمایش همه‌ی نتایج</button>
        </div>
      )}
    </form>
  );

  const unsupported = (title: string, detail: string) => (
    <><section className="page-section">{pageTitle(title)}<Notice tone="warning">{detail}</Notice></section></>
  );

  let content: ReactNode;
  if (root === "") {
    content = (
      <>
        <section className="hero">
          <div ref={heroTextRef} className="hero-copy"><span className="washi">دفتر کوچک ایده‌های بزرگ</span><h1>هر روز، با یک <em>صفحه‌ی تازه</em></h1><p>نوشت‌افزارهایی برای فکرهای رنگی، برنامه‌های تازه و لحظه‌هایی که ارزش ثبت‌کردن دارند.</p>{searchBox()}<div className="hero-actions"><Link href="/catalog" className="button button-primary">دیدن محصولات</Link><Link href="/categories" className="button button-quiet">دسته‌بندی‌ها ←</Link></div></div>
          <div ref={heroVisualRef} className="hero-art">
            <div className="hero-photo-frame">
              <Image src="/images/hero-desk.jpg" alt="میز کار با دفتر و ابزار نوشتن" fill sizes="(max-width: 650px) 82vw, 450px" />
              <span className="hero-photo-wash" aria-hidden="true" />
            </div>
            <div className="hero-mini-art"><ProductArt category="" className="stationery stationery-small" /></div>
            <span className="hero-note">برای ایده‌های تازه جا باز کن</span>
            <span className="hero-bookmark" aria-hidden="true">دفترک</span>
          </div>
        </section>
        <section className="benefit-grid" aria-label="ویژگی‌های دفترک">
          <article className="benefit-card"><span className="benefit-icon">▤</span><div><strong>اطلاعات کامل کالاها</strong><p>فهرست، دسته‌بندی‌ها و جزئیات ۴۰ محصول کاملاً در فرانت‌اند موجود است.</p></div></article>
          <article className="benefit-card"><span className="benefit-icon benefit-accent">✓</span><div><strong>جست‌وجوی مستقل</strong><p>فیلتر، مرتب‌سازی و جست‌وجو بدون اتصال به پایگاه‌داده یا سرویس بک‌اند انجام می‌شود.</p></div></article>
          <article className="benefit-card"><span className="benefit-icon">↗</span><div><strong>فروشگاه کاملاً محلی</strong><p>نمایش محصولات و تصاویر بدون نیاز به اینترنت یا سرور Django کار می‌کند.</p></div></article>
        </section>
        <section className="page-section"><div className="section-title"><div><p className="eyebrow">انتخاب دفترک</p><h2>برای میز کار و خیال‌پردازی</h2></div><Link href="/catalog" className="text-link">همه‌ی کالاها ←</Link></div>{productGrid(products.slice(0, 4))}</section>
        <section className="paper-band"><div className="paper-band-copy"><span className="washi">پالت کاغذ و جوهر</span><h2>میز کار مرتب، ذهن آرام‌تر برای نوشتن و برنامه‌ریزی</h2><p>از نوشت‌افزارهای موجود در فروشگاه، ابزار مناسب میز کارت را پیدا کن.</p><Link href="/catalog" className="button button-primary">ورود به فروشگاه</Link></div><div className="paper-note"><p className="eyebrow">یادداشت روز</p><strong>«هر ایده خوب با یک صفحه تمیز و یک قلم مطمئن شروع می‌شود.»</strong><span>● <i>●</i> ◦</span></div></section>
        <section className="page-section"><div className="section-title"><div><p className="eyebrow">گشت‌وگذار</p><h2>دسته‌بندی‌های محبوب</h2></div><Link href="/categories" className="text-link">همه‌ی دسته‌ها ←</Link></div><CategoryTiles categories={allCategories} go={go} /></section>
      </>
    );
  } else if (root === "catalog" || queryRoute) {
    const title = queryRoute ? "نتایج جست‌وجو" : "همه‌ی نوشت‌افزارها";
    content = <section className="page-section">{pageTitle(title, queryRoute ? `جست‌وجو برای «${query}»` : "از میان محصولات فروشگاه انتخاب کنید.")}<div className="catalog-tools">{searchBox(true)}<select value={categoryId} onChange={(event) => { setCategoryId(Number(event.target.value)); setCatalogPage(1); }} aria-label="فیلتر دسته‌بندی"><option value={0}>همه‌ی دسته‌ها</option>{allCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><select value={catalogSort} onChange={(event) => { setCatalogSort(event.target.value); setCatalogPage(1); }} aria-label="مرتب‌سازی کالاها"><option value="default">ترتیب پیش‌فرض</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام (الفبا)</option></select></div>{normalizedQuery.length === 1 && <Notice>برای جست‌وجوی زنده، دست‌کم دو نویسه بنویسید.</Notice>}<p className="result-count">{visibleProducts.length.toLocaleString("fa-IR")} کالا</p>{productGrid(pageProducts)}{pageCount > 1 && <nav className="pagination" aria-label="صفحه‌بندی محصولات"><button className="button button-quiet" disabled={catalogPage <= 1} onClick={() => setCatalogPage((page) => page - 1)}>قبلی</button><span>{catalogPage.toLocaleString("fa-IR")} / {pageCount.toLocaleString("fa-IR")}</span><button className="button button-quiet" disabled={catalogPage >= pageCount} onClick={() => setCatalogPage((page) => page + 1)}>بعدی</button></nav>}</section>;
  } else if (root === "categories") {
    content = <section className="page-section">{pageTitle("دسته‌بندی‌های دفترک", "کالاها بر اساس ۶ دسته‌بندی نمونه.")}<CategoryTiles categories={allCategories} go={go} /></section>;
  } else if (root === "products" && productId) {
    content = (
      <section className="page-section">
        {error && <Notice tone="error">{error}</Notice>}
        {product ? (
          <>
            <div className="product-detail">
              <div ref={productVisualRef} className="detail-art">
                <ProductArt category={product.category.name} className="stationery" />
              </div>
              <div>
                <p className="eyebrow">{product.category.name} · {product.sku}</p>
                <h1>{product.name}</h1>
                <p className="detail-copy">
                  {product.description || "توضیحی برای این کالا ثبت نشده است."}
                </p>
                <p className={`stock-copy${product.in_stock ? "" : " is-out"}`}>
                  {product.in_stock ? "موجود" : "ناموجود"}
                </p>
                <Price rial={product.price_irr} />
                <p className="caption">
                  قیمت نمایش‌داده‌شده به تومان است؛ مبلغ API بر حسب ریال دریافت می‌شود.
                </p>
                <button
                  className="button button-primary"
                  disabled={busy || !product.in_stock}
                  onClick={() => void addToCart(
                    product.id,
                    productVisualRef.current,
                    product.category.name,
                  )}
                >
                  {!product.in_stock
                    ? "ناموجود"
                    : busy
                      ? "در حال ثبت…"
                      : "افزودن به سبد خرید"}
                </button>
              </div>
            </div>
            <div className="detail-foot">
              <span>دسته‌بندی: {product.category.name}</span>
              <span>شناسه کالا: {product.id}</span>
            </div>
          </>
        ) : !error ? (
          <div className="empty-panel">در حال دریافت اطلاعات کالا…</div>
        ) : null}
      </section>
    );
  } else if (root === "login") {
    content = <AuthForm mode="login" title="خوش برگشتی!" subtitle="با نام کاربری خود وارد دفترک شو." submitLabel="ورود به حساب" onSubmit={submitLogin} error={formError} message={formMessage} busy={busy} fields={[{ name: "username", label: "نام کاربری", autoComplete: "username" }, { name: "password", label: "گذرواژه", type: "password", autoComplete: "current-password" }]} footer={<>حساب نداری؟ <Link href="/register">ثبت‌نام کن</Link></>} />;
  } else if (root === "register") {
    content = <AuthForm mode="register" title="به دفترک خوش آمدی" subtitle="حساب کاربری تازه بساز." submitLabel="ساخت حساب" onSubmit={submitRegister} error={formError} message={formMessage} busy={busy} fields={[{ name: "username", label: "نام کاربری", autoComplete: "username" }, { name: "email", label: "ایمیل (اختیاری)", type: "email", autoComplete: "email", required: false }, { name: "password", label: "گذرواژه", type: "password", autoComplete: "new-password" }, { name: "confirm", label: "تکرار گذرواژه", type: "password", autoComplete: "new-password" }]} footer={<>قبلاً ثبت‌نام کرده‌ای؟ <Link href="/login">وارد شو</Link></>} />;
  } else if (root === "cart") {
    content = <section className="page-section">{pageTitle("سبد خرید", "قیمت و جمع کل از سرور دریافت می‌شود.")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای مشاهده‌ی سبد، ابتدا <Link href="/login">وارد حساب شوید</Link>.</Notice> : cart ? cart.items.length ? <><div className="cart-list">{cart.items.map((item) => <article className="cart-row" key={item.id}><Link href={`/products/${item.product_id}`} className="cart-item-art" aria-label={`جزئیات ${item.name}`}><ProductArt category="" /></Link><div><Link href={`/products/${item.product_id}`} className="product-title">{item.name}</Link><p className="caption"><Price rial={item.unit_price_irr} /> · هر عدد</p></div><div className="quantity"><button disabled={busy || item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)}>−</button><span>{item.quantity.toLocaleString("fa-IR")}</span><button disabled={busy} onClick={() => setQuantity(item.id, item.quantity + 1)}>+</button></div><Price rial={item.line_total_irr} /><button className="text-button" disabled={busy} onClick={() => removeItem(item.id)}>حذف</button></article>)}</div><div className="cart-total"><span>جمع کل</span><Price rial={cart.total_irr} /><button className="button button-primary" onClick={() => go("/checkout")}>ادامه و ثبت سفارش</button></div></> : <div className="empty-panel">سبد خرید خالی است. <Link href="/catalog">دیدن محصولات</Link></div> : <div className="empty-panel">در حال دریافت سبد خرید…</div>}</section>;
  } else if (root === "checkout") {
    content = <section className="page-section">{pageTitle("ثبت سفارش", "سرور قیمت و موجودی نهایی را هنگام ثبت بررسی می‌کند.")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای ثبت سفارش ابتدا <Link href="/login">وارد حساب شوید</Link>.</Notice> : <div className="checkout-card"><p>{cart?.items.length ? `${cart.items.length.toLocaleString("fa-IR")} ردیف کالا در سبد خرید` : "سبد خرید شما در حال بررسی است."}</p>{cart && <><div className="total-line"><span>جمع کل سبد</span><Price rial={cart.total_irr} /></div><p className="caption">ثبت سفارش از API موجود، بدون اطلاعات نشانی یا یادداشت، انجام می‌شود.</p></>}<button className="button button-primary" disabled={busy || !cart?.items.length} onClick={createOrder}>{busy ? "در حال ثبت…" : "ثبت سفارش"}</button></div>}</section>;
  } else if (root === "account" && !segments[1]) {
    content = <section className="page-section">{pageTitle("حساب کاربری", user ? `سلام ${user.username}، خوش آمدی.` : "برای دیدن حساب وارد شوید.")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Link className="button button-primary" href="/login">ورود</Link> : <div className="account-grid"><Link className="account-tile" href="/account/profile">پروفایل <small>مشاهده و ویرایش ایمیل</small></Link><Link className="account-tile" href="/account/addresses">نشانی‌ها <small>امکانات موجود API</small></Link><Link className="account-tile" href="/account/orders">سفارش‌های من <small>{orders.length.toLocaleString("fa-IR")} سفارش</small></Link></div>}</section>;
  } else if (root === "account" && segments[1] === "profile") {
    content = <section className="page-section">{pageTitle("پروفایل")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای مشاهده‌ی پروفایل <Link href="/login">وارد شوید</Link>.</Notice> : <form className="form-card" onSubmit={saveProfile}><label>نام کاربری<input value={user.username} readOnly /></label><label>ایمیل<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>{profileMessage && <Notice>{profileMessage}</Notice>}<button className="button button-primary" disabled={busy}>ذخیره‌ی ایمیل</button><p className="caption">API فعلی فقط اجازه‌ی تغییر ایمیل را می‌دهد.</p></form>}</section>;
  } else if (root === "account" && segments[1] === "addresses") {
    content = unsupported("نشانی‌های من", "در API فعلی هیچ endpoint برای خواندن، ثبت یا ویرایش نشانی وجود ندارد؛ بنابراین این صفحه امکان تغییر نشانی ارائه نمی‌کند.");
  } else if (root === "account" && segments[1] === "orders" && !orderId) {
    content = <section className="page-section">{pageTitle("سفارش‌های من")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای دیدن سفارش‌ها <Link href="/login">وارد شوید</Link>.</Notice> : <OrderList orders={orders} go={go} />}</section>;
  } else if (orderId) {
    content = <section className="page-section">{pageTitle(`سفارش شماره ${orderId}`)}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای دیدن سفارش <Link href="/login">وارد شوید</Link>.</Notice> : order ? <OrderDetail order={order} busy={busy} cancel={() => cancelOrder(order)} pay={() => startPayment(order)} /> : !error && <div className="empty-panel">در حال دریافت سفارش…</div>}</section>;
  } else if (paymentId) {
    content = <section className="page-section">{pageTitle(`وضعیت پرداخت ${paymentId}`)}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای دیدن وضعیت پرداخت <Link href="/login">وارد شوید</Link>.</Notice> : payment ? <div className="checkout-card"><StatusBadge status={payment.status} /><p>شناسه سفارش: {payment.order_id.toLocaleString("fa-IR")}</p><p>مبلغ: <Price rial={payment.amount_irr} /></p><p className="caption">وضعیت از API سرور خوانده شده است. تأیید پرداخت فقط از طریق callback اعتبارسنجی‌شده‌ی درگاه انجام می‌شود.</p>{payment.checkout_url && <a className="button button-primary" href={payment.checkout_url} target="_blank" rel="noreferrer">رفتن به درگاه پرداخت</a>}</div> : !error && <div className="empty-panel">در حال دریافت وضعیت پرداخت…</div>}</section>;
  } else if (root === "admin" && (!user || !user.is_staff)) {
    content = (
      <section className="page-section">
        {pageTitle("دسترسی مدیریتی")}
        <Notice tone="warning">
          {!user
            ? <>برای ورود به پنل مدیریت <Link href="/login">وارد حساب خود شوید</Link>.</>
            : "این بخش فقط برای حساب‌های مدیر فروشگاه قابل استفاده است."}
        </Notice>
      </section>
    );
  } else if (root === "admin" && segments[1] === "reports") {
    content = <section className="page-section">{pageTitle("گزارش فروش", "گزارش واقعی API برای حساب‌های مدیر.")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای مشاهده‌ی گزارش فروش <Link href="/login">وارد شوید</Link>.</Notice> : report ? <><div className="metric-grid"><Metric label="سفارش‌های پرداخت‌شده" value={report.paid_order_count.toLocaleString("fa-IR")} /><Metric label="درآمد فروش" value={`${toman(report.revenue_irr)} تومان`} /><Metric label="واحد فروخته‌شده" value={report.sold_units.toLocaleString("fa-IR")} /><Metric label="نیازمند تطبیق مالی" value={report.reconciliation_required_count.toLocaleString("fa-IR")} /></div><h2 className="subheading">محصولات پرفروش</h2><div className="table-wrap"><table><thead><tr><th>کالا</th><th>تعداد</th><th>فروش</th></tr></thead><tbody>{report.top_products.map((item) => <tr key={item.product_id}><td>{item.product_name}</td><td>{item.quantity.toLocaleString("fa-IR")}</td><td><Price rial={item.revenue_irr} /></td></tr>)}</tbody></table></div></> : !error && <div className="empty-panel">در حال دریافت گزارش…</div>}</section>;
  } else if (root === "admin" && segments[1] === "inventory") {
    content = <section className="page-section">{pageTitle("مدیریت موجودی", "فهرست موجودی از API دریافت می‌شود؛ تغییر موجودی فقط برای مدیر مجاز است.")}{error && <Notice tone="error">{error}</Notice>}{!user ? <Notice tone="warning">برای مشاهده‌ی موجودی <Link href="/login">وارد شوید</Link>.</Notice> : <InventoryTable rows={inventory} busy={busy} onSave={saveStock} />}</section>;
  } else if (root === "admin" && segments[1] === "products") {
    content = unsupported("مدیریت کالاها", "API فعلی فقط فهرست عمومی و جزئیات کالا را ارائه می‌کند؛ endpoint مدیریتی برای ساخت، ویرایش یا غیرفعال‌کردن کالا وجود ندارد.");
  } else if (root === "admin" && segments[1] === "categories") {
    content = unsupported("مدیریت دسته‌بندی‌ها", "API فعلی دسته‌ها را فقط در پاسخ کالاها برمی‌گرداند و endpointی برای مدیریت دسته‌بندی‌ها ندارد.");
  } else if (root === "admin" && segments[1] === "orders") {
    content = unsupported("مدیریت سفارش‌ها", "API فعلی فقط سفارش‌های متعلق به کاربر واردشده را نشان می‌دهد؛ endpoint فهرست همه‌ی سفارش‌ها یا تغییر وضعیت مدیریتی موجود نیست.");
  } else if (root === "admin" && segments[1] === "payments") {
    content = unsupported("مدیریت پرداخت‌ها", "API فعلی فهرست مدیریتی پرداخت‌ها یا عملیات بازپرداخت را ارائه نمی‌کند.");
  } else if (root === "admin") {
    content = <section className="page-section">{pageTitle("مدیریت فروشگاه")}{error && <Notice tone="error">{error}</Notice>}<div className="account-grid"><Link href="/admin/products" className="account-tile">کالاها</Link><Link href="/admin/categories" className="account-tile">دسته‌بندی‌ها</Link><Link href="/admin/inventory" className="account-tile">موجودی</Link><Link href="/admin/orders" className="account-tile">سفارش‌ها</Link><Link href="/admin/payments" className="account-tile">پرداخت‌ها</Link><Link href="/admin/reports" className="account-tile">گزارش فروش</Link></div><p className="caption">هر عملیات مدیریتی با مجوز واقعی سرور انجام می‌شود؛ این رابط نقشی را جعل یا ارتقا نمی‌دهد.</p></section>;
  } else {
    content = <section className="page-section">{pageTitle("صفحه پیدا نشد")}<div className="empty-panel">نشانی موردنظر در دفترک وجود ندارد. <Link href="/">بازگشت به خانه</Link></div></section>;
  }

  const workspaceLinks = root === "account"
    ? [
        { label: "پیشخوان", href: "/account" },
        { label: "سفارش‌ها", href: "/account/orders" },
        { label: "نشانی‌ها", href: "/account/addresses" },
        { label: "پروفایل", href: "/account/profile" },
      ]
    : [
        { label: "نمای کلی", href: "/admin" },
        { label: "محصولات", href: "/admin/products" },
        { label: "دسته‌بندی‌ها", href: "/admin/categories" },
        { label: "موجودی", href: "/admin/inventory" },
        { label: "سفارش‌ها", href: "/admin/orders" },
        { label: "پرداخت‌ها", href: "/admin/payments" },
        { label: "گزارش فروش", href: "/admin/reports" },
      ];
  const showWorkspaceNavigation = Boolean(user && (root === "account" || root === "admin"));

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="دفترک، خانه">
            <span className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M5 4.5C5 3.7 5.7 3 6.5 3h11c.8 0 1.5.7 1.5 1.5v15c0 .8-.7 1.5-1.5 1.5h-11c-.8 0-1.5-.7-1.5-1.5v-15Z" stroke="currentColor" strokeWidth="1.8" />
                <path d="M9.5 3v18M12.5 8.5H16M12.5 12H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <span>دفترک<small>فروشگاه کاغذ و ایده</small></span>
          </Link>
          <nav className="main-nav" aria-label="ناوبری اصلی">
            <Link href="/" aria-current={root === "" ? "page" : undefined}>خانه</Link>
            <Link href="/catalog" aria-current={root === "catalog" || root === "products" ? "page" : undefined}>محصولات</Link>
            <Link href="/categories" aria-current={root === "categories" ? "page" : undefined}>دسته‌ها</Link>
          </nav>
          <div className="header-tools">
            <Link className="header-search" href="/search" aria-label="جست‌وجو در کالاها">⌕</Link>
            <Link ref={cartTargetRef} className="cart-link" href="/cart" aria-label={`سبد خرید، ${cart?.items.length || 0} ردیف`}>
              <span className="cart-icon" aria-hidden="true">▣</span><span className="cart-word">سبد</span>
              <b>{(cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0).toLocaleString("fa-IR")}</b>
            </Link>
            {user
              ? <Link className="account-link" href="/account">{user.username}</Link>
              : <Link className="login-link" href="/login">ورود</Link>}
            <button
              className="menu-toggle"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="بازکردن منو"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >☰</button>
          </div>
        </div>
      </header>
      {mobileMenuOpen && (
        <div className="mobile-menu-layer" role="dialog" aria-modal="true" aria-label="منوی ناوبری">
          <button className="mobile-menu-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="بستن منو" />
          <nav className="mobile-menu" id="mobile-navigation" aria-label="ناوبری موبایل">
            <div className="mobile-menu-heading"><span>دفترک</span><button onClick={() => setMobileMenuOpen(false)} aria-label="بستن منو">×</button></div>
            <Link href="/" onClick={() => setMobileMenuOpen(false)}>خانه</Link>
            <Link href="/catalog" onClick={() => setMobileMenuOpen(false)}>محصولات</Link>
            <Link href="/categories" onClick={() => setMobileMenuOpen(false)}>دسته‌بندی‌ها</Link>
            <Link href="/search" onClick={() => setMobileMenuOpen(false)}>جست‌وجو</Link>
            <Link href="/cart" onClick={() => setMobileMenuOpen(false)}>سبد خرید</Link>
            <Link href={user ? "/account" : "/login"} onClick={() => setMobileMenuOpen(false)}>{user ? "حساب کاربری" : "ورود به حساب"}</Link>
            {user && <button className="mobile-logout" onClick={() => void logout()} disabled={busy}>خروج از حساب</button>}
          </nav>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast("")} aria-label="بستن">×</button></div>}
      <main className="main-content">
        {showWorkspaceNavigation ? (
          <div className={`workspace-layout workspace-${root}`}>
            <aside className="workspace-sidebar">
              <div className="workspace-identity">
                <span>{root === "account" ? user?.username : "دفترک"}</span>
                {root === "account" && <small>{user?.email}</small>}
                {root === "admin" && <small>پنل مدیریت فروشگاه</small>}
              </div>
              <nav aria-label={root === "account" ? "ناوبری حساب کاربری" : "ناوبری مدیریت"}>
                {workspaceLinks.map((item) => {
                  const active = pathname === item.href || (item.href !== "/account" && item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
                  return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>{item.label}</Link>;
                })}
                {root === "account" && <button className="workspace-logout" onClick={() => void logout()} disabled={busy}>خروج از حساب</button>}
              </nav>
            </aside>
            <div className="workspace-main">{content}</div>
          </div>
        ) : content}
      </main>
      <footer className="site-footer"><div><Link className="brand brand-light" href="/"><span className="brand-icon">د</span><span>دفترک<small>نوشت‌افزار برای فکرهای تازه</small></span></Link><p>کاغذ، جوهر و کمی خیال.</p></div><div className="footer-links"><Link href="/catalog">محصولات</Link><Link href="/account/orders">سفارش‌های من</Link><Link href="/admin">مدیریت</Link></div><small>© دفترک · کاتالوگ ۴۰ محصولی کاملاً محلی.</small></footer>
      <div className="fly-layer" aria-hidden="true">
        {flyItems.map((item) => (
          <div
            key={item.id}
            className={`fly-item${item.active ? " is-flying" : ""}`}
            style={{
              left: item.left,
              top: item.top,
              transform: item.active ? `translate3d(${item.deltaX}px, ${item.deltaY}px, 0) scale(.28) rotate(12deg)` : "translate3d(0, 0, 0)",
            }}
          >
            <ProductArt category={item.category} />
          </div>
        ))}
      </div>
      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAdd={addToCart}
        onOpen={(id) => go(`/products/${id}`)}
      />
    </div>
  );
}

function CategoryTiles({ categories, go }: { categories: Array<{ id: number; name: string }>; go: (path: string) => void }) {
  return categories.length ? <div className="category-grid">{categories.map((category, index) => <button key={category.id} className={`category-tile tint-${index % 4}`} onClick={() => go(`/catalog?category=${category.id}`)}><span className="category-symbol"><ProductArt category={category.name} /></span><b>{category.name}</b><small>مشاهده‌ی کالاها ←</small></button>)}</div> : <div className="empty-panel">دسته‌بندی در دسترس نیست؛ فهرست کالاها را بررسی کنید.</div>;
}

function AuthForm({
  mode, title, subtitle, submitLabel, onSubmit, error, message, busy, fields, footer,
}: {
  mode: "login" | "register";
  title: string; subtitle: string; submitLabel: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error: string; message: string; busy: boolean;
  fields: Array<{ name: string; label: string; type?: string; autoComplete: string; required?: boolean }>;
  footer: ReactNode;
}) {
  return (
    <section className="auth-layout">
      <div className="auth-art">
        <div className="auth-art-top"><span className="washi">{mode === "login" ? "میز کار شما منتظر است" : "دفتر تازه را باز کنید"}</span><span className="auth-art-dot" /></div>
        <AuthArt className="auth-art-svg" />
        <div className="auth-art-copy">
          <strong>{mode === "login" ? "برای خرید و پیگیری سفارش‌ها" : "حساب تازه‌ات را بساز"}</strong>
          <p>{mode === "login" ? "با ورود به دفترک، به حساب و سفارش‌های ثبت‌شده‌ی خود دسترسی پیدا کن." : "با نام کاربری و گذرواژه، حساب دفترک خود را ایجاد کن."}</p>
        </div>
      </div>
      <form className="form-card" onSubmit={onSubmit}>
        <p className="eyebrow">دفترک، همراه میز کار تو</p><h1>{title}</h1><p>{subtitle}</p>
        {error && <Notice tone="error">{error}</Notice>}{message && <Notice>{message}</Notice>}
        {fields.map((field) => <label key={field.name}>{field.label}<input name={field.name} type={field.type || "text"} autoComplete={field.autoComplete} required={field.required !== false} minLength={field.type === "password" ? 1 : undefined} /></label>)}
        <button className="button button-primary" disabled={busy}>{busy ? "در حال ارسال…" : submitLabel}</button>
        <p className="form-footer">{footer}</p>
      </form>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{statusLabel[status] || status}</span>;
}

function OrderList({ orders, go }: { orders: Order[]; go: (path: string) => void }) {
  if (!orders.length) return <div className="empty-panel">هنوز سفارشی ثبت نشده است. <Link href="/catalog">دیدن محصولات</Link></div>;
  return <div className="order-list">{orders.map((item) => <button key={item.id} className="order-row" onClick={() => go(`/account/orders/${item.id}`)}><span>سفارش #{item.id.toLocaleString("fa-IR")}<small>{new Date(item.created_at).toLocaleDateString("fa-IR")}</small></span><StatusBadge status={item.status} /><Price rial={item.total_irr} /></button>)}</div>;
}

function OrderDetail({ order, busy, cancel, pay }: { order: Order; busy: boolean; cancel: () => void; pay: () => void }) {
  return <div className="order-detail"><div className="order-summary"><StatusBadge status={order.status} /><p>ثبت: {new Date(order.created_at).toLocaleString("fa-IR")}</p><p>مهلت پرداخت: {new Date(order.expires_at).toLocaleString("fa-IR")}</p></div><div className="table-wrap"><table><thead><tr><th>کالا</th><th>تعداد</th><th>قیمت</th><th>جمع</th></tr></thead><tbody>{order.items.map((item, index) => <tr key={`${item.product_id}-${index}`}><td>{item.name}</td><td>{item.quantity.toLocaleString("fa-IR")}</td><td><Price rial={item.unit_price_irr} /></td><td><Price rial={item.line_total_irr} /></td></tr>)}</tbody><tfoot><tr><th colSpan={3}>جمع سفارش</th><th><Price rial={order.total_irr} /></th></tr></tfoot></table></div>{order.status === "pending_payment" && <div className="button-row"><button className="button button-primary" disabled={busy} onClick={pay}>رفتن به پرداخت</button><button className="button button-quiet" disabled={busy} onClick={cancel}>لغو سفارش</button></div>}</div>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong></article>;
}

function InventoryTable({ rows, busy, onSave }: { rows: StockItem[]; busy: boolean; onSave: (event: FormEvent<HTMLFormElement>, id: number) => void }) {
  if (!rows.length) return <div className="empty-panel">موجودی ثبت‌شده‌ای برای نمایش پیدا نشد.</div>;
  return <div className="table-wrap"><table><thead><tr><th>کالا</th><th>موجودی کل</th><th>رزروشده</th><th>قابل‌فروش</th><th>ثبت مقدار تازه</th></tr></thead><tbody>{rows.map((row) => <tr key={row.product_id}><td>{row.product_name}</td><td>{row.on_hand.toLocaleString("fa-IR")}</td><td>{row.reserved.toLocaleString("fa-IR")}</td><td>{row.available.toLocaleString("fa-IR")}</td><td><form className="stock-form" onSubmit={(event) => onSave(event, row.product_id)}><input name="on_hand" type="number" min={row.reserved} defaultValue={row.on_hand} aria-label={`موجودی ${row.product_name}`} /><button className="button button-small" disabled={busy}>ثبت</button></form></td></tr>)}</tbody></table></div>;
}
