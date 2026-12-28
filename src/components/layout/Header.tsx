"use client";
import { useCart } from "@/hooks/useCart";
import { HomeLink } from "./HomeLink";
import { BrandImage } from "./BrandImage";
import { Navigation } from "./Navigation";
import styles from "./Header.module.css";

export function Brand() {
  const { logo } = useCart();
  return (
    <HomeLink label="Tragolandia, inicio" className={styles.brand}>
      <BrandImage src={logo} sizes="(min-width: 960px) 220px, 155px" />
    </HomeLink>
  );
}

export function Header() {
  return (
    <header data-store-header="" className="relative z-10 border-b border-white/10 bg-night">
      <div className="shell flex items-center justify-between gap-4 py-3">
        <Brand />
        <Navigation />
      </div>
    </header>
  );
}
