"use client";
import { useState, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/hooks/useCart";
import { CartList, CartTotal, EmptyCart } from "./CartList";
import styles from "./Cart.module.css";

export function CartDrawer({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const { count, clear } = useCart();
  const checkout = usePathname() === "/checkout";
  const [confirm, setConfirm] = useState(false);
  function close() {
    dialog.current?.close();
  }
  return (
    <dialog
      ref={dialog}
      closedby="any"
      onClose={() => setConfirm(false)}
      aria-labelledby="cart-title"
      className={styles.drawer}
    >
      <div className={styles.heading}>
        <h2 id="cart-title">
          Tu <span className="text-sun">carrito</span>
        </h2>
        <button
          className={styles.close}
          type="button"
          onClick={close}
          aria-label="Cerrar carrito"
        >
          ×
        </button>
      </div>
      {count === 0 ? (
        <EmptyCart onExit={close} />
      ) : (
        <>
          <div className={styles.scroll}>
            <CartList editable />
            {confirm ? (
              <div className={styles.confirm}>
                <p>¿Vaciar todo el carrito?</p>
                <button type="button" onClick={() => setConfirm(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clear();
                    setConfirm(false);
                  }}
                >
                  Sí, vaciar
                </button>
              </div>
            ) : (
              <button type="button" className={styles.clear} onClick={() => setConfirm(true)}>
                Vaciar carrito
              </button>
            )}
          </div>
          <div className={styles.bottom}>
            <CartTotal />
            {checkout ? (
              <button className="fair-link" type="button" onClick={close}>
                Volver al resumen
              </button>
            ) : (
              <Link className="fair-link" href="/checkout" onClick={close}>
                Continuar con el pedido <span aria-hidden="true">→</span>
              </Link>
            )}
            <Link className={styles.more} href="/menu" onClick={close}>
              Seguir explorando el menú
            </Link>
          </div>
        </>
      )}
    </dialog>
  );
}
