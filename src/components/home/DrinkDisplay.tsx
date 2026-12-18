import Image from "next/image";
import styles from "./Hero.module.css";

const cups = [
  { file: "vaso-azul", width: 642, height: 1403, style: styles.blue },
  { file: "vaso-sombrilla", width: 768, height: 1512, style: styles.white },
  { file: "vaso-rojo", width: 819, height: 1512, style: styles.red },
];

export function DrinkDisplay() {
  return (
    <figure className={styles.display}>
      <div className={styles.wheel} aria-hidden="true" />
      <div className={styles.stage} aria-hidden="true" />
      {cups.map(({ file, width, height, style }) => (
        <Image
          key={file}
          src={`/images/${file}.png`}
          alt=""
          width={width}
          height={height}
          className={style}
          loading="eager"
          sizes="(min-width: 1440px) 300px, (min-width: 900px) 22vw, 44vw"
        />
      ))}
      <figcaption className="sr-only">
        Tres bebidas de Tragolandia decoradas con patitos coleccionables.
      </figcaption>
    </figure>
  );
}
