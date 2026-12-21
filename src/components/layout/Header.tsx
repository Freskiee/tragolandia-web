"use client";
import { useCart } from "@/hooks/useCart";
import { HomeLink } from "./HomeLink";
import Image from "next/image";
import { Navigation } from "./Navigation";
import styles from "./Header.module.css";

export function Brand() {
  const { logo } = useCart();
  return (
    <HomeLink label="Tragolandia, inicio" className={styles.brand}>
      <Image
        src={logo}
        alt="Tragolandia"
        width={1536}
        height={1024}
        sizes="(min-width: 960px) 185px, 145px"
        loading="eager"
      />
    </HomeLink>
  );
}

export function Header() {
  return (
    <header className="relative z-10 border-b border-white/10 bg-night">
      <div className="shell flex items-center justify-between gap-4 py-3">
        <Brand />
        <Navigation />
      </div>
    </header>
  );
}
