"use client";
import type { Commerce, Music, Home } from "@/lib/site/model";

import { createContext, useContext } from "react";
import type { CartSummary, CartItem, CartProduct } from "@/lib/cart";
export type CartSource = {
  products: CartProduct[];
  online: boolean;
  commerce: Commerce;
  music: Music;
  sections: Home["sections"];
  song: string | null;
  logo: string;
};
type CartContextValue = CartSummary & {
  deal: { id: string; title: string; saving: number };
  ready: boolean;
  online: boolean;
  commerce: Commerce;
  music: Music;
  sections: Home["sections"];
  song: string | null;
  logo: string;
  sync: (source: CartSource) => void;
  accept: () => void;
  verify: (ids: string[], products: CartProduct[], commerce: Commerce, now: number) => void;
  openCart: () => void;
  add: (id: string, variant: string, quantity?: number) => void;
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
