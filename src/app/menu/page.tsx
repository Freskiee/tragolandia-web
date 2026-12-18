import type { Metadata } from "next";
import { connection } from "next/server";
import { CatalogBrowser } from "@/components/menu/CatalogBrowser";
import { getCatalog } from "@/lib/catalog";
import styles from "@/components/menu/Catalog.module.css";

export const metadata: Metadata = {
  title: "Menú",
  description:
    "Consulta precios, presentaciones y sabores de Tragolandia en Querétaro. Filtra las bebidas con o sin alcohol.",
};

export default async function MenuPage() {
  // Incluye el filtro de la URL en el HTML inicial.
  await connection();
  const catalog = await getCatalog();
  return (
    <main className={styles.page}>
      <div className={styles.banner}>
        <h1>
          Nuestro <span>menú</span>
        </h1>
      </div>
      <CatalogBrowser catalog={catalog} />
    </main>
  );
}
