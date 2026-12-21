"use client";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { alcoholLabel, itemKey, pesos } from "@/lib/cart";
import styles from "./Cart.module.css";

export function CartList({ editable = false }: { editable?: boolean }) {
  const { lines, blocked, add, decrease, remove, online } = useCart();
  return (
    <ul aria-label="Productos del pedido" className={styles.list}>
      {blocked.map((item) => (
        <li key={itemKey(item)} className="py-3">
          <strong>
            {item.quantity} × {item.lastName ?? item.productId} {item.variant}
          </strong>
          <p className="text-sun">
            {online
              ? "Producto u opción no disponible. Se excluyó del total."
              : "No se pudo comprobar esta opción."}
          </p>
          {editable && (
            <button type="button" className="min-h-11 underline" onClick={() => remove(item)}>
              Quitar del carrito
            </button>
          )}
        </li>
      ))}
      {lines.map((line) => {
        const { product, quantity, variant, subtotal } = line;
        const alcohol = alcoholLabel(product);
        const label = [product.name, variant, alcohol].filter(Boolean).join(", ");
        return (
          <li key={itemKey(line)} className={styles.line}>
            <div className={styles.image}>
              {product.image ? (
                <Image
                  unoptimized={product.image.startsWith("/media/files/")}
                  src={product.image}
                  alt=""
                  fill
                  sizes="72px"
                />
              ) : (
                <span>Foto pendiente</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className={styles.row}>
                <strong>{product.name}</strong>
                <b>{pesos(subtotal)}</b>
              </div>
              {(variant || product.presentation || alcohol) && (
                <p className={styles.detail}>
                  {[variant, product.presentation, alcohol].filter(Boolean).join(" · ")}
                </p>
              )}
              <p className={styles.unit}>
                {!editable && quantity + " × "}
                {pesos(line.unitPrice)} c/u
              </p>
              {editable && (
                <div className={styles.controls}>
                  <div className={styles.quantity}>
                    <button
                      type="button"
                      disabled={quantity === 1}
                      onClick={() => decrease(line)}
                      aria-label={"Disminuir cantidad de " + label}
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      disabled={!online || !Number.isSafeInteger(quantity + 1)}
                      onClick={() => add(product.id, variant)}
                      aria-label={"Aumentar cantidad de " + label}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => remove(line)}
                    aria-label={"Eliminar " + label}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CartTotal() {
  const { count, total, blocked, online, deal } = useCart();
  return (
    <>
      {deal.saving > 0 && (
        <p className="text-sun">
          {deal.title} · −{pesos(deal.saving)}
        </p>
      )}
      <div role="status" className={styles.total}>
        <span>
          {online ? "Total de productos" : "Total orientativo"} (
          {count - blocked.reduce((a, i) => a + i.quantity, 0)})
        </span>
        <strong>
          {pesos(total)} <small>MXN</small>
        </strong>
      </div>
    </>
  );
}

export function EmptyCart({ onExit }: { onExit?: () => void }) {
  return (
    <div className={styles.empty}>
      <svg
        width="68"
        height="68"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8h6l6 24h22M14 15h29l-5 11H15M29 4v6m-3-3h6" />
        <circle cx="19" cy="39" r="2.5" />
        <circle cx="36" cy="39" r="2.5" />
      </svg>
      <h2>Tu carrito está vacío</h2>
      <p>Elige tus favoritos del menú para armar tu pedido.</p>
      <Link className="fair-link" href="/menu" onClick={onExit}>
        Explorar el menú <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
