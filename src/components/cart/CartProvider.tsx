"use client";

import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import {
  alcoholLabel,
  canAdd,
  cartReducer,
  restoreCart,
  storageKey,
  summarize,
  type CartProduct,
} from "@/lib/cart";
import { CartContext } from "@/hooks/useCart";
import { CartDrawer } from "./CartDrawer";
import styles from "./Cart.module.css";

export function CartProvider({
  products,
  children,
}: {
  products: CartProduct[];
  children: ReactNode;
}) {
  const catalog = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [items, dispatch] = useReducer(cartReducer, null);
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);

  // null mantiene el primer render idéntico en servidor y cliente y evita sobrescribir el carrito guardado.
  useEffect(() => {
    let raw = null;
    try {
      raw = localStorage.getItem(storageKey);
    } catch {
      /* El navegador puede bloquear el almacenamiento. */
    }
    dispatch({ type: "restore", items: restoreCart(raw, catalog) });
  }, [catalog]);

  useEffect(() => {
    if (items === null) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      /* La selección sigue disponible en memoria. */
    }
  }, [items]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  function add(productId: string, variant: string) {
    const product = catalog.get(productId);
    if (!items || !canAdd(product, variant)) return;
    dispatch({ type: "add", item: { productId, variant, quantity: 1 } });
    if (!drawer.current?.open)
      setNotice({
        text: [product.name, variant, alcoholLabel(product)].filter(Boolean).join(" · "),
      });
  }

  return (
    <CartContext.Provider
      value={{
        ...summarize(items ?? [], catalog),
        ready: items !== null,
        openCart: () => {
          setNotice(null);
          drawer.current?.showModal();
        },
        add,
        decrease: (item) => dispatch({ type: "decrease", item }),
        remove: (item) => dispatch({ type: "remove", item }),
        clear: () => dispatch({ type: "clear" }),
      }}
    >
      {children}
      <CartDrawer dialog={drawer} />
      <div role="status" aria-atomic="true" className={styles.toast}>
        {notice && (
          <span>
            <b aria-hidden="true">✓</b> {notice.text} · Agregado al carrito
          </span>
        )}
      </div>
    </CartContext.Provider>
  );
}
