import { alcoholLabel } from "@/lib/cart";
import { MobileCard } from "./MobileMenu";
import { AddToCart } from "@/components/cart/AddToCart";
import Image from "next/image";
import Link from "next/link";
import type { MenuItem } from "@/lib/filter-menu";
import styles from "./Catalog.module.css";

export function ProductCard({ product, open }: { product: MenuItem; open: () => void }) {
  const { name, image, description, ingredients, availability, presentation } = product;
  const alcohol = alcoholLabel(product);
  const unavailable = availability === "unavailable";
  return (
    <article
      aria-labelledby={product.slug}
      className={styles.product}
      data-season={product.season}
      data-category={product.categoryId}
      data-available={availability === "available"}
    >
      <MobileCard product={product} open={open} />
      {image && (
        <div className={styles.photo}>
          <Image
            unoptimized={image.startsWith("/media/files/")}
            src={image}
            alt={product.altByPath?.[image] || name}
            fill
            sizes="(max-width: 599px) 32vw, 210px"
          />
        </div>
      )}
      <div className={styles.info}>
        <div className={styles.labels}>
          {alcohol && <span data-alcohol={product.containsAlcohol}>{alcohol}</span>}
          <span>
            {product.presentations.length
              ? "Elige tu presentación"
              : (presentation ?? "Presentación pendiente")}
          </span>
        </div>
        <h2 id={product.slug}>{name}</h2>
        {product.season && (
          <p className={styles.season}>
            {product.season === "navidad"
              ? "Solo en Navidad"
              : product.season === "mojitos"
                ? "De temporada · Todo el año"
                : "De temporada"}
          </p>
        )}
        {description && description !== ingredients && !product.presentations.length && (
          <p className={styles.description}>{description}</p>
        )}
        {ingredients ? (
          <details className={styles.ingredients}>
            <summary>Ingredientes</summary>
            <p>{ingredients}</p>
            {product.ingredientsPending && (
              <small>Falta confirmar el resto de la preparación.</small>
            )}
          </details>
        ) : (
          <p className={styles.pending}>Ingredientes pendientes de confirmar</p>
        )}
        {product.preparationVideo && (
          <Link href={"/#video-" + product.preparationVideo.id} className={styles.videoLink}>
            Ver preparación <span aria-hidden="true">↗</span>
          </Link>
        )}
        {!image && <p className={styles.pending}>Foto pendiente</p>}
        {availability !== "available" && (
          <strong className={styles.stock}>
            {unavailable ? "Agotado" : "Disponibilidad por confirmar"}
          </strong>
        )}
      </div>
      <div className={styles.buy}>
        <AddToCart product={product} fixedVariant={product.fixedVariant} />
      </div>
    </article>
  );
}
