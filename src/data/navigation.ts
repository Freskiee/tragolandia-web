import type { NavigationLink } from "@/types/navigation";

export const navigation: NavigationLink[] = [
  { href: "/menu", label: "Menú" },
  { href: "/#promociones", label: "Promociones" },
  { href: "/#eventos", label: "Eventos" },
  { href: "/#ubicacion", label: "Ubicación" },
];

export function visibleLinks(sections: import("@/lib/site/model").Home["sections"]) {
  const anchor: Record<string, string> = {
    "/#promociones": "promos",
    "/#eventos": "events",
    "/#ubicacion": "venue",
  };
  return navigation.filter((n) => !sections.some((x) => !x.show && x.key === anchor[n.href]));
}
