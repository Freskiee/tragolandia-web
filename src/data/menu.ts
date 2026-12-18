import type { Catalog, Product } from "@/types/menu";

// Carta Tragolandia_Docs/Menu · IMG_1455 a IMG_1459.
// Los códigos son permanentes y no dependen del orden ni del nombre comercial.
const categories: Catalog["categories"] = [
  {
    id: "micheladas",
    title: "Micheladas",
    subtitle: "También cervezas",
    image: "/images/inicio/michelada.webp",
  },
  {
    id: "mojitos",
    title: "Mojitos",
    subtitle: "Clásicos y de temporada",
    image: "/images/inicio/mojito.webp",
  },
  {
    id: "cocteles",
    title: "Cócteles",
    subtitle: "De la casa",
    image: "/images/inicio/coctel.webp",
  },
  {
    id: "colores",
    title: "Colores",
    subtitle: "También Jolly Rancher Sour",
    image: "/images/inicio/gomitas.webp",
  },
  {
    id: "destilados",
    title: "Destilados",
    subtitle: "Cuba Libre, whisky y más",
    image: null,
  },
  {
    id: "especialidades",
    title: "Especialidades",
    subtitle: "De Tragolandia",
    image: "/images/menu/bubalo-extreme.webp",
  },
  {
    id: "temporada",
    title: "Bebidas de temporada",
    subtitle: "Mojitos y especiales",
    image: "/images/menu/ponche-de-frutas.webp",
  },
  {
    id: "sin-alcohol",
    title: "Sin alcohol",
    subtitle: "Incluye sodas italianas",
    image: "/images/inicio/panditas.webp",
  },
  {
    id: "botanas",
    title: "Botanas",
    subtitle: "Papas Locas y Palomitas",
    image: "/images/inicio/papas.webp",
  },
  {
    id: "helados",
    title: "Helados",
    subtitle: "De máquina",
    image: "/images/menu/helado-maquina.webp",
  },
];
// Las campañas se pueden pausar sin borrar recetas ni cambiar identificadores.
const seasons: Catalog["seasons"] = [
  { id: "navidad", title: "Navidad", active: true },
  { id: "mojitos", title: "Mojitos de temporada", active: true },
];
type Series = Pick<Product, "categoryId" | "group" | "presentation" | "containsAlcohol"> & {
  season?: string;
  subcategory?: Product["subcategory"];
  relatedCategories?: string[];
  availability?: Product["availability"];
};
type Entry = Pick<Product, "id" | "slug" | "name" | "priceMXN" | "description"> &
  Partial<
    Pick<
      Product,
      | "variants"
      | "subcategory"
      | "preparationVideo"
      | "featured"
      | "availability"
      | "image"
      | "presentation"
      | "season"
      | "active"
      | "ingredients"
      | "ingredientsPending"
      | "presentations"
      | "relatedCategories"
    >
  >;

function series(defaults: Series, entries: Entry[]): Product[] {
  return entries.map((entry) => ({
    relatedCategories: [],
    variants: [],
    featured: false,
    active: true,
    season: null,
    presentations: [],
    ingredientsPending: entry.ingredients === null,
    ingredients: entry.ingredients === undefined ? entry.description : entry.ingredients,
    availability: "available",
    image: null,
    ...defaults,
    ...entry,
  }));
}

const micheladas = series(
  {
    categoryId: "micheladas",
    group: "Micheladas",
    presentation: "1 L",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-001",
      slug: "michelada-de-mango",
      name: "Michelada de mango",
      priceMXN: 125,
      description: "Cerveza a elegir. Mango, Miguelito de mango y gomitas.",
    },
    {
      id: "tg-002",
      slug: "michelada-de-tamarindo",
      name: "Michelada de tamarindo",
      priceMXN: 125,
      description: "Cerveza a elegir. Tamarindo, Miguelito y brocheta de tamarindo.",
    },
    {
      id: "tg-003",
      slug: "michelada-callejera",
      name: "Michelada callejera",
      priceMXN: 125,
      description: "Cerveza a elegir. Chamoy y tamarindo.",
    },
    {
      id: "tg-004",
      slug: "michelada-de-mora-azul",
      name: "Michelada de mora azul",
      priceMXN: 125,
      description: "Cerveza a elegir. Mora azul, Miguelito y gomitas.",
    },
    {
      id: "tg-005",
      slug: "michelada-de-sandia",
      name: "Michelada de sandía",
      priceMXN: 125,
      description: "Cerveza a elegir. Sandía, Miguelito y gomitas.",
    },
    {
      id: "tg-006",
      slug: "michelada-de-fresa",
      name: "Michelada de fresa",
      priceMXN: 125,
      description: "Cerveza a elegir. Fresa, Miguelito y gomitas.",
    },
    {
      id: "tg-007",
      slug: "michelada-de-uva",
      name: "Michelada de uva",
      priceMXN: 125,
      description: "Cerveza a elegir. Uva, Miguelito y gomitas.",
    },
    {
      id: "tg-008",
      slug: "michelada-de-manzana-verde",
      name: "Michelada de manzana verde",
      priceMXN: 125,
      description: "Cerveza a elegir. Manzana verde, Miguelito de limón y gomitas.",
    },
    {
      id: "tg-009",
      slug: "michelada-tradicional",
      name: "Michelada tradicional",
      priceMXN: 115,
      description: "Cerveza a elegir. Limón y sal.",
    },
    {
      id: "tg-010",
      slug: "michelada-cubana",
      name: "Michelada cubana",
      priceMXN: 125,
      description: "Cerveza a elegir. Salsas negras, Tajín y naranja.",
    },
    {
      id: "tg-011",
      slug: "michelada-de-clamato",
      name: "Michelada de Clamato",
      priceMXN: 135,
      description: "Cerveza a elegir. Clamato, limón, salsas y Tajín.",
    },
  ],
);

const cervezas = series(
  {
    categoryId: "micheladas",
    group: "Cervezas",
    presentation: "473 ml",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-012",
      slug: "cervezas-clasicas",
      name: "Cervezas clásicas",
      priceMXN: 60,
      description: "Elige una cerveza de la selección clásica.",
      ingredients: null,
      variants: ["Corona", "Victoria", "Corona Light", "Tecate Light", "Indio", "Tecate"],
    },
    {
      id: "tg-013",
      slug: "cervezas-premium",
      name: "Cervezas premium",
      priceMXN: 70,
      description: "Elige una cerveza de la selección premium.",
      ingredients: null,
      variants: [
        "Heineken",
        "Modelo Especial",
        "Negra Modelo",
        "Ultra",
        "XX Ámbar",
        "XX Lager",
      ],
    },
  ],
);

const mojitos = series(
  { categoryId: "mojitos", group: "Mojitos", presentation: "1 L", containsAlcohol: true },
  [
    {
      id: "tg-014",
      slug: "mojito-original",
      name: "Mojito original",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Azúcar y jarabe de mojito.",
    },
    {
      id: "tg-015",
      slug: "mojito-de-frutos-rojos",
      name: "Mojito de frutos rojos",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Frutos rojos naturales y su concentrado.",
    },
    {
      id: "tg-016",
      slug: "mojito-de-mango",
      name: "Mojito de mango",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Mango natural y su concentrado.",
    },
    {
      id: "tg-017",
      slug: "mojito-de-fresa",
      name: "Mojito de fresa",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Fresa natural y su concentrado.",
    },
    {
      id: "tg-018",
      slug: "mojito-de-pepino-limon",
      name: "Mojito de pepino-limón",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de pepino-limón y pepino.",
    },
    {
      id: "tg-019",
      slug: "mojito-de-maracuya",
      name: "Mojito de maracuyá",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de maracuyá.",
    },
    {
      id: "tg-020",
      slug: "mojito-de-pitaya",
      name: "Mojito de pitaya",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de pitaya.",
    },
    {
      id: "tg-021",
      slug: "mojito-de-mora-azul",
      name: "Mojito de mora azul",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Concentrado y moras azules naturales.",
    },
    {
      id: "tg-022",
      slug: "mojito-de-pina",
      name: "Mojito de piña",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Piña natural y su concentrado.",
    },
    {
      id: "tg-023",
      slug: "mojito-de-cereza",
      name: "Mojito de cereza",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Cerezas naturales y su concentrado.",
      image: "/images/inicio/cereza.webp",
    },
    {
      id: "tg-024",
      slug: "mojito-de-grosella",
      name: "Mojito de grosella",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Jarabe de grosella.",
    },
    {
      id: "tg-025",
      slug: "mojito-de-guayaba",
      name: "Mojito de guayaba",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Guayaba natural y su concentrado.",
    },
    {
      id: "tg-026",
      slug: "mojito-de-lichi",
      name: "Mojito de lichi",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de lichi.",
    },
    {
      id: "tg-027",
      slug: "mojito-de-guanabana",
      name: "Mojito de guanábana",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de guanábana.",
    },
    {
      id: "tg-028",
      slug: "mojito-de-sandia",
      name: "Mojito de sandía",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena, agua mineral, sandía natural y su concentrado.",
      image: "/images/inicio/sandia.webp",
      featured: true,
    },
    {
      id: "tg-029",
      slug: "mojito-de-jamaica",
      name: "Mojito de jamaica",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de jamaica y azúcar.",
    },
    {
      id: "tg-030",
      slug: "mojito-de-yakult",
      name: "Mojito de Yakult",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Yakult.",
      image: "/images/inicio/mojito.webp",
    },
    {
      id: "tg-031",
      slug: "mojito-de-coco",
      name: "Mojito de coco",
      priceMXN: 150,
      description:
        "Ron blanco, limón, hierbabuena, agua mineral, crema de coco Calahua y coco rallado.",
      image: "/images/inicio/mojito-coco.webp",
      featured: true,
    },
    {
      id: "tg-032",
      slug: "mojito-de-tamarindo",
      name: "Mojito de tamarindo",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de tamarindo.",
    },
    {
      id: "tg-033",
      slug: "mojito-de-kiwi",
      name: "Mojito de kiwi",
      priceMXN: 150,
      description: "Ron blanco, limón, hierbabuena y agua mineral. Concentrado de kiwi.",
    },
  ],
);

// Las tres versiones sin alcohol están documentadas en la página 5.
// La fruta de temporada cambia la preparación, no la venta durante el año.
const temporada = series(
  {
    categoryId: "mojitos",
    group: "Mojitos de temporada",
    presentation: "1 L",
    containsAlcohol: true,
    season: "mojitos",
    relatedCategories: ["temporada"],
  },
  [
    {
      id: "tg-034",
      slug: "mojito-de-granada",
      name: "Mojito de granada",
      priceMXN: 160,
      description:
        "Ron blanco, limón, hierbabuena, agua mineral y concentrado de granada. Semillas de granada en temporada.",
    },
    {
      id: "tg-035",
      slug: "mojito-de-mandarina",
      name: "Mojito de mandarina",
      priceMXN: 160,
      description:
        "Ron blanco, limón, hierbabuena, agua mineral y concentrado de mandarina. Gajos de mandarina en temporada.",
    },
    {
      id: "tg-036",
      slug: "mojito-de-ponche-de-frutas",
      name: "Mojito de ponche de frutas",
      priceMXN: 160,
      description: "Ron blanco, hierbabuena, limón, guayaba machacada y ponche de frutas.",
      image: "/images/menu/ponche-de-frutas.webp",
    },
  ],
);
const temporadaSinAlcohol = series(
  {
    categoryId: "sin-alcohol",
    group: "Mojitos de temporada",
    presentation: "1 L",
    containsAlcohol: false,
    season: "mojitos",
    subcategory: "temporada",
  },
  [
    {
      id: "tg-034-sa",
      slug: "mojito-de-granada-sin-alcohol",
      name: "Mojito de granada",
      priceMXN: 140,
      description:
        "Limón, hierbabuena, agua mineral y concentrado de granada. Semillas de granada en temporada.",
    },
    {
      id: "tg-035-sa",
      slug: "mojito-de-mandarina-sin-alcohol",
      name: "Mojito de mandarina",
      priceMXN: 140,
      description:
        "Limón, hierbabuena, agua mineral y concentrado de mandarina. Gajos de mandarina en temporada.",
    },
    {
      id: "tg-036-sa",
      slug: "mojito-de-ponche-de-frutas-sin-alcohol",
      name: "Mojito de ponche de frutas",
      priceMXN: 140,
      description: "Hierbabuena, limón, guayaba machacada y ponche de frutas.",
      image: "/images/menu/ponche-de-frutas.webp",
    },
  ],
);
const cocteles = series(
  {
    categoryId: "cocteles",
    group: "Cócteles de la casa",
    presentation: "1 L",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-037",
      slug: "diablo",
      name: "Diablo",
      priceMXN: 160,
      description: "Tequila y vino tinto.",
    },
    {
      id: "tg-038",
      slug: "chaqueta",
      name: "Chaqueta",
      priceMXN: 160,
      description: "Mezcal, licor de coco, piña y granadina.",
      image: "/images/inicio/coctel.webp",
    },
    {
      id: "tg-039",
      slug: "coscorron",
      name: "Coscorrón",
      preparationVideo: { id: "coscorron", title: "Así preparamos el Coscorrón" },
      priceMXN: 160,
      description: "Cóctel de coco con mazapán.",
      ingredients: "Ron de coco, ron blanco, leche deslactosada, crema de coco y mazapán.",
      image: "/images/menu/coscorron-coco.webp",
    },
    {
      id: "tg-040",
      slug: "pepa-rosada",
      name: "Pepa Rosada",
      priceMXN: 160,
      description: "Ron blanco, leche evaporada, cerezas y canela.",
    },
    {
      id: "tg-041",
      slug: "conga",
      name: "Conga",
      priceMXN: 160,
      description: "Malibú, piña, naranja y granadina.",
    },
    {
      id: "tg-042",
      slug: "paloma-fresa",
      name: "Paloma Fresa",
      priceMXN: 160,
      description: "Tequila, Squirt y fresas. Chamoy y Tajín.",
    },
    {
      id: "tg-043",
      slug: "paloma-mango",
      name: "Paloma Mango",
      priceMXN: 160,
      description: "Tequila, Squirt y mango. Chamoy y Tajín.",
    },
    {
      id: "tg-044",
      slug: "sugar-daddy",
      name: "Sugar Daddy",
      priceMXN: 160,
      description: "Ron, whisky, tequila, ginebra y arándano.",
    },
    {
      id: "tg-045",
      slug: "margarita-frozen",
      name: "Margarita Frozen",
      priceMXN: 165,
      description: "Tequila y triple sec. Mango, fresa o tamarindo.",
      variants: ["Mango", "Fresa", "Tamarindo"],
    },
    {
      id: "tg-046",
      slug: "whisky-summer",
      name: "Whisky Summer",
      priceMXN: 165,
      description: "Whisky, limón, agua mineral y naranja.",
    },
    {
      id: "tg-047",
      slug: "gin-frutos-rojos",
      name: "Gin Frutos Rojos",
      priceMXN: 165,
      description: "Ginebra, tónica y frutos rojos.",
    },
    {
      id: "tg-048",
      slug: "gin-mango",
      name: "Gin Mango",
      priceMXN: 165,
      description: "Ginebra, tónica y mango.",
    },
    {
      id: "tg-049",
      slug: "paloma-tradicional",
      name: "Paloma Tradicional",
      priceMXN: 160,
      description: "Tequila, limón y Squirt.",
    },
    {
      id: "tg-050",
      slug: "cantarito",
      name: "Cantarito",
      priceMXN: 160,
      description: "Tequila, toronja, naranja y Squirt.",
    },
    {
      id: "tg-051",
      slug: "mezcalina-maracuya",
      name: "Mezcalina Maracuyá",
      priceMXN: 160,
      description: "Mezcal, maracuyá y naranja. Chamoy y Tajín.",
    },
    {
      id: "tg-052",
      slug: "mezcalina-tamarindo",
      name: "Mezcalina Tamarindo",
      priceMXN: 160,
      description: "Mezcal, tamarindo y naranja. Chamoy y Tajín.",
    },
    {
      id: "tg-053",
      slug: "mezcalina-jamaica",
      name: "Mezcalina Jamaica",
      priceMXN: 160,
      description: "Mezcal, jamaica y naranja. Chamoy y Tajín.",
    },
  ],
);

const destilados = series(
  { categoryId: "destilados", group: "Destilados", presentation: null, containsAlcohol: true },
  [
    {
      id: "tg-054",
      slug: "cuba-libre",
      name: "Cuba Libre",
      priceMXN: 150,
      description: "Ron.",
      ingredientsPending: true,
    },
    {
      id: "tg-055",
      slug: "desarmador",
      name: "Desarmador",
      priceMXN: 150,
      description: "Vodka.",
      ingredientsPending: true,
    },
    {
      id: "tg-056",
      slug: "paris-de-noche",
      name: "París de Noche",
      priceMXN: 165,
      description: "Brandy.",
      ingredientsPending: true,
    },
    {
      id: "tg-057",
      slug: "whisky-soda",
      name: "Whisky-Soda",
      priceMXN: 165,
      description: "Whisky con soda.",
    },
    {
      id: "tg-058",
      slug: "whisky-boost",
      name: "Whisky-Boost",
      priceMXN: 180,
      description: "Whisky con energizante.",
    },
  ],
);

const colores = series(
  { categoryId: "colores", group: "Colores", presentation: "1 L", containsAlcohol: true },
  [
    {
      id: "tg-059",
      slug: "azulito",
      name: "Azulito",
      priceMXN: 130,
      description:
        "Vodka, mora azul y cereza con bebida energética, agua mineral, naranja y gomitas.",
      image: "/images/inicio/azulito.webp",
      featured: true,
    },
    {
      id: "tg-060",
      slug: "rojo",
      name: "Rojo",
      priceMXN: 130,
      description:
        "Vodka de frambuesa y frutos rojos. Con bebida energética, agua mineral, naranja y gomitas.",
    },
    {
      id: "tg-061",
      slug: "morado",
      name: "Morado",
      priceMXN: 130,
      description:
        "Vodka y jugo de uva. Con bebida energética, agua mineral, naranja y gomitas.",
    },
    {
      id: "tg-062",
      slug: "amarillo",
      name: "Amarillo",
      priceMXN: 130,
      description:
        "Ron de mango y mango natural. Con bebida energética, agua mineral, naranja y gomitas.",
    },
    {
      id: "tg-063",
      slug: "rosa",
      name: "Rosa",
      priceMXN: 130,
      description:
        "Ron de frambuesa y fresas. Con bebida energética, agua mineral, naranja y gomitas.",
    },
    {
      id: "tg-064",
      slug: "verde",
      name: "Verde",
      priceMXN: 130,
      description:
        "Ron de limón y limón fresco. Con bebida energética, agua mineral, naranja y gomitas.",
    },
  ],
);

const sour = series(
  {
    categoryId: "colores",
    group: "Jolly Rancher Sour",
    presentation: "1 L",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-065",
      slug: "jolly-rancher-sour-cereza",
      name: "Jolly Rancher Sour · Cereza",
      priceMXN: 140,
      description:
        "Cereza dulce con un toque ácido. Ron blanco, agua mineral y brocheta de gomitas.",
    },
    {
      id: "tg-066",
      slug: "jolly-rancher-sour-mora-azul",
      name: "Jolly Rancher Sour · Mora azul",
      priceMXN: 140,
      description:
        "Mora azul con un toque frutal. Ron blanco, agua mineral y brocheta de gomitas.",
    },
    {
      id: "tg-067",
      slug: "jolly-rancher-sour-misterioso",
      name: "Jolly Rancher Sour · Misterioso",
      image: "/images/menu/jolly-misterioso.webp",
      priceMXN: 140,
      description:
        "Mezcla sorpresa de sabores frutales. Ron blanco, agua mineral y brocheta de gomitas.",
    },
    {
      id: "tg-068",
      slug: "jolly-rancher-sour-manzana-verde",
      name: "Jolly Rancher Sour · Manzana verde",
      priceMXN: 140,
      description:
        "Manzana verde de sabor ácido. Ron blanco, agua mineral y brocheta de gomitas.",
    },
    {
      id: "tg-069",
      slug: "jolly-rancher-sour-uva",
      name: "Jolly Rancher Sour · Uva",
      priceMXN: 140,
      description:
        "Uva dulce con un toque ácido. Ron blanco, agua mineral y brocheta de gomitas.",
    },
    {
      id: "tg-070",
      slug: "jolly-rancher-sour-sandia",
      name: "Jolly Rancher Sour · Sandía",
      priceMXN: 140,
      description:
        "Sandía de sabor dulce y fresco. Ron blanco, agua mineral y brocheta de gomitas.",
    },
  ],
);

const especiales = series(
  {
    categoryId: "especialidades",
    group: "Especialidades",
    presentation: "1 L",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-071",
      slug: "bubalo-extreme",
      name: "Bubalo Extreme",
      image: "/images/menu/bubalo-extreme.webp",
      priceMXN: 150,
      description: "Vodka, jarabe de Bubalo y chicle.",
    },
    {
      id: "tg-072",
      slug: "chicle",
      name: "Chicle",
      priceMXN: 150,
      description: "Vodka, jarabe de chicle y gomitas.",
    },
    {
      id: "tg-073",
      slug: "mazapan",
      name: "Mazapán",
      image: "/images/menu/mazapan-vaso.webp",
      priceMXN: 150,
      description: "Mazapán, ron blanco y leche deslactosada.",
    },
  ],
);

// Solo los sabores declarados en la carta comparten nombre y foto, nunca receta ni precio.
const equivalentDrinks = new Map(
  [...colores, ...mojitos, ...sour, ...especiales].map(({ name, slug, image }) => [
    name,
    { name, slug: slug + "-sin-alcohol", image },
  ]),
);
function withFlavorPhotos(product: Product): Product {
  const variantDetails = Object.fromEntries(
    product.variants.map((variant) => {
      const name =
        product.subcategory === "mojitos"
          ? variant === "original"
            ? "Mojito original"
            : "Mojito de " + variant
          : product.subcategory === "jolly"
            ? "Jolly Rancher Sour · " + variant
            : variant;
      return [
        variant,
        equivalentDrinks.get(name) ?? {
          name,
          slug: product.slug + "-" + encodeURIComponent(variant),
          image: null,
        },
      ];
    }),
  );
  return { ...product, variantDetails };
}
const favoritosSinAlcohol = series(
  {
    categoryId: "sin-alcohol",
    group: "Tus favoritos sin alcohol",
    presentation: "1 L",
    containsAlcohol: false,
  },
  [
    {
      id: "tg-074",
      slug: "colores-sin-alcohol",
      name: "Colores",
      priceMXN: 110,
      description: "Elige tu sabor.",
      ingredients: null,
      subcategory: "colores",
      variants: ["Azulito", "Rojo", "Morado", "Amarillo", "Rosa", "Verde"],
    },
    {
      id: "tg-075",
      slug: "mojitos-sin-alcohol",
      name: "Mojitos",
      priceMXN: 130,
      description: "Elige tu sabor.",
      ingredients: null,
      subcategory: "mojitos",
      variants: [
        "original",
        "frutos rojos",
        "mango",
        "fresa",
        "pepino-limón",
        "maracuyá",
        "pitaya",
        "mora azul",
        "piña",
        "cereza",
        "grosella",
        "guayaba",
        "lichi",
        "guanábana",
        "sandía",
        "jamaica",
        "Yakult",
        "coco",
        "tamarindo",
        "kiwi",
      ],
    },
    {
      id: "tg-077",
      slug: "jolly-rancher-sour-sin-alcohol",
      name: "Jolly Rancher Sour",
      priceMXN: 120,
      description: "Elige tu sabor.",
      ingredients: null,
      subcategory: "jolly",
      variants: ["Cereza", "Mora azul", "Misterioso", "Manzana verde", "Uva", "Sandía"],
    },
    {
      id: "tg-078",
      slug: "especiales-sin-alcohol",
      name: "Especiales",
      priceMXN: 130,
      description: "Elige tu sabor.",
      ingredients: null,
      subcategory: "especialidades",
      variants: ["Bubalo Extreme", "Chicle", "Mazapán"],
    },
  ],
).map(withFlavorPhotos);

const sinAlcohol = series(
  {
    categoryId: "sin-alcohol",
    group: "Más bebidas sin alcohol",
    subcategory: "otras",
    presentation: "1 L",
    containsAlcohol: false,
  },
  [
    {
      id: "tg-079",
      slug: "panditas",
      name: "Panditas",
      priceMXN: 80,
      description: "Yakult, refresco de lima-limón, gomitas Panditas y escarchado de sabores.",
      presentation: "½ L",
      image: "/images/inicio/panditas.webp",
    },
    {
      id: "tg-080",
      slug: "sodas-italianas",
      subcategory: "sodas-italianas",
      name: "Sodas italianas",
      priceMXN: 120,
      description: "Perlas explosivas de mora, fresa o lichi.",
      ingredientsPending: true,
      variants: ["Mora", "Fresa", "Lichi"],
    },
    {
      id: "tg-081",
      slug: "naranjada",
      name: "Naranjada",
      priceMXN: 90,
      description: "Natural o mineral.",
      ingredients: null,
      variants: ["Natural", "Mineral"],
    },
    {
      id: "tg-082",
      slug: "limonada",
      name: "Limonada",
      priceMXN: 90,
      description: "Natural o mineral.",
      ingredients: null,
      variants: ["Natural", "Mineral"],
    },
    {
      id: "tg-083",
      slug: "agua-mineral-preparada",
      name: "Agua mineral preparada",
      priceMXN: 75,
      description: "Agua mineral, sal y limón.",
      presentation: "½ L",
    },
    {
      id: "tg-084",
      slug: "sangria-preparada",
      name: "Sangría preparada",
      priceMXN: 75,
      description: "Salsa, limón y Tajín.",
      presentation: "½ L",
    },
  ],
);

const botanas = series(
  { categoryId: "botanas", group: "Botanas", presentation: null, containsAlcohol: false },
  [
    {
      id: "tg-091",
      slug: "palomitas",
      name: "Palomitas",
      priceMXN: 20,
      description: "",
      ingredients: null,
    },
    {
      id: "tg-085",
      slug: "papas-locas",
      name: "Papas Locas",
      priceMXN: 60,
      description: "Papas con salsa, salsas negras, limón, Tajín y cacahuates.",
      image: "/images/inicio/papas.webp",
    },
  ],
);

// Precio, cerveza y nombre publicados en el anuncio de La Mamalona.
const mamalona = series(
  {
    categoryId: "especialidades",
    group: "Especialidades",
    presentation: "Caguama",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-090",
      slug: "la-mamalona",
      name: "La Mamalona",
      image: "/images/menu/caguama.webp",
      preparationVideo: { id: "mamalona", title: "Así preparamos La Mamalona" },
      variants: ["Pacífico", "Miller"],
      description: "Caguama con preparación especial.",
      ingredients: "Cerveza Pacífico o Miller y gomitas.",
      ingredientsPending: true,
      priceMXN: 160,
    },
  ],
);
const formatosHelado = [
  { name: "Sencillo", priceMXN: 25 },
  { name: "Combinado", priceMXN: 30 },
  { name: "Doble", priceMXN: 35 },
  { name: "Doble combinado", priceMXN: 40 },
];
const helados = series(
  { categoryId: "helados", group: "Helados", presentation: null, containsAlcohol: false },
  [
    {
      id: "tg-092",
      slug: "helado-de-maquina",
      name: "Helado de máquina",
      image: "/images/menu/helado-maquina.webp",
      description: "Elige tu presentación.",
      ingredients: null,
      priceMXN: formatosHelado[0].priceMXN,
      presentations: formatosHelado,
    },
  ],
);
const navidad = series(
  {
    categoryId: "temporada",
    group: "Especiales de Navidad",
    season: "navidad",
    presentation: "1 L",
    containsAlcohol: true,
  },
  [
    {
      id: "tg-086",
      slug: "coco-loco-de-santa",
      name: "Coco Loco de Santa",
      description: "Ron blanco, ron de coco, crema de coco, mora azul y jugo de piña.",
      priceMXN: 160,
      image: "/images/menu/coco-loco-de-santa.webp",
    },
    {
      id: "tg-087",
      slug: "pocima-de-navidad",
      name: "Pócima de Navidad",
      description: "Rompope, ron blanco, licor de café y leche.",
      priceMXN: 160,
      image: "/images/menu/pocima-de-navidad.webp",
    },
    {
      id: "tg-088",
      slug: "navidad-encantada",
      name: "Navidad Encantada",
      description: "Chocolate en polvo, Baileys, vodka y leche.",
      priceMXN: 160,
      image: "/images/menu/navidad-encantada.webp",
    },
    {
      id: "tg-089",
      slug: "cafe-de-santa",
      name: "Café de Santa",
      description: "Brandy, licor de café y capuchino en polvo.",
      priceMXN: 160,
      image: "/images/menu/cafe-de-santa.webp",
    },
  ],
);

export const localCatalog: Catalog = {
  categories,
  seasons,
  products: [
    ...colores,
    ...mojitos,
    ...navidad,
    ...temporada,
    ...cocteles,
    ...sinAlcohol,
    ...botanas,
    ...micheladas,
    ...cervezas,
    ...destilados,
    ...sour,
    ...especiales,
    ...mamalona,
    ...helados,
    ...favoritosSinAlcohol,
    ...temporadaSinAlcohol,
  ],
};
