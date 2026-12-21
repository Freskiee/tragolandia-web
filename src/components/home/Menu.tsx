import { AddToCart } from "@/components/cart/AddToCart";
import Image from "next/image";
import Link from "next/link";
import type { Category, Product } from "@/types/menu";
import styles from "./Menu.module.css";

export function Menu({ categories }: { categories: Category[] }) {
  return (
    <section id="menu" aria-labelledby="menu-title" className={styles.menu}>
      <div className="shell">
        <h2 id="menu-title" className="fair-title">
          Explora el <span className="text-sun">menú</span>
        </h2>
        <p className="mt-4 text-center text-lg">
          Elige una categoría para ver sabores y precios.
        </p>
        <div className={styles.categories}>
          {categories.map((category) => (
            <Link
              key={category.id}
              data-category={category.id}
              className={styles.category}
              href={"/menu?categoria=" + category.id}
            >
              <span className={styles.portrait}>
                {category.image ? (
                  <Image
                    unoptimized={category.image.startsWith("/media/files/")}
                    src={category.image}
                    alt=""
                    fill
                    sizes="(min-width: 1000px) 185px, (min-width: 520px) 28vw, 42vw"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 64 64"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 12h42l-5 43H16L11 12Zm3 20q8-5 18 0t18 0M24 25l7-7 7 7-7 7zM31 42l7-7 7 7-7 7zM17 49h30" />
                  </svg>
                )}
              </span>
              <span>
                {category.title} <span aria-hidden="true">↗</span>
              </span>
              <span className="mt-1 block text-sm font-semibold text-cream/80">
                {category.subtitle}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedProduct({ drink }: { drink: Product }) {
  return (
    <article className={styles.drink}>
      <div className={styles.productPhoto}>
        {drink.image ? (
          <Image
            unoptimized={drink.image.startsWith("/media/files/")}
            src={drink.image}
            alt={drink.altByPath?.[drink.image] || drink.name}
            fill
            sizes="(min-width: 768px) 260px, 44vw"
          />
        ) : (
          <span>Foto pendiente</span>
        )}
      </div>
      <div className={styles.details}>
        <p className={styles.group}>
          {drink.group} · {drink.presentation ?? "Presentación pendiente"}
        </p>
        <h3>{drink.name}</h3>
        <p>
          <strong>Ingredientes</strong> · {drink.ingredients ?? "Pendientes de confirmar"}
        </p>
        <div className={styles.actions}>
          <AddToCart product={drink} featured />
        </div>
      </div>
    </article>
  );
}

export function Featured({ products }: { products: Product[] }) {
  if (!products.some((p) => p.featured)) return null;
  return (
    <section aria-labelledby="featured-title" className={styles.featured}>
      <div className="shell">
        <h2 className="fair-title" id="featured-title">
          Bebidas <span className="text-cherry">destacadas</span>
        </h2>
        <div className={styles.products}>
          {products
            .filter((drink) => drink.featured)
            .map((drink) => (
              <FeaturedProduct key={drink.id} drink={drink} />
            ))}
        </div>
      </div>
    </section>
  );
}
