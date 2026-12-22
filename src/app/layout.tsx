import { siteUrl, preview, description, themeColor } from "@/lib/metadata";
import type { Metadata, Viewport } from "next";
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

export const viewport: Viewport = { themeColor };

export const metadata: Metadata = {
  title: {
    default: "Tragolandia | Bebidas para llevar en Querétaro",
    template: "%s | Tragolandia",
  },
  metadataBase: siteUrl,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/brand/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "Tragolandia", statusBarStyle: "default" },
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
