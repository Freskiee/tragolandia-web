"use client";
import { HomeLink } from "./HomeLink";
import { MusicPlayer } from "./MusicPlayer";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useRef, useState } from "react";
import { useCart } from "@/hooks/useCart";
import { visibleLinks } from "@/data/navigation";
import styles from "./Header.module.css";

export function Navigation() {
  const { openCart, count, sections, music, song } = useCart();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    if (open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }

  return (
    <nav
      aria-label="Principal"
      className={styles.navigation}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") closeMenu();
      }}
    >
      <button
        ref={toggle}
        type="button"
        aria-controls="navigation-links"
        aria-expanded={open}
        aria-label={open ? "Cerrar navegación" : "Abrir navegación"}
        className={styles.toggle}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d={open ? "M5 5l14 14M19 5 5 19" : "M3 5h18M3 12h18M3 19h18"} />
        </svg>
      </button>
      <div id="navigation-links" className={styles.links} data-open={open}>
        <HomeLink current onClick={() => setOpen(false)}>
          Inicio
        </HomeLink>
        {visibleLinks(sections).map((section) => (
          <Link
            key={section.href}
            aria-current={pathname === section.href ? "page" : undefined}
            href={section.href}
            onClick={() => setOpen(false)}
          >
            {section.label}
          </Link>
        ))}
      </div>
      {music.enabled && (
        <MusicPlayer key={song + ":" + music.volume} onOpen={() => setOpen(false)} />
      )}
      <button
        type="button"
        className={styles.cart}
        aria-haspopup="dialog"
        data-has-items={count > 0 && pathname !== "/checkout"}
        onClick={() => {
          closeMenu();
          openCart();
        }}
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 3h3l2.8 12.2a2 2 0 0 0 2 1.6h8.5M6 6h16l-2.1 7H7.4" />
          <circle cx="10" cy="20.5" r="1" />
          <circle cx="18" cy="20.5" r="1" />
        </svg>
        <span className="max-sm:sr-only">Carrito </span>
        <span className="grid h-5 min-w-5 px-1 place-items-center rounded-full bg-cream text-xs text-night">
          {count}
        </span>
        <span className="sr-only">{count === 1 ? " producto" : " productos"}</span>
      </button>
    </nav>
  );
}
