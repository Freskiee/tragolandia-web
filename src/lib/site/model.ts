import type { CartLine } from "@/lib/cart";
export const sectionNames = {
  multimedia: "Multimedia",
  promociones: "Promociones",
  inicio: "Portada",
  negocio: "Negocio",
  servicio: "Entregas",
  musica: "Música",
};
export type Section = keyof typeof sectionNames;
export const blocks = {
  hero: "Portada principal",
  menu: "Explora el menú",
  featured: "Bebidas destacadas",
  special: "La Mamalona",
  promos: "Promociones",
  steps: "Cómo pedir",
  events: "Eventos",
  reels: "Videos y reels",
  venue: "Conoce Tragolandia",
};
export type Block = keyof typeof blocks;
export type Period = { starts_at: string | null; ends_at: string | null };
export type Asset = {
  id: string;
  kind: "image" | "audio" | "video";
  path: string;
  title: string | null;
  alt: string;
  season_id: string | null;
  active: boolean;
  published: boolean;
  bytes: number;
  poster_path: string | null;
};
export const modes = {
  info: "Informativa",
  price: "Precio promocional",
  percent: "Porcentaje",
  fixed: "Descuento fijo por unidad",
  pair: "2×1",
  bundle: "Paquete",
};
export type Target = { product: string; option: string; qty: number };
export type Deal = {
  mode: keyof typeof modes;
  amount: number | null;
  days: number[];
  from: string;
  to: string;
  targets: Target[];
  places: string[];
  position: number;
};
export type Promo = Period & {
  id: string;
  title: string;
  description: string;
  terms: string | null;
  season_id: string | null;
  image_id: string | null;
  video_id: string | null;
  active: boolean;
  published: boolean;
  deal: Deal;
};
export type Hours = { opens: string | null; closes: string | null };
export type Special = Hours & { date: string; note: string };
export type Business = {
  name: string;
  phone: string;
  whatsapp: string;
  address: string;
  map_url: string;
  facebook_url: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  hours: Hours[];
  special: Special[];
  manual: "auto" | "open" | "closed";
  contact: string;
  closure: Period & { message: string };
};
export type Delivery = {
  pickup: boolean;
  delivery: boolean;
  minimum: number | null;
  free: number | null;
  cost: number | null;
  coverage: string;
  terms: string;
  notice: string;
};
export type Banner = Period & { title: string; media: string; season: string };
export type Home = {
  sections: { key: Block; show: boolean }[];
  banners: Banner[];
  notice: Period & { text: string };
  reels: string[];
};
export type Music = { enabled: boolean; title: string; audio: string; volume: number };
export type Settings = { negocio: Business; inicio: Home; musica: Music; servicio: Delivery };
export type Placement = {media:string|null; alt:string};
export type Site = Settings & {
  positions?: Record<string,Placement>;
  history?: Record<string,(Placement & Partial<Asset>)[]>;
  revision: string;
  multimedia: Asset[];
  promociones: Promo[];
  slots: { media_id: string; slot: string; position: number }[];
};
export type Draft = Settings[keyof Settings] | Asset | Promo;
export const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export const defaultDeal: Deal = {
  mode: "info",
  amount: null,
  days: [1, 2, 3, 4, 5, 6, 7],
  from: "",
  to: "",
  targets: [],
  places: ["home"],
  position: 0,
};
export const defaultService: Delivery = {
  pickup: true,
  delivery: true,
  minimum: null,
  free: null,
  cost: null,
  coverage: "",
  terms: "",
  notice: "",
};
export const defaultHome: Home = {
  sections: (Object.keys(blocks) as Block[]).map((key) => ({ key, show: true })),
  banners: [],
  notice: { text: "", starts_at: null, ends_at: null },
  reels: ["patitos", "queretaro"],
};
export const defaultMusic: Music = {
  enabled: true,
  title: "Canción de Tragolandia",
  audio: "audio-tragolandia.mp3",
  volume: 45,
};
export const period = { starts_at: null, ends_at: null };
export function current(w: Period, now: number) {
  return (
    (!w.starts_at || Date.parse(w.starts_at) <= now) &&
    (!w.ends_at || Date.parse(w.ends_at) > now)
  );
}
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Mexico_City",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function mexico(now: number) {
  const [date, time] = clock.format(now).split(" ");
  const day = new Date(date + "T00:00:00Z").getUTCDay() || 7;
  const previous = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
  return { date, time, day, previous };
}
export function storeStatus(b: Business, now: number) {
  const { date, time, day, previous } = mexico(now);
  if (b.manual !== "auto") return b.manual === "open" ? "Abierto" : "Cerrado";
  if ((b.closure.starts_at || b.closure.ends_at) && current(b.closure, now))
    return b.closure.message || "Cerrado temporalmente";
  const exception = b.special.find((h) => h.date === date);
  const today = exception ?? b.hours[day - 1],
    yesterday = b.special.find((h) => h.date === previous) ?? b.hours[(day + 5) % 7];
  const valid =
    today.opens &&
    today.closes &&
    time >= today.opens &&
    (today.closes < today.opens || time < today.closes);
  const late =
    !exception &&
    yesterday.opens &&
    yesterday.closes &&
    yesterday.closes < yesterday.opens &&
    time < yesterday.closes;
  return valid || late ? "Abierto" : "Cerrado";
}
export function running(
  p: Pick<Promo, "active" | "published" | "starts_at" | "ends_at" | "deal">,
  now: number,
) {
  if (!p.active || !p.published || !current(p, now)) return false;
  const { time, day } = mexico(now),
    { from, to, days } = p.deal;
  if (!from || !to) return days.includes(day);
  if (to > from) return days.includes(day) && time >= from && time < to;
  return (
    (time >= from && days.includes(day)) ||
    (time < to && days.includes(day === 1 ? 7 : day - 1))
  );
}
const cents = (n: number) => Math.round(n * 100);
export function discount(lines: CartLine[], promotions: Promo[], now: number) {
  let best = 0,
    title = "",
    id = "";
  for (const p of promotions) {
    if (!running(p, now)) continue;
    const { mode, amount, targets } = p.deal;
    if (mode === "info" || !targets.length) continue;
    let saving = 0,
      packs = Infinity,
      price = 0;
    const used = new Set<CartLine>();
    for (const target of targets) {
      const rows = lines
        .filter(
          (l) =>
            l.productId === target.product && (!target.option || target.option === l.variant),
        )
        .sort((a, b) => b.unitPrice - a.unitPrice);
      if (rows.some((row) => used.has(row))) {
        saving = 0;
        packs = 0;
        break;
      }
      for (const row of rows) used.add(row);
      if (mode === "bundle") {
        packs = Math.min(
          packs,
          Math.floor(rows.reduce((n, l) => n + l.quantity, 0) / target.qty),
        );
        continue;
      }
      for (const line of rows) {
        const price = cents(line.unitPrice),
          n = line.quantity;
        if (mode === "pair") saving += Math.floor(n / 2) * price;
        if (amount == null) continue;
        if (mode === "percent") saving += Math.round((price * n * amount) / 100);
        if (mode === "fixed") saving += Math.min(price, cents(amount)) * n;
        if (mode === "price") saving += Math.max(0, price - cents(amount)) * n;
      }
    }
    if (mode === "bundle" && packs > 0 && Number.isFinite(packs) && amount != null) {
      for (const target of targets) {
        let need = target.qty * packs;
        for (const l of [...used]
          .filter(
            (l) =>
              l.productId === target.product &&
              (!target.option || l.variant === target.option),
          )
          .sort((a, b) => b.unitPrice - a.unitPrice)) {
          const units = Math.min(need, l.quantity);
          price += units * cents(l.unitPrice);
          need -= units;
        }
      }
      saving = Math.max(0, price - packs * cents(amount));
    }
    if (saving > best) {
      best = saving;
      title = p.title;
      id = p.id;
    }
  }
  return { id, title, saving: best / 100 };
}
export function shipping(d: Delivery, total: number, delivery: boolean) {
  if (!delivery) return { cost: 0, error: d.pickup ? "" : "La recogida está desactivada." };
  if (!d.delivery)
    return { cost: null, error: d.notice || "Servicio a domicilio no disponible." };
  if (d.minimum != null && total < d.minimum)
    return {
      cost: null,
      error: "Pedido mínimo para entrega de $" + d.minimum + " MXN después de descuentos.",
    };
  return { cost: d.free != null && total >= d.free ? 0 : d.cost, error: "" };
}
export function mediaName(m: Asset) {
  return m.title || m.path.split("/").pop()!.split(".")[0].replaceAll("-", " ");
}
export function hydrated(raw: Site): Site {
  return {
    ...raw,
    inicio: { ...defaultHome, ...raw.inicio },
    servicio: { ...defaultService, ...raw.servicio },
    musica: { ...defaultMusic, ...raw.musica },
    negocio: Object.assign(
      { manual: "auto", contact: "", special: [], closure: { ...period, message: "" } },
      raw.negocio,
    ),
    promociones: raw.promociones.map((p) => ({ ...p, deal: { ...defaultDeal, ...p.deal } })),
  };
}

export type Commerce = { offers: Promo[]; shipping: Delivery; shop: Business };
export function commerce(site: Site): Commerce {
  return { offers: site.promociones, shipping: site.servicio, shop: site.negocio };
}
export function priceOrder<T extends { lines: CartLine[]; total: number }>(
  summary: T,
  offers: Promo[],
  now: number,
) {
  const deal = discount(summary.lines, offers, now);
  return {
    ...summary,
    deal,
    base: summary.total,
    total: (cents(summary.total) - cents(deal.saving)) / 100,
  };
}
