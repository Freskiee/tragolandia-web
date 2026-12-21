"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useCart, type CartSource } from "@/hooks/useCart";
import { business } from "@/data/business";

export function CatalogStatus({ source }: { source: CartSource }) {
  const { sync } = useCart();
  const router = useRouter();
  const [loading, start] = useTransition();
  useEffect(() => {
    sync(source);
  }, [source, sync]);
  if (source.online) return null;
  return (
    <aside
      role="status"
      className="border-y border-sun bg-midnight px-5 py-4 text-center text-cream"
    >
      <strong className="text-sun">Menú de referencia</strong>
      <p>
        No pudimos consultar la carta actual. Los precios y la disponibilidad están sin
        confirmar.
      </p>
      <button
        className="mr-5 min-h-11 font-bold underline"
        disabled={loading}
        onClick={() => start(() => router.refresh())}
      >
        {loading ? "Consultando…" : "Volver a intentar"}
      </button>
      <a className="inline-block py-3 text-aqua underline" href={business.whatsapp}>
        Consultar por WhatsApp
      </a>
    </aside>
  );
}
