"use client";

import { priceOrder, commerce } from "@/lib/site/model";
import { legacySite } from "@/lib/site/defaults";
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import {
  alcoholLabel,
  canAdd,
  cartReducer,
  restoreCart,
  storageKey,
  summarize,
  unitPrice,
} from "@/lib/cart";
import { CartContext, type CartSource } from "@/hooks/useCart";
import { CartDrawer } from "./CartDrawer";
import styles from "./Cart.module.css";

export function CartProvider({
  children,
  initialMusic,
  sections,
}: {
  children: ReactNode;
  initialMusic?: CartSource["music"];
  sections?: CartSource["sections"];
}) {
  const [now, tick] = useState(0);
  const offset = useRef(0);
  useEffect(() => {
    const refresh = () => tick(Date.now() + offset.current);
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  const [source, sync] = useState<CartSource | null>(null);
  const catalog = useMemo(
    () => new Map(source?.products.map((p) => [p.id, p] as const)),
    [source],
  );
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
    dispatch({ type: "restore", items: restoreCart(raw) });
  }, []);

  // Completa carritos anteriores sin reemplazar el último precio aceptado.
  useEffect(() => {
    if (
      source?.online &&
      items?.some(
        (i) =>
          (i.lastPrice === undefined || !i.lastName) &&
          canAdd(catalog.get(i.productId), i.variant),
      )
    )
      dispatch({ type: "remember", catalog });
  }, [items, catalog, source?.online]);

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

  function add(productId: string, variant: string, quantity = 1) {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99999) return;
    const product = catalog.get(productId);
    if (!items || !source?.online || !canAdd(product, variant)) return;
    dispatch({
      type: "add",
      item: {
        productId,
        variant,
        quantity,
        lastPrice: unitPrice(product, variant),
        lastName: product.name,
      },
    });
    if (!drawer.current?.open)
      setNotice({
        text: [product.name, variant, alcoholLabel(product)].filter(Boolean).join(" · "),
      });
  }

  return (
    <CartContext.Provider
      value={{
        ...priceOrder(summarize(items ?? [], catalog), source?.commerce.offers ?? [], now),
        commerce: source?.commerce ?? commerce(legacySite),
        sections: source?.sections ?? sections ?? legacySite.inicio.sections,
        music: source?.music ?? initialMusic ?? legacySite.musica,
        ready: items !== null && source !== null,
        online: source?.online ?? false,
        sync,
        song: source?.song ?? null,
        logo: source?.logo ?? "/images/tragolandia.png",
        accept: () => dispatch({ type: "accept", catalog }),
        verify: (ids, products, commerce, serverTime) => {
          offset.current = serverTime - Date.now();
          tick(serverTime);
          sync(
            (current) =>
              current && {
                ...current,
                commerce,
                products: [
                  ...current.products.filter((p) => !ids.includes(p.id)),
                  ...products.map((p) => ({
                    ...catalog.get(p.id),
                    ...p,
                    image: catalog.get(p.id)?.image ?? null,
                  })),
                ],
              },
          );
        },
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
