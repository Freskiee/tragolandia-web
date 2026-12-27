import { Prize } from "@/components/home/Fair";
import { CatalogBridge } from "@/components/cart/CatalogBridge";
import { publicMetadata } from "@/lib/metadata";
import { CatalogBrowser } from "@/components/menu/CatalogBrowser";
import { getCatalog } from "@/lib/catalog";
import styles from "@/components/menu/Catalog.module.css";

export const generateMetadata = () => publicMetadata(
  "/menu",
  "Menú | Tragolandia",
  "Consulta precios, presentaciones y sabores de Tragolandia en Querétaro. Filtra las bebidas con o sin alcohol.",
);

export default async function MenuPage() {
  // Incluye el filtro de la URL en el HTML inicial.
  const catalog = await getCatalog();
  const promos = catalog.promotions.filter((p) => p.places?.includes("menu"));
  return (
    <main className={styles.page}>
      <CatalogBridge catalog={catalog} />
      <div className={styles.banner}>
        <h1>
          Nuestro <span>menú</span>
        </h1>
      </div>
      {catalog.site && promos.length > 0 && (
        <Prize promotions={promos} business={catalog.site.negocio} />
      )}
      <CatalogBrowser catalog={catalog} />
    </main>
  );
}
