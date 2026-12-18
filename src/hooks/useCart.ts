"use client";
import { createContext, useContext } from "react";
import type { CartSummary, CartItem } from "@/lib/cart";
type CartContextValue = CartSummary & {
  ready: boolean;
  openCart: () => void;
  add: (id: string, variant: string) => void;
  decrease: (item: CartItem) => void;
  remove: (item: CartItem) => void;
  clear: () => void;
};
export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("Falta CartProvider");
  return context;
}
