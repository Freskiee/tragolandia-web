import { getCatalog } from "@/lib/catalog";
import { CartProvider } from "@/components/cart/CartProvider";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { site } = await getCatalog();
  return (
    <CartProvider initialMusic={site?.musica} sections={site?.inicio.sections}>
      <Header />
      {children}
      <Footer shop={site?.negocio} sections={site?.inicio.sections} />
    </CartProvider>
  );
}
