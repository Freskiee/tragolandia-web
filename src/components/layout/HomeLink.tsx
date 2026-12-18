"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function HomeLink({
  children,
  className,
  label,
  onClick,
  current,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  onClick?: () => void;
  current?: boolean;
}) {
  const home = usePathname() === "/";
  return (
    <Link
      href="/#inicio"
      className={className}
      aria-label={label}
      aria-current={current && home ? "page" : undefined}
      onClick={onClick}
      onNavigate={(event) => {
        if (!home) return;
        event.preventDefault();
        window.history.replaceState(null, "", "/");
        document.querySelector<HTMLElement>("header a")?.focus({ preventScroll: true });
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      }}
    >
      {children}
    </Link>
  );
}
