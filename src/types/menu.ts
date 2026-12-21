export type Category = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
};

export type Availability = "available" | "unavailable" | "pending";
export type WindowDates = { starts_at?: string | null; ends_at?: string | null };
export type Season = WindowDates & { id: string; title: string; active: boolean };
export type Promotion = WindowDates & {
  places?: string[];
  video?: string;
  alt?: string;
  id: string;
  title: string;
  description: string;
  terms: string | null;
  season_id: string | null;
  tg_media: { path: string } | null;
};
export type PublicCatalog = Catalog & {
  site?: import("@/lib/site/model").Site;
  subcategories: Record<string, string>;
  promotions: Promotion[];
  reels: Reel[];
  photos: Record<string, string>;
  song: string | null;
  source: "supabase" | "backup";
};
export type Presentation = { name: string; priceMXN: number };

export const alcoholFreeGroups = {
  colores: "Colores",
  mojitos: "Mojitos",
  jolly: "Jolly",
  "sodas-italianas": "Sodas italianas",
  especialidades: "Especialidades",
  temporada: "Bebidas de temporada",
  otras: "Otras bebidas",
} as const;
export type Reel = { id: string; title: string; path?: string; poster?: string };
export type Product = {
  altByPath?: Record<string, string>;
  subcategory?: string;
  variantDetails?: Record<string, { name: string; slug: string; image: string | null }>;
  preparationVideo?: Reel;
  id: string;
  slug: string;
  name: string;
  categoryId: Category["id"];
  relatedCategories: string[];
  group: string;
  description: string;
  ingredients: string | null;
  ingredientsPending: boolean;
  priceMXN: number;
  image: string | null;
  presentation: string | null;
  presentations: Presentation[];
  variants: string[];
  containsAlcohol: boolean;
  availability: Availability;
  featured: boolean;
  season: Season["id"] | null;
  active: boolean;
};

export type Catalog = {
  groupsByCategory?: Record<string, Record<string, string>>;
  freeCategories?: string[];
  subcategories?: Record<string, string>;
  categories: Category[];
  products: Product[];
  seasons: Season[];
};
