"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { shipping, type Commerce } from "@/lib/site/model";
import { summarize, pesos, type CartProduct } from "@/lib/cart";
import { whatsappOrder } from "@/lib/order";
import { useCart } from "@/hooks/useCart";
import { CartList, CartTotal, EmptyCart } from "@/components/cart/CartList";
import styles from "./Checkout.module.css";

export function Checkout() {
  const cart = useCart();
  const { shop: business, shipping: rules } = cart.commerce;
  const [choice, setDelivery] = useState(false);
  const delivery = rules.delivery && (!rules.pickup || choice);
  const fee = shipping(rules, cart.total, delivery);

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);
  const [review, setReview] = useState("");
  const current = useRef(cart.lines);
  useEffect(() => {
    current.current = cart.lines;
  }, [cart.lines]);
  if (!cart.ready)
    return (
      <p className="py-16 text-center" role="status">
        Cargando tu carrito…
      </p>
    );
  if (!cart.count) return <EmptyCart />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (field: string) => String(data.get(field) ?? "").trim();
    const name = value("customer"),
      comments = value("comments");
    if (
      fee.error ||
      checking ||
      !cart.online ||
      cart.blocked.length ||
      cart.changes.length ||
      !cart.count ||
      !name ||
      (delivery && !value("address")) ||
      (cart.hasAlcohol && !data.has("adult"))
    )
      return;
    const form = event.currentTarget;
    const ids = [...new Set(cart.lines.map((l) => l.productId))];
    setChecking(true);
    setError(false);
    setReview("");
    try {
      // Solo se envían artículos y modalidad. Nombre, domicilio y comentarios no salen hacia Supabase.
      const res = await fetch("/api/catalog/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.lines.map(({ productId, variant, quantity }) => ({
            productId,
            variant,
            quantity,
          })),
          delivery,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error("verification");
      const {
        products,
        policy,
        now,
        total,
        deal,
        shipping: cost,
      }: {
        products: CartProduct[];
        policy: Commerce;
        now: number;
        total: number;
        deal: typeof cart.deal;
        shipping: typeof fee;
      } = await res.json();
      if (!form.isConnected) return;
      if (JSON.stringify(current.current) !== JSON.stringify(cart.lines)) {
        setReview("Tu carrito cambió. Revisa el pedido antes de continuar.");
        return;
      }
      const fresh = summarize(cart.lines, new Map(products.map((p) => [p.id, p])));
      const changed = fresh.lines.some((line, i) => {
        const prior = cart.lines[i];
        return (
          prior.unitPrice !== line.unitPrice ||
          prior.product.name !== line.product.name ||
          prior.product.presentation !== line.product.presentation ||
          prior.product.containsAlcohol !== line.product.containsAlcohol
        );
      });
      if (
        fresh.blocked.length ||
        changed ||
        total !== cart.total ||
        cost.error ||
        cost.cost !== fee.cost ||
        deal.id !== cart.deal.id ||
        deal.saving !== cart.deal.saving ||
        JSON.stringify(policy.shipping) !== JSON.stringify(rules) ||
        business.whatsapp !== policy.shop.whatsapp ||
        business.address !== policy.shop.address
      ) {
        cart.verify(ids, products, policy, now);
        setReview(
          fresh.blocked.length
            ? "Hay productos agotados o que ya no se ofrecen. Edita el carrito para quitarlos."
            : "Cambió el precio, la promoción o la entrega. Revisa el pedido y confirma de nuevo.",
        );
        return;
      }
      if (fresh.hasAlcohol && !data.has("adult")) return;
      const url = whatsappOrder(
        { ...fresh, total },
        delivery
          ? {
              name,
              comments,
              delivery: true,
              address: value("address"),
              references: value("references"),
            }
          : { name, comments, delivery: false },
        { deal, cost: cost.cost, shop: policy.shop },
      );
      window.location.assign(url);
    } catch {
      setError(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} aria-busy={checking}>
      <section inert={checking} className={styles.fields} aria-labelledby="your-data">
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
                disabled={!rules.pickup}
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
                disabled={!rules.delivery}
                checked={delivery}
                onChange={() => setDelivery(true)}
              />
              Servicio a domicilio
            </label>
          </div>
        </fieldset>
        {!rules.delivery && <p>{rules.notice || "Servicio a domicilio no disponible."}</p>}
        {delivery && (
          <p>
            {rules.coverage} {rules.terms}{" "}
            {rules.free != null &&
              "Envío gratuito desde " + pesos(rules.free) + " después de descuentos."}
          </p>
        )}
        {fee.error && <p role="alert">{fee.error}</p>}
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
          <button
            type="button"
            disabled={checking}
            aria-haspopup="dialog"
            onClick={() => {
              setReview("");
              cart.openCart();
            }}
          >
            Editar carrito
          </button>
        </div>
        <CartList />
        <div className="mt-4">
          <CartTotal />
        </div>
        {delivery && !fee.error && fee.cost != null && (
          <p className={styles.shipping}>
            Envío {pesos(fee.cost)} · Total {pesos(cart.total + fee.cost)} MXN
          </p>
        )}
        {delivery && !fee.error && fee.cost == null && (
          <p className={styles.shipping} role="status">
            Envío pendiente de cotización. El costo de entrega se confirmará por WhatsApp y no
            está incluido en el total.
          </p>
        )}
        {cart.hasAlcohol && (
          <label className={styles.age}>
            <input type="checkbox" name="adult" required disabled={checking} />
            Confirmo que soy mayor de 18 años.
          </label>
        )}
        <p className={styles.note}>
          Tu pedido está sujeto a confirmación por parte de {business.name}. Al abrir WhatsApp,
          revisa el mensaje y envíalo.
        </p>
        {review && (
          <p className="mt-4 text-sun" role="alert">
            {review}
          </p>
        )}
        {cart.changes.length > 0 && cart.online && (
          <div className="mt-4" role="alert">
            <p className="text-sun">Precios actualizados</p>
            {cart.changes.map((line) => (
              <p key={JSON.stringify([line.productId, line.variant])}>
                {line.product.name} {line.variant} · {pesos(line.lastPrice!)} →{" "}
                {pesos(line.unitPrice)} por unidad
              </p>
            ))}
            <button
              className="py-3 font-bold underline"
              type="button"
              onClick={() => {
                cart.accept();
                setReview("");
              }}
            >
              Aceptar nuevos precios
            </button>
          </div>
        )}
        {(!cart.online || error) && (
          <p role="alert" className="mt-4 text-sun">
            No pudimos verificar tu pedido. Puedes reintentar o{" "}
            <a className="underline" href={business.whatsapp}>
              contactar por WhatsApp
            </a>
            .
          </p>
        )}
        <button
          type="submit"
          disabled={
            !!fee.error ||
            !cart.online ||
            checking ||
            cart.blocked.length > 0 ||
            cart.changes.length > 0
          }
          className={"fair-link disabled:opacity-60 " + styles.send}
        >
          {checking ? "Verificando pedido…" : "Enviar pedido por WhatsApp"}{" "}
          <span aria-hidden="true">↗</span>
        </button>
      </section>
    </form>
  );
}
