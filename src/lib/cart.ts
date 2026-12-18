import type { Product } from "@/types/menu";

export type CartProduct = Pick<
  Product,
  | "id"
  | "name"
  | "presentation"
  | "variants"
  | "variantDetails"
  | "presentations"
  | "active"
  | "categoryId"
  | "availability"
  | "priceMXN"
  | "containsAlcohol"
  | "image"
>;

export type CartItem = { productId: string; variant: string; quantity: number };
export type CartLine = CartItem & {
  product: CartProduct;
  unitPrice: number;
  subtotal: number;
};
export type CartAction =
  | { type: "restore"; items: CartItem[] }
  | { type: "add"; item: CartItem }
  | { type: "decrease" | "remove"; item: CartItem }
  | { type: "clear" };

export const storageKey = "tragolandia.cart.v1";
const currency = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
});
export function pesos(amount: number) {
  return currency.format(amount);
}

export function itemKey({ productId, variant }: CartItem) {
  return JSON.stringify([productId, variant]);
}
export function unitPrice(
  product: Pick<CartProduct, "presentations" | "priceMXN">,
  variant: string,
) {
  return (
    product.presentations.find((option) => option.name === variant)?.priceMXN ??
    product.priceMXN
  );
}
export function alcoholLabel(product: Pick<CartProduct, "categoryId" | "containsAlcohol">) {
  if (["helados", "botanas"].includes(product.categoryId)) return "";
  return product.containsAlcohol ? "Con alcohol" : "Sin alcohol";
}
export function canAdd(
  product: CartProduct | undefined,
  variant: string,
): product is CartProduct {
  return (
    product?.active === true &&
    product.availability === "available" &&
    (product.presentations.length
      ? product.presentations.some((option) => option.name === variant)
      : product.variants.length
        ? product.variants.includes(variant)
        : variant === "")
  );
}

export function cartReducer(items: CartItem[] | null, action: CartAction): CartItem[] {
  if (action.type === "restore") return action.items;
  if (!items || action.type === "clear") return [];
  const key = itemKey(action.item);
  const current = items.find((item) => itemKey(item) === key);
  if (!current) return action.type === "add" ? [...items, action.item] : items;
  if (action.type === "remove") return items.filter((item) => item !== current);
  const quantity = current.quantity + (action.type === "add" ? action.item.quantity : -1);
  if (quantity < 1 || !Number.isSafeInteger(quantity)) return items;
  return items.map((item) => (item === current ? { ...item, quantity } : item));
}

// Solo recuperamos la selección. Precio, disponibilidad y alcohol vienen del catálogo vigente.
export function restoreCart(raw: string | null, products: Map<string, CartProduct>) {
  const items: CartItem[] = [];
  if (!raw) return items;
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return items;
  }
  if (!Array.isArray(stored)) return items;
  for (const entry of stored) {
    if (!entry || typeof entry !== "object") continue;
    const { productId, quantity } = entry;
    // Compatibilidad con selecciones guardadas antes del cambio de nombre comercial.
    const variant =
      productId === "tg-090" && entry.variant === ""
        ? "Pacífico"
        : productId === "tg-078" && entry.variant === "Bubalo"
          ? "Bubalo Extreme"
          : entry.variant;
    if (
      typeof productId !== "string" ||
      typeof variant !== "string" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    )
      continue;
    const product = products.get(productId);
    if (
      !canAdd(product, variant) ||
      !Number.isSafeInteger(unitPrice(product, variant) * quantity)
    )
      continue;
    const duplicate = items.find(
      (item) => item.productId === productId && item.variant === variant,
    );
    if (!duplicate) items.push({ productId, variant, quantity });
    else if (
      Number.isSafeInteger((duplicate.quantity + quantity) * unitPrice(product, variant))
    )
      duplicate.quantity += quantity;
  }
  return items;
}

export function summarize(items: CartItem[], products: Map<string, CartProduct>) {
  const lines: CartLine[] = [];
  let total = 0,
    count = 0;
  for (const item of items) {
    const product = products.get(item.productId);
    if (!canAdd(product, item.variant)) continue;
    const price = unitPrice(product, item.variant);
    const subtotal = price * item.quantity;
    const flavor = product.variantDetails?.[item.variant];
    lines.push({
      ...item,
      product: flavor ? { ...product, image: flavor.image } : product,
      unitPrice: price,
      subtotal,
    });
    total += subtotal;
    count += item.quantity;
  }
  return {
    lines,
    total,
    count,
    hasAlcohol: lines.some((line) => line.product.containsAlcohol),
  };
}
export type CartSummary = ReturnType<typeof summarize>;
