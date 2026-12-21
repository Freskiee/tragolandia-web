import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CupSoda,
  IceCreamCone,
  Popcorn,
  Minus,
  Plus,
  ShoppingCart,
  SlidersHorizontal,
  X,
  ChevronRight,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { alcoholLabel, canAdd, pesos, unitPrice } from "@/lib/cart";
import type { PublicCatalog, Product } from "@/types/menu";
import type { MenuItem, MenuFilters } from "@/lib/filter-menu";
import s from "./MobileMenu.module.css";

export type Choices = Omit<MenuFilters, "search"> & { season: string; stock: string };
export const emptyChoices: Choices = {
  category: "",
  subcategory: "",
  alcohol: "todos",
  season: "",
  stock: "",
};

function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const wide = matchMedia("(min-width:48rem)");
    const dismiss = () => el.close();
    wide.addEventListener("change", dismiss);
    return () => {
      wide.removeEventListener("change", dismiss);
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={s.sheet}
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className={s.inner}>
        <div className={s.head}>
          <strong>{title}</strong>
          <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function FilterButton({
  value,
  catalog,
  apply,
}: {
  value: Choices;
  catalog: PublicCatalog;
  apply: (next: Choices) => void;
}) {
  const [draft, set] = useState<Choices | null>(null);
  const active = Boolean(
    value.category || value.alcohol !== "todos" || value.season || value.stock,
  );
  const free = catalog.freeCategories ?? ["sin-alcohol"];
  const groups =
    catalog.groupsByCategory?.[draft?.category ?? ""] ??
    (draft?.category === "sin-alcohol" ? catalog.subcategories : {});
  const available = catalog.categories.filter(
    (c) =>
      draft?.alcohol === "todos" ||
      (draft?.alcohol === "sin"
        ? free.includes(c.id)
        : !free.includes(c.id) && !["helados", "botanas"].includes(c.id)),
  );
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={s.filters}
        onClick={() => set(value)}
        aria-label={active ? "Filtros activos" : "Filtros"}
      >
        <SlidersHorizontal size={19} />
        Filtros{active && <i />}
      </button>
      {draft && (
        <Sheet title="Filtros" close={() => set(null)}>
          <div className={s.fields}>
            <fieldset>
              <legend>Tipo de bebida</legend>
              <div className={s.types}>
                {(["todos", "con", "sin"] as const).map((a, i) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={draft.alcohol === a}
                    onClick={() =>
                      set({
                        ...draft,
                        alcohol: a,
                        category: a === "sin" && free.length === 1 ? free[0] : "",
                        subcategory: "",
                      })
                    }
                  >
                    {["Todo", "Con alcohol", "Sin alcohol"][i]}
                  </button>
                ))}
              </div>
            </fieldset>
            {!(draft.alcohol === "sin" && free.length === 1) && (
              <label>
                Categoría
                <select
                  value={draft.category}
                  onChange={(e) =>
                    set({ ...draft, category: e.target.value, subcategory: "" })
                  }
                >
                  <option value="">Todas las categorías</option>
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {Object.keys(groups).length > 0 && (
              <label>
                Subcategoría
                <select
                  value={draft.subcategory}
                  onChange={(e) => set({ ...draft, subcategory: e.target.value })}
                >
                  <option value="">Todas</option>
                  {Object.entries(groups).map(([id, title]) => (
                    <option key={id} value={id}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {catalog.seasons.length > 0 && (
              <label>
                Temporada
                <select
                  value={draft.season}
                  onChange={(e) => set({ ...draft, season: e.target.value })}
                >
                  <option value="">Todas las temporadas</option>
                  {catalog.seasons.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Disponibilidad
              <select
                value={draft.stock}
                onChange={(e) => set({ ...draft, stock: e.target.value })}
              >
                <option value="">Todas</option>
                <option value="available">Disponibles</option>
                <option value="unavailable">Agotados</option>
                {catalog.products.some((p) => p.availability === "pending") && (
                  <option value="pending">Por confirmar</option>
                )}
              </select>
            </label>
          </div>
          <div className={s.actions}>
            <button
              onClick={() => {
                apply(emptyChoices);
                set(null);
              }}
            >
              Limpiar
            </button>
            <button
              className={s.primary}
              onClick={() => {
                apply(draft);
                set(null);
              }}
            >
              Aplicar filtros
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

function Art({ p, large = false }: { p: Product; large?: boolean }) {
  const Icon =
    p.categoryId === "helados" ? IceCreamCone : p.categoryId === "botanas" ? Popcorn : CupSoda;
  return (
    <span className={s.art} data-large={large}>
      {p.image ? (
        <Image
          src={p.image}
          alt={p.altByPath?.[p.image] || p.name}
          fill
          sizes={large ? "(max-width: 500px) 85vw, 480px" : "(max-width: 599px) 32vw, 210px"}
          unoptimized={p.image.startsWith("/media/files/")}
        />
      ) : (
        <span className={s.placeholder} role="img" aria-label="Fotografía pendiente">
          <span aria-hidden="true">✦</span>
          <Icon strokeWidth={1.45} size={large ? 72 : 43} />
          <span aria-hidden="true">✦</span>
        </span>
      )}
    </span>
  );
}

const status = (p: Product) =>
  p.availability === "unavailable"
    ? "Agotado"
    : p.availability === "pending"
      ? "Por confirmar"
      : "Disponible";
const fromPrice = (p: Product) =>
  p.presentations.length ? Math.min(...p.presentations.map((f) => f.priceMXN)) : p.priceMXN;

export function MobileCard({ product: p, open }: { product: MenuItem; open: () => void }) {
  const cart = useCart();
  const option = p.fixedVariant ?? "";
  const choose = !!p.presentations.length || (!option && !!p.variants.length);
  const active = p.availability === "available";
  const label = alcoholLabel(p);
  return (
    <div className={s.compact}>
      <button
        type="button"
        aria-label={"Ver detalles de " + p.name + " " + label}
        aria-haspopup="dialog"
        onClick={open}
        className={s.inspect}
      >
        <Art p={p} />
        <span className={s.name}>{p.name}</span>
        <span className={s.meta}>
          {[p.presentations.length ? "Presentaciones" : p.presentation, label]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </button>
      <div className={s.row}>
        <span className={s.cost}>
          {p.presentations.length > 0 && <small>Desde</small>}
          {pesos(fromPrice(p))}
          {active && <small className={s.available}>Disponible</small>}
        </span>
        {active ? (
          <button
            className={s.quick}
            aria-label={(choose ? "Seleccionar " : "Agregar ") + p.name + " " + label}
            disabled={!choose && (!cart.ready || !cart.online || !canAdd(p, option))}
            onClick={() => (choose ? open() : cart.add(p.id, option))}
          >
            {choose ? <ChevronRight /> : <Plus />}
          </button>
        ) : (
          <strong className={s.stock}>{status(p)}</strong>
        )}
      </div>
    </div>
  );
}

export function ProductSheet({
  item,
  base,
  close,
}: {
  item: MenuItem;
  base: Product;
  close: () => void;
}) {
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [option, select] = useState(item.fixedVariant ?? "");
  const detail = base.variantDetails?.[option];
  const p = detail ? { ...base, ...detail, image: detail.image ?? base.image } : base;
  const choices = base.presentations.length
    ? base.presentations.map((f) => ({
        key: f.name,
        text: f.name + " · " + pesos(f.priceMXN),
      }))
    : base.variants.map((key) => ({ key, text: key }));
  const price = option ? unitPrice(base, option) : fromPrice(base);
  const valid = canAdd(base, option);
  return (
    <Sheet title="Detalle del producto" close={close}>
      <div className={s.detail}>
        <Art p={p} large />
        <h2>{p.name}</h2>
        <p className={s.tag}>
          {[alcoholLabel(p), p.presentation, status(p)].filter(Boolean).join(" · ")}
        </p>
        {p.description && p.description !== p.ingredients && <p>{p.description}</p>}
        <h3>Ingredientes</h3>
        <p>
          {p.ingredients || "Pendientes de confirmar"}
          {p.ingredients &&
            p.ingredientsPending &&
            " · Falta confirmar el resto de la preparación."}
        </p>
        {p.preparationVideo && (
          <Link href={"/#video-" + p.preparationVideo.id} onClick={close}>
            Ver preparación ↗
          </Link>
        )}
        {choices.length > 0 && (
          <label>
            {base.presentations.length
              ? "Presentación"
              : base.id === "tg-090"
                ? "Cerveza"
                : "Variante"}
            <select required value={option} onChange={(e) => select(e.target.value)}>
              <option value="" disabled>
                Selecciona una opción
              </option>
              {choices.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.text}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className={s.quantity}>
          <strong>
            {!option && base.presentations.length > 0 ? "Desde " : ""}
            {pesos(price)} MXN
          </strong>
          <div>
            <button
              aria-label="Disminuir cantidad"
              disabled={quantity === 1}
              onClick={() => setQuantity(quantity - 1)}
            >
              <Minus size={18} />
            </button>
            <output>{quantity}</output>
            <button
              aria-label="Aumentar cantidad"
              disabled={quantity >= 99999}
              onClick={() => setQuantity(quantity + 1)}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className={s.actions}>
        <button
          className={s.primary}
          disabled={!cart.online || !cart.ready || !valid}
          onClick={() => {
            cart.add(base.id, option, quantity);
            close();
          }}
        >
          {base.availability !== "available"
            ? status(base)
            : !valid
              ? "Selecciona una opción"
              : !cart.online
                ? "Sin conexión"
                : "Agregar al carrito · " + pesos((Math.round(price * 100) * quantity) / 100)}
        </button>
      </div>
    </Sheet>
  );
}

export function MobileCart() {
  const cart = useCart();
  if (!cart.ready || !cart.count) return null;
  return (
    <div data-menu-cart="" className={s.bar}>
      <button onClick={cart.openCart}>
        <ShoppingCart size={20} />
        <span>
          {cart.count} {cart.count === 1 ? "producto" : "productos"}
        </span>
        <b>{cart.blocked.length ? "Revisar" : pesos(cart.total)}</b>
        <strong>Ver carrito</strong>
      </button>
    </div>
  );
}
