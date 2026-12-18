import { business } from "@/data/business";
import { alcoholLabel, pesos, type CartSummary } from "./cart";

export type OrderDetails = {
  name: string;
  comments: string;
} & ({ delivery: false } | { delivery: true; address: string; references: string });

export function whatsappOrder(cart: CartSummary, details: OrderDetails) {
  const message = [
    "¡Hola, Tragolandia! Quiero hacer este pedido.",
    "Nombre: " + details.name,
    "",
    "*Productos*",
    ...cart.lines.map(({ product, variant, quantity, unitPrice, subtotal }) => {
      const title = [product.name, variant, product.presentation, alcoholLabel(product)]
        .filter(Boolean)
        .join(" · ");
      return quantity + " × " + title + " (" + pesos(unitPrice) + " c/u) = " + pesos(subtotal);
    }),
    "*Total de productos (" + cart.count + "): " + pesos(cart.total) + " MXN*",
    "",
    details.delivery ? "Modalidad: servicio a domicilio" : "Modalidad: recoger en sucursal",
    ...(details.delivery
      ? [
          "Dirección: " + details.address,
          ...(details.references ? ["Referencias: " + details.references] : []),
          "Envío pendiente de cotización. No incluido en el total de productos.",
        ]
      : []),
    ...(details.comments ? ["Comentarios: " + details.comments] : []),
    ...(cart.hasAlcohol ? ["Confirmo que soy mayor de 18 años."] : []),
    "",
    "Quedo pendiente de la confirmación de mi pedido. ¡Gracias!",
  ].join("\n");
  return business.whatsapp + "?text=" + encodeURIComponent(message);
}
