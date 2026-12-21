import { CatalogBridge } from "@/components/cart/CatalogBridge";
import { getCatalog } from "@/lib/catalog";
import type { Metadata } from "next";
import { Checkout } from "./Checkout";
import styles from "./Checkout.module.css";

export const metadata: Metadata = { title: "Confirma tu pedido", robots: { index: false } };

export default async function CheckoutPage() {
  const catalog = await getCatalog();
  return (
    <main className={styles.page}>
      <CatalogBridge catalog={catalog} />
      <div className={styles.content}>
        <h1 className="fair-title">
          Confirma <span className="text-sun">tu pedido</span>
        </h1>
        <Checkout />
      </div>
    </main>
  );
}
