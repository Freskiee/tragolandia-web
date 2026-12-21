import { siteUrl, preview, description } from "@/lib/metadata";
import type { Metadata } from "next";
import localFont from "next/font/local";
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
  metadataBase: siteUrl,
  description,
  robots: preview ? { index: false, follow: false } : undefined,
  applicationName: "Tragolandia",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-MX"
      data-scroll-behavior="smooth"
      className={`${nunito.variable} ${alfaSlab.variable}`}
    >
      <body id="inicio" className="flex min-h-svh flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
