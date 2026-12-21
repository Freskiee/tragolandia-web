import { z } from "zod";
import { commerce, shipping, priceOrder } from "@/lib/site/model";
import { readSite } from "@/lib/site/read";
import { itemKey, summarize } from "@/lib/cart";
import { missingChoice, publicRows } from "@/lib/supabase";
import { visibleProduct, validPrice } from "@/lib/catalog-data";
import type { CartProduct } from "@/lib/cart";

type PriceRow = {
  id: string;
  name: string;
  price_mxn: number | null;
  presentation: string | null;
  availability: CartProduct["availability"];
  active: boolean;
  category_id: string;
  tg_categories?: { drink_kind: string | null };
  contains_alcohol: boolean;
  tg_presentations: { name: string; price_mxn: number }[];
  tg_variants: { name: string }[];
};
const fields =
  "id,name,price_mxn,presentation,availability,active,category_id,contains_alcohol,tg_categories!tg_products_category_id_fkey(drink_kind),tg_presentations(name,price_mxn),tg_variants(name)";
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 10000
  )
    return new Response(null, { status: 400, headers });
  const body: unknown = await request.json().catch(() => null);
  const order = z
    .strictObject({
      items: z
        .array(
          z.strictObject({
            productId: z.string(),
            variant: z.string().max(180),
            quantity: z.int().min(1).max(99999),
          }),
        )
        .min(1)
        .max(150),
      delivery: z.boolean(),
    })
    .safeParse(body).data;
  const ids = order?.items.map((i) => i.productId) ?? body;
  if (
    (order && new Set(order.items.map(itemKey)).size !== order.items.length) ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 150 ||
    !ids.every((id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id))
  )
    return new Response(null, { status: 400, headers });
  try {
    // RLS excluye también temporadas vencidas, categorías ocultas y variantes desactivadas.
    const rows = await publicRows<PriceRow[]>(
      "tg_products?select=" + fields + "&id=in.(" + [...new Set(ids)].join(",") + ")",
    );
    const products: CartProduct[] = rows
      .filter((row) =>
        visibleProduct(
          {
            categoryId: row.category_id,
            active: row.active,
            containsAlcohol: row.contains_alcohol,
          },
          row.tg_categories?.drink_kind,
        ),
      )
      .filter((row) => row.price_mxn !== null || row.tg_presentations.length > 0)
      .map((row) => {
        const presentations = row.tg_presentations.map((p) => ({
          name: p.name,
          priceMXN: p.price_mxn,
        }));
        const variants = row.tg_variants.map((v) => v.name);
        const priceMXN = row.price_mxn ?? presentations[0]?.priceMXN;
        const product = {
          id: row.id,
          name: row.name,
          active: row.active,
          categoryId: row.category_id,
          containsAlcohol: row.contains_alcohol,
          priceMXN,
          presentation: row.presentation,
          availability: row.availability,
          presentations,
          variants,
          image: null,
        };
        if (
          !ids.includes(row.id) ||
          !row.name ||
          !validPrice(priceMXN) ||
          !presentations.every((p) => p.name && validPrice(p.priceMXN)) ||
          !variants.every(Boolean)
        )
          throw Error("Invalid quote");
        return product;
      })
      .filter((p) => !missingChoice(p));
    if (order) {
      const policy = commerce(await readSite());
      const now = Date.now();
      const quote = priceOrder(
        summarize(order.items, new Map(products.map((p) => [p.id, p]))),
        policy.offers,
        now,
      );
      return Response.json(
        {
          products,
          policy,
          now,
          total: quote.total,
          deal: quote.deal,
          shipping: shipping(policy.shipping, quote.total, order.delivery),
        },
        { headers },
      );
    }
    return Response.json(products, { headers });
  } catch {
    return Response.json({ error: "unverified" }, { status: 503, headers });
  }
}
