"use client";
import { useState, type FormEvent } from "react";
import { business } from "@/data/business";
import { whatsappOrder } from "@/lib/order";
import { useCart } from "@/hooks/useCart";
import { CartList, CartTotal, EmptyCart } from "@/components/cart/CartList";
import styles from "./Checkout.module.css";

export function Checkout() {
  const cart = useCart();
  const [delivery, setDelivery] = useState(false);

  if (!cart.ready)
    return (
      <p className="py-16 text-center" role="status">
        Cargando tu carrito…
      </p>
    );
  if (!cart.count) return <EmptyCart />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (field: string) => String(data.get(field) ?? "").trim();
    const name = value("customer"),
      comments = value("comments");
    if (
      !cart.count ||
      !name ||
      (delivery && !value("address")) ||
      (cart.hasAlcohol && !data.has("adult"))
    )
      return;
    const url = whatsappOrder(
      cart,
      delivery
        ? {
            name,
            comments,
            delivery: true,
            address: value("address"),
            references: value("references"),
          }
        : { name, comments, delivery: false },
    );
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.fields} aria-labelledby="your-data">
        <h2 id="your-data">Tus datos</h2>
        <label>
          Nombre del cliente
          <input
            required
            type="text"
            name="customer"
            autoComplete="name"
            placeholder="Tu nombre"
            pattern=".*\S.*"
            title="Escribe tu nombre"
          />
        </label>
        <fieldset>
          <legend>¿Cómo quieres recibir tu pedido?</legend>
          <div className={styles.modes}>
            <label>
              <input
                type="radio"
                name="mode"
                value="pickup"
                checked={!delivery}
                onChange={() => setDelivery(false)}
              />
              Recoger en sucursal
            </label>
            <label>
              <input
                type="radio"
                name="mode"
                value="delivery"
                checked={delivery}
                onChange={() => setDelivery(true)}
              />
              Servicio a domicilio
            </label>
          </div>
        </fieldset>
        {delivery ? (
          <>
            <label>
              Dirección de entrega
              <input
                name="address"
                autoComplete="street-address"
                required
                placeholder="Calle, número, colonia y ciudad"
                pattern=".*\S.*"
                title="Escribe tu dirección de entrega"
              />
            </label>
            <label>
              Referencias de entrega <span>(opcional)</span>
              <input name="references" placeholder="Entre calles, color de fachada…" />
            </label>
          </>
        ) : (
          <p className={styles.address}>{business.address}</p>
        )}
        <label>
          Comentarios adicionales <span>(opcional)</span>
          <textarea rows={3} name="comments" placeholder="¿Algo que debamos saber?" />
        </label>
      </section>
      <section className={styles.ticket} aria-labelledby="summary-title">
        <div className={styles.heading}>
          <h2 id="summary-title">Tu pedido</h2>
          <button type="button" aria-haspopup="dialog" onClick={cart.openCart}>
            Editar carrito
          </button>
        </div>
        <CartList />
        <div className="mt-4">
          <CartTotal />
        </div>
        {delivery && (
          <p className={styles.shipping} role="status">
            Envío pendiente de cotización. El costo de entrega se confirmará por WhatsApp y no
            está incluido en el total.
          </p>
        )}
        {cart.hasAlcohol && (
          <label className={styles.age}>
            <input type="checkbox" name="adult" required />
            Confirmo que soy mayor de 18 años.
          </label>
        )}
        <p className={styles.note}>
          Tu pedido está sujeto a confirmación por parte de Tragolandia. Al abrir WhatsApp,
          revisa el mensaje y envíalo.
        </p>
        <button type="submit" className={"fair-link " + styles.send}>
          Enviar pedido por WhatsApp <span aria-hidden="true">↗</span>
        </button>
      </section>
    </form>
  );
}
