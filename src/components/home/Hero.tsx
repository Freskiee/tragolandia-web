import type {Site} from "@/lib/site/model";
import Link from "next/link";
import { DrinkDisplay } from "./DrinkDisplay";
import styles from "./Hero.module.css";

export function Hero({site}:{site:Site}) {
  return (
    <section className={styles.hero} aria-labelledby="slogan">
      <div className={styles.lights} aria-hidden="true" />
      <div className={`shell ${styles.content}`}>
        <div className={styles.copy}>
          <p className={styles.location}>
            <svg
              width="19"
              height="21"
              viewBox="0 0 20 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M18 9c0 6-8 12-8 12S2 15 2 9a8 8 0 1 1 16 0Z" />
              <circle cx="10" cy="9" r="2.8" />
            </svg>
            Querétaro, México
          </p>
          <h1 id="slogan" className={styles.title}>
            <span className="sr-only">Tragolandia. </span>
            <span className={styles.firstLine}>Bebidas </span>
            <span className={styles.secondLine}>PA&apos; TODOS, </span>
            <span>PA&apos; LLEVAR.</span>
          </h1>
          <Link className={styles.cta} href="/menu">
            Explorar el menú
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </Link>
        </div>
        <DrinkDisplay site={site} />
      </div>
    </section>
  );
}
