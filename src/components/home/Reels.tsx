import Image from "next/image";
import type { Product, Reel } from "@/types/menu";
import { AddToCart } from "@/components/cart/AddToCart";
import { VideoPlayer } from "./VideoPlayer";
import styles from "./Reels.module.css";

export function Mamalona({ drink }: { drink?: Product }) {
  if (!drink) return null;
  return (
    <section aria-labelledby="mamalona" className={styles.special}>
      <div className={"shell " + styles.feature}>
        {drink.image && (
          <div className={styles.bottle}>
            <Image
              unoptimized={drink.image.startsWith("/media/files/")}
              src={drink.image}
              fill
              sizes="(min-width: 820px) 260px, 32vw"
              alt={drink.altByPath?.[drink.image] || "La Mamalona preparada con Pacífico"}
            />
          </div>
        )}
        <div className={styles.copy}>
          <p className={styles.kicker}>Especialidad de la casa</p>
          <h2 id="mamalona">{drink.name}</h2>
          <p className={styles.lead}>Caguama preparada</p>
          <p>{drink.ingredients}</p>
          <p className={styles.adults}>Venta exclusiva a mayores de 18 años.</p>
        </div>
        <div className={styles.buy}>
          <AddToCart product={drink} featured />
        </div>
        {drink.preparationVideo && (
          <figure className={styles.prep}>
            <VideoPlayer clip={drink.preparationVideo} />
            <figcaption>{drink.preparationVideo.path?.startsWith("/media/files/") || drink.preparationVideo.id!=="mamalona" ? drink.preparationVideo.title : "Preparación con Miller · Sin sonido"}</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

export function Reels({ products, reels }: { products: Product[]; reels: Reel[] }) {
  const clips: Reel[] = [
    ...products.flatMap((p) =>
      p.preparationVideo && p.id !== "tg-090" ? [p.preparationVideo] : [],
    ),
    ...reels.filter((r) => !products.some((p) => p.preparationVideo?.id === r.id)),
  ];
  if (!clips.length) return null;
  return (
    <section aria-labelledby="reels-title" className={styles.reels}>
      <div className="shell">
        <h2 id="reels-title" className="fair-title">
          Así se vive <span className="text-sun">Tragolandia</span>
        </h2>
        <div className={styles.gallery}>
          {clips.filter((c,i)=>clips.findIndex(x=>x.id===c.id)===i&&!products.some(p=>p.id==="tg-090"&&p.preparationVideo?.id===c.id)).map((clip) => (
            <figure key={clip.id}>
              <VideoPlayer clip={clip} />
              <figcaption>{clip.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
