import { CartProvider } from "@/components/cart/CartProvider";
import { getCatalog } from "@/lib/catalog";
import { Footer } from "@/components/layout/Footer";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Header } from "@/components/layout/Header";
import "./globals.css";

const nunito = localFont({
  src: "./fonts/nunitosans.woff2",
  weight: "500 900",
  variable: "--font-nunito",
});

const alfaSlab = localFont({
  src: "./fonts/alfaslabone.woff2",
  weight: "400",
  variable: "--font-alfa",
});

export const metadata: Metadata = {
  title: {
    default: "Tragolandia | Bebidas para llevar en Querétaro",
    template: "%s | Tragolandia",
  },
  description: "Tragolandia en Querétaro, México. Bebidas PA' TODOS, PA' LLEVAR.",
  applicationName: "Tragolandia",
  openGraph: { type: "website", locale: "es_MX", siteName: "Tragolandia" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { products } = await getCatalog();
  const cartProducts = products.map(
    ({
      id,
      name,
      presentation,
      image,
      priceMXN,
      containsAlcohol,
      variants,
      variantDetails,
      presentations,
      categoryId,
      active,
      availability,
    }) => ({
      id,
      name,
      presentation,
      image,
      priceMXN,
      containsAlcohol,
      variants,
      variantDetails,
      presentations,
      categoryId,
      active,
      availability,
    }),
  );
  return (
    <html
      lang="es-MX"
      data-scroll-behavior="smooth"
      className={`${nunito.variable} ${alfaSlab.variable}`}
    >
      <body id="inicio" className="flex min-h-svh flex-col antialiased">
        <CartProvider products={cartProducts}>
          <Header />
          {children}
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
