import { z } from "zod";
import { blocks, modes } from "./model";
const id = z.string().regex(/^[a-zA-Z0-9._-]{1,120}$/),
  text = z.string().trim().max(1500),
  title = text.min(1).max(140),
  flag = z.boolean();
const date = z.iso.datetime({ offset: true }).nullable(),
  period = { starts_at: date, ends_at: date };
const validPeriod = (p: { starts_at: string | null; ends_at: string | null }) =>
  !p.starts_at || !p.ends_at || Date.parse(p.starts_at) < Date.parse(p.ends_at);
const dates = "El final debe ser posterior al inicio.";
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const h = { opens: time.nullable(), closes: time.nullable() };
const pair = ({ opens, closes }: z.infer<z.ZodObject<typeof h>>) =>
  !opens ? !closes : !!closes && opens !== closes;
const money = z.number().min(0).max(99999999).multipleOf(0.01).nullable();
const base = { id, title, season_id: id.nullable(), active: flag, published: flag };
const unique = (v: unknown[]) => new Set(v).size === v.length;
const https = z.url({ protocol: /^https$/ }).max(2048);
const handle = z.string().regex(/^[\w.-]{1,64}$/);
export const forms = {
  multimedia: z.strictObject({
    ...base,
    kind: z.enum(["image", "video", "audio"]),
    bytes: z.int().min(0).max(4000000),
    alt: text.max(400),
    path: z.string().max(512),
    poster_path: z.string().nullable(),
  }),
  promociones: z
    .strictObject({
      ...base,
      ...period,
      image_id: id.nullable(),
      video_id: id.nullable(),
      description: text.min(1),
      terms: text.nullable(),
      deal: z
        .strictObject({
          mode: z.enum(Object.keys(modes)),
          amount: money,
          position: z.int().min(0).max(9999),
          days: z.array(z.int().min(1).max(7)).min(1).max(7).refine(unique),
          from: time.or(z.literal("")),
          to: time.or(z.literal("")),
          places: z
            .array(z.enum(["home", "menu"]))
            .min(1)
            .max(2)
            .refine(unique),
          targets: z
            .array(
              z.strictObject({
                product: id,
                option: z.string().max(180),
                qty: z.int().min(1).max(100),
              }),
            )
            .max(150),
        })
        .refine(
          (d) => (!d.from ? !d.to : !!d.to && d.from !== d.to),
          "Completa la franja horaria o deja ambas horas vacías.",
        )
        .refine(
          (d) => d.mode === "info" || d.targets.length > 0,
          "Selecciona productos participantes.",
        )
        .refine(
          (d) =>
            d.mode === "pair" ||
            d.mode === "info" ||
            (!!d.amount && (d.mode !== "percent" || d.amount <= 100)),
          "Revisa el importe o porcentaje.",
        )
        .refine(
          (d) => d.mode !== "bundle" || d.targets.reduce((n, t) => n + t.qty, 0) >= 2,
          "Un paquete debe tener dos unidades como mínimo.",
        )
        .refine(
          (d) =>
            !d.targets.some((t, i) =>
              d.targets
                .slice(i + 1)
                .some(
                  (v) =>
                    v.product === t.product &&
                    (!t.option || !v.option || v.option === t.option),
                ),
            ),
          "Hay participantes repetidos o superpuestos.",
        ),
    })
    .refine(validPeriod, dates),
  negocio: z.strictObject({
    name: title,
    address: text.min(1),
    phone: title,
    whatsapp: z.string().regex(/^https:\/\/wa\.me\/[1-9]\d{7,14}$/),
    facebook: title,
    facebook_url: https,
    map_url: https,
    instagram: handle,
    tiktok: handle,
    manual: z.enum(["auto", "open", "closed"]),
    contact: text,
    hours: z.array(z.strictObject(h).refine(pair)).length(7),
    special: z
      .array(z.strictObject({ ...h, date: z.iso.date(), note: text }).refine(pair))
      .max(150)
      .refine((v) => unique(v.map((x) => x.date)), "Hay fechas repetidas."),
    closure: z.strictObject({ ...period, message: text }).refine(validPeriod, dates),
  }),
  musica: z.strictObject({ audio: id, title, enabled: flag, volume: z.int().min(0).max(100) }),
  servicio: z.strictObject({
    delivery: flag,
    pickup: flag,
    minimum: money,
    free: money,
    cost: money,
    coverage: text,
    terms: text,
    notice: text,
  }),
  inicio: z.strictObject({
    sections: z
      .array(z.strictObject({ key: z.enum(Object.keys(blocks)), show: flag }))
      .length(Object.keys(blocks).length)
      .refine(
        (v) => unique(v.map((x) => x.key)) && v.some((x) => x.show),
        "Deja al menos una sección visible.",
      ),
    notice: z.strictObject({ ...period, text }).refine(validPeriod, dates),
    reels: z.array(id).max(40).refine(unique, "Hay videos repetidos."),
    banners: z
      .array(
        z
          .strictObject({ ...period, media: id, title: text, season: id.or(z.literal("")) })
          .refine(validPeriod, dates),
      )
      .max(20),
  }),
};
