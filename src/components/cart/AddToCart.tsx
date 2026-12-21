"use client";
import { useState } from "react";
import { unitPrice, pesos, alcoholLabel, canAdd } from "@/lib/cart";
import { useCart } from "@/hooks/useCart";
import type { CartProduct } from "@/lib/cart";
import styles from "./Cart.module.css";

export function AddToCart({
  product,
  featured = false,
  fixedVariant,
}: {
  product: CartProduct;
  featured?: boolean;
  fixedVariant?: string;
}) {
  const { add, ready, online } = useCart();
  const formats = product.presentations;
  const [selected, setVariant] = useState("");
  const variant =
    fixedVariant ?? (canAdd(product, selected) ? selected : (formats[0]?.name ?? ""));
  const alcohol = alcoholLabel(product);
  const label = product.name + (alcohol ? ", " + alcohol : "");
  const available = product.active && product.availability === "available";
  return (
    <>
      <span aria-live={formats.length ? "polite" : undefined}>
        {pesos(unitPrice(product, variant))} <small>MXN</small>
      </span>
      {formats.length > 0 ? (
        <select
          aria-label={"Presentación de " + label}
          className={styles.variant}
          value={variant}
          disabled={!online || !available}
          onChange={(event) => setVariant(event.target.value)}
        >
          {formats.map((option) => (
            <option key={option.name} value={option.name}>
              {option.name} · {pesos(option.priceMXN)}
            </option>
          ))}
        </select>
      ) : (
        !fixedVariant &&
        product.variants.length > 0 && (
          <select
            className={styles.variant}
            aria-label={(product.id === "tg-090" ? "Cerveza de " : "Opción de ") + label}
            value={variant}
            disabled={!online || !available}
            onChange={(event) => setVariant(event.target.value)}
          >
            <option value="" disabled>
              {product.id === "tg-090" ? "Elige tu cerveza" : "Elige una opción"}
            </option>
            {product.variants.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        )
      )}
      <button
        type="button"
        disabled={!ready || !online || !canAdd(product, variant)}
        aria-label={
          featured
            ? (available ? "Agregar al carrito, " : "No disponible, ") + label
            : "Agregar " + label + " al carrito"
        }
        onClick={() => add(product.id, variant)}
      >
        {!featured && (
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 3h3l3 13h11l3-10H6" />
            <circle cx="10" cy="20" r="1" />
            <circle cx="18" cy="20" r="1" />
          </svg>
        )}
        {!available
          ? product.availability === "unavailable"
            ? "Agotado"
            : "Por confirmar"
          : featured
            ? "Agregar al carrito"
            : "Agregar"}
      </button>
    </>
  );
}
