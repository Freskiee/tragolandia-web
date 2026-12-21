"use client";

import { FilterButton, MobileCart, ProductSheet, type Choices } from "./MobileMenu";
import type { MenuItem } from "@/lib/filter-menu";
import { useEffect, useMemo, useRef, useState } from "react";
import { business } from "@/data/business";
import { useSearchParams } from "next/navigation";
import { allFilters, filterMenu, indexMenu, type MenuFilters } from "@/lib/filter-menu";
import type { PublicCatalog } from "@/types/menu";
import { ProductCard } from "./ProductCard";
import styles from "./Catalog.module.css";

const alcoholOptions = [
  { value: "todos", label: "Todo" },
  { value: "con", label: "Con alcohol" },
  { value: "sin", label: "Sin alcohol" },
] as const;
const pageSize = 12;

export function CatalogBrowser({ catalog }: { catalog: PublicCatalog }) {
  const params = useSearchParams();
  const free = catalog.freeCategories ?? ["sin-alcohol"];
  const input = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const index = useMemo(() => indexMenu(catalog), [catalog]);
  useEffect(() => {
    const narrow = matchMedia("(width < 48rem)");
    const update = () => {
      if (input.current)
        input.current.placeholder = narrow.matches
          ? "Buscar en el menú"
          : "Busca por nombre o ingrediente";
    };
    update();
    narrow.addEventListener("change", update);
    return () => narrow.removeEventListener("change", update);
  }, []);
  const requested = params.get("categoria");
  const selected =
    requested === "navidad"
      ? "temporada"
      : (catalog.categories.find((c) => c.id === requested)?.id ?? "");
  const requestedAlcohol =
    alcoholOptions.find((option) => option.value === params.get("alcohol"))?.value ?? "todos";
  const category =
    requestedAlcohol === "sin" && !free.includes(selected)
      ? free.length === 1
        ? free[0]
        : ""
      : selected;
  const groups =
    catalog.groupsByCategory?.[category] ??
    (category === "sin-alcohol" ? (catalog.subcategories ?? {}) : {});
  const alcohol = free.includes(category)
    ? "sin"
    : ["botanas", "helados"].includes(category)
      ? "todos"
      : requestedAlcohol;
  const subcategory = Object.keys(groups).length
    ? (Object.keys(groups).find((id) => id === params.get("subcategoria")) ?? "")
    : "";
  const [selectedItem, inspect] = useState<MenuItem | null>(null);
  const [extra, setExtra] = useState({ season: "", stock: "" });
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const reveal = () => {
      const chosen = el?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
      if (el && chosen && el.scrollWidth > el.clientWidth) {
        const bounds = chosen.getBoundingClientRect();
        el.scrollLeft +=
          bounds.left - el.getBoundingClientRect().left + (bounds.width - el.clientWidth) / 2;
      }
    };
    reveal();

    const resize = () => {
      reveal();
      if (matchMedia("(min-width:48rem)").matches) setExtra({ season: "", stock: "" });
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [category]);
  const results = filterMenu(index, { search, category, subcategory, alcohol }).filter(
    (p) =>
      (!extra.stock || p.availability === extra.stock) &&
      (!extra.season || p.season === extra.season),
  );
  const visible = results.slice(0, limit);
  const sections =
    !category && alcohol === "todos"
      ? [
          { title: "Con alcohol", items: visible.filter((p) => p.containsAlcohol) },
          {
            title: "Sin alcohol",
            items: visible.filter((p) => free.includes(p.categoryId)),
          },
          {
            title: "Botanas y helados",
            items: visible.filter((p) => ["botanas", "helados"].includes(p.categoryId)),
          },
        ]
      : [{ title: "", items: visible }];
  const hasFilters = Boolean(
    category || search || extra.stock || extra.season || alcohol !== "todos",
  );

  function changeFilters(next: Partial<MenuFilters>) {
    setLimit(pageSize);
    if (next.search !== undefined) setSearch(next.search);
    if (
      next.category === undefined &&
      next.alcohol === undefined &&
      next.subcategory === undefined
    )
      return;
    const url = new URL(window.location.href);
    let group = next.category ?? category;
    if (next.alcohol === "sin") {
      if (!free.includes(group)) group = free.length === 1 ? free[0] : "";
    } else if (
      next.alcohol &&
      next.category === undefined &&
      (free.includes(group) ||
        (next.alcohol === "con" && ["botanas", "helados"].includes(group)))
    )
      group = "";
    const kind = next.alcohol ?? (next.category !== undefined ? "todos" : alcohol);
    const sub = next.subcategory ?? (group === category ? subcategory : "");
    for (const [key, value] of Object.entries({
      categoria: group,
      subcategoria: sub,
      alcohol: kind === "con" ? "con" : kind === "sin" && !group ? "sin" : "",
    })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  function apply({ season, stock, ...filters }: Choices) {
    setExtra({ season, stock });
    changeFilters(filters);
  }

  function reset() {
    setExtra({ season: "", stock: "" });
    changeFilters(allFilters);
    input.current?.focus();
  }

  return (
    <div className={styles.content}>
      <section aria-label="Buscar y filtrar el menú" id="filtros" className={styles.filters}>
        <div className={styles.toolbar}>
          <div className={styles.search} role="search">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar productos, sabores o ingredientes
            </label>
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
            <input
              type="search"
              ref={input}
              id="catalog-search"
              value={search}
              autoComplete="off"
              placeholder="Busca por nombre o ingrediente"
              onChange={(event) => changeFilters({ search: event.target.value })}
            />
            {search && (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  changeFilters({ search: "" });
                  input.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </div>
          <FilterButton
            catalog={catalog}
            value={{ category, subcategory, alcohol, ...extra }}
            apply={apply}
          />
          <div className={styles.alcohol} role="group" aria-label="Contenido de alcohol">
            {alcoholOptions.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === alcohol}
                onClick={() => changeFilters({ alcohol: value })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div ref={strip} className={styles.categories} role="group" aria-label="Categorías">
          {[{ id: "", title: "Todas" }, ...catalog.categories].map(({ id, title }) => (
            <button
              type="button"
              key={id}
              aria-pressed={category === id}
              onClick={() => changeFilters({ category: id })}
            >
              {(id === "temporada" || id === "especialidades") && (
                <span aria-hidden="true">✦ </span>
              )}
              {title}
            </button>
          ))}
        </div>
        {Object.keys(groups).length > 0 && (
          <label className={styles.subgroup}>
            <span>{catalog.categories.find((c) => c.id === category)?.title}</span>
            <select
              aria-label="Subcategoría"
              value={subcategory}
              onChange={(e) => changeFilters({ subcategory: e.target.value })}
            >
              <option value="">Todas las subcategorías</option>
              {Object.entries(groups).map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>
      <div className={styles.summary}>
        <p role="status" aria-atomic="true">
          <strong>{results.length}</strong> {results.length === 1 ? "resultado" : "resultados"}
        </p>
        {hasFilters && (
          <button type="button" onClick={reset}>
            Limpiar filtros
          </button>
        )}
      </div>
      {category === "mojitos" && results.length > 0 && (
        <p className={styles.note}>
          Preparamos los mojitos con fruta natural. Los de granada, mandarina y ponche de
          frutas se sirven todo el año y llevan fruta fresca en su temporada.
        </p>
      )}
      {category === "especialidades" && results.length > 0 && (
        <h2 className={styles.spotlight}>
          Especialidades <span>de Tragolandia</span>
        </h2>
      )}
      {category === "temporada" && results.length > 0 && (
        <h2 className={styles.spotlight}>
          Bebidas <span>de temporada</span>
        </h2>
      )}
      {!catalog.products.length ? (
        <div className={styles.empty}>
          <h2>Por ahora no hay productos publicados</h2>
          <a href={catalog.site?.negocio.whatsapp ?? business.whatsapp} className="fair-link">
            Consultar por WhatsApp
          </a>
        </div>
      ) : results.length === 0 ? (
        <div className={styles.empty}>
          <h2>Sin coincidencias</h2>
          <p>Prueba con otro sabor o cambia los filtros.</p>
          <button type="button" className="fair-link" onClick={reset}>
            Ver todo el menú
          </button>
        </div>
      ) : (
        <>
          <p className={styles.hint}>
            Precios en MXN · Pedidos por WhatsApp · Imágenes ilustrativas
          </p>
          {sections.map(
            ({ title, items }) =>
              items.length > 0 && (
                <div key={title}>
                  {title && (
                    <h2 className={styles.sectionTitle} data-alcohol={title === "Con alcohol"}>
                      {title}
                    </h2>
                  )}
                  <ul className={styles.grid} aria-label={title || "Productos"}>
                    {items.map((product) => (
                      <li key={product.slug}>
                        <ProductCard product={product} open={() => inspect(product)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ),
          )}
          <div className={styles.paging}>
            {results.length > limit && (
              <button
                type="button"
                className="fair-link"
                onClick={() => setLimit(limit + pageSize)}
              >
                Ver más productos
              </button>
            )}
            <span aria-live="polite">
              Mostrando {Math.min(results.length, limit)} de {results.length}
            </span>
            <a href="#filtros">Volver a los filtros ↑</a>
          </div>
        </>
      )}
      {selectedItem && (
        <ProductSheet
          item={selectedItem}
          base={catalog.products.find((p) => p.id === selectedItem.id)!}
          close={() => inspect(null)}
        />
      )}
      <MobileCart />
    </div>
  );
}
