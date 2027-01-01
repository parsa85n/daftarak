"use client";

import { useEffect, useRef, useState } from "react";
import { toman } from "@/api";
import type { Product } from "@/types";
import { ProductArt } from "./product-art";

export default function QuickViewModal({
  product,
  onClose,
  onAdd,
  onOpen,
}: {
  product: Product | null;
  onClose: () => void;
  onAdd: (id: number, source: HTMLElement | null, category: string, quantity?: number) => Promise<boolean>;
  onOpen: (id: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setQuantity(1);
    setAdding(false);
    setAdded(false);
    if (!product) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [product?.id]);

  async function addItem() {
    if (!product || adding) return;
    setAdding(true);
    try {
      if (await onAdd(product.id, visualRef.current, product.category.name, quantity)) {
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1800);
      }
    } finally {
      setAdding(false);
    }
  }

  if (!product) return null;

  return (
    <div className="quickview-layer" role="dialog" aria-modal="true" aria-label={`نمای سریع ${product.name}`}>
      <button className="quickview-backdrop" onClick={onClose} aria-label="بستن نمای سریع" />
      <section className="quickview-panel">
        <button ref={closeRef} type="button" className="quickview-close" onClick={onClose} aria-label="بستن">×</button>
        <div ref={visualRef} className="quickview-art">
          <ProductArt category={product.category.name} />
        </div>
        <div className="quickview-copy">
          <p className="eyebrow">{product.category.name}</p>
          <h2>{product.name}</h2>
          <p className="quickview-description">{product.description || "توضیحی برای این کالا ثبت نشده است."}</p>
          <p className={`stock-copy${product.in_stock ? "" : " is-out"}`}>{product.in_stock ? "موجود" : "ناموجود"}</p>
          <Price rial={product.price_irr} />
          <div className="quickview-actions">
            <div className="quantity" aria-label="تعداد">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={!product.in_stock || quantity <= 1} aria-label="کاهش تعداد">−</button>
              <span>{quantity.toLocaleString("fa-IR")}</span>
              <button type="button" onClick={() => setQuantity((value) => value + 1)} disabled={!product.in_stock} aria-label="افزایش تعداد">+</button>
            </div>
            <button type="button" className={`button button-primary quickview-add ${added ? "is-added" : ""}`} onClick={() => void addItem()} disabled={adding || !product.in_stock}>
              {!product.in_stock ? "ناموجود" : added ? "اضافه شد" : adding ? "در حال افزودن…" : "افزودن به سبد"}
            </button>
          </div>
          <button type="button" className="quickview-details" onClick={() => { onClose(); onOpen(product.id); }}>
            مشاهده‌ی جزئیات کامل <span aria-hidden="true">←</span>
          </button>
        </div>
      </section>
    </div>
  );
}

function Price({ rial }: { rial: number }) {
  return <p className="quickview-price">{toman(rial)} <small>تومان</small></p>;
}
