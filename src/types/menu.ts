export type Category = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
};

export type Availability = "available" | "unavailable" | "pending";
export type Season = { id: string; title: string; active: boolean };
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
export type Reel = { id: string; title: string };
export type Product = {
  subcategory?: keyof typeof alcoholFreeGroups;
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

export type Catalog = { categories: Category[]; products: Product[]; seasons: Season[] };
