import {Assignment} from "./FacadeEditor";
import { originals, type Destination } from "@/lib/site/facade";
import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { mediaName, type Asset } from "@/lib/site/model";
import { norm } from "@/lib/admin/catalog/model";
import { Check, Text, Season, Preview, type Context, type Form } from "./Fields";
import c from "../catalog/Catalog.module.css";
import s from "./Site.module.css";
const kinds = { image: "Fotografía", video: "Video", audio: "Audio" };
const matches = (p: Context["catalog"]["products"][number], id: string) =>
  p.image_id === id || p.video_id === id || p.variants.some((v) => v.image_id === id);
function usage({ site, catalog }: Context, id: string) {
  return [
    ...catalog.products
      .filter((p) => matches(p, id))
      .map(
        (p) =>
          p.name +
          (p.variants.some((v) => v.image_id === id)
            ? " · " +
              p.variants
                .filter((v) => v.image_id === id)
                .map((v) => v.name)
                .join(", ")
            : ""),
      ),
    ...catalog.categories.filter((x) => x.image_id === id).map((x) => "Categoría " + x.title),
    ...site.promociones
      .filter((x) => x.image_id === id || x.video_id === id)
      .map((x) => "Promoción " + x.title),
    ...Object.entries(site.positions||{}).filter(([,p])=>p.media===id).map(([k])=>originals[k as Destination]?.[0] || "Miniatura · "+k.slice(7)),
    ...site.slots
      .filter(
        (x) =>
          x.media_id === id &&
          !(x.slot === "song" && site.musica.audio === id) &&
          !(x.slot === "reel" && site.inicio.reels.includes(id)),
      )
      .map((x) => x.slot === "home" && x.position === 4 ? "Fachada original · Portada" : x.slot==="home" ? ({5:"Interior",6:"Vitrina",7:"Eventos"}[x.position]||"Portada")+" · original" : "Tienda · " + x.slot),
    ...(site.inicio.banners.some((b) => b.media === id) ? ["Banner"] : []),
    ...(site.inicio.reels.includes(id) ? ["Reels"] : []),
    ...(site.musica.audio === id ? ["Reproductor"] : []),
  ];
}
export function Library({ open, ...ctx }: Context & { open: (m: Asset) => void }) {
  const [q, search] = useState(""),
    [kind, type] = useState(""),
    [season, seasonId] = useState(""),
    [product, productId] = useState(""),
    [state, status] = useState("active");
  const { site, catalog } = ctx;
  const resources = site.multimedia.map((m) => ({ m, refs: usage(ctx, m.id) }));
  const filtered = resources.filter(
    ({ m, refs }) =>
      (!kind || m.kind === kind) &&
      (!season ||
        season === m.season_id ||
        catalog.products.some((p) => p.season_id === season && matches(p, m.id))) &&
      (!product || catalog.products.some((p) => p.id === product && matches(p, m.id))) &&
      (!state || (state === "unused" ? !refs.length : m.active === (state === "active"))) &&
      norm([m.title, m.alt, m.path, ...refs].join(" ")).includes(norm(q)),
  );
  return (
    <>
      <div className={s.block}>
        <div className={s.filters}>
          <label className={c.search}>
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar archivo"
              placeholder="Nombre o producto"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Tipo de archivo"
            value={kind}
            onChange={(e) => type(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            {Object.entries(kinds).map(([k, t]) => (
              <option value={k} key={k}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Producto"
            value={product}
            onChange={(e) => productId(e.target.value)}
          >
            <option value="">Productos</option>
            {catalog.products.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} · {x.group_name}
              </option>
            ))}
          </select>
          <select
            aria-label="Temporada"
            value={season}
            onChange={(e) => seasonId(e.target.value)}
          >
            <option value="">Temporadas</option>
            {catalog.seasons.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <select aria-label="Estado" value={state} onChange={(e) => status(e.target.value)}>
            <option value="active">Activos</option>
            <option value="archived">Archivados</option>
            <option value="unused">Sin uso</option>
            <option value="">Todos</option>
          </select>
        </div>
        <small>
          {filtered.length} recursos ·{" "}
          {(site.multimedia.reduce((n, m) => n + m.bytes, 0) / 1e6).toLocaleString("es-MX", {
            maximumFractionDigits: 3,
          })}{" "}
          MB vinculados en Storage · {site.multimedia.filter((m) => !m.bytes).length} locales
        </small>
      </div>
      <div className={s.cards}>
        {filtered.map(({ m, refs }) => (
          <button
            key={m.id}
            className={s.tile}
            type="button"
            onClick={() => open({ ...m, title: mediaName(m) })}
          >
            <Preview small m={m} />
            <div className={s.meta}>
              <span className={s.pill} data-on={!!refs.length}>
                {refs.length ? refs.length + " usos" : "Sin uso"}
              </span>
              <b>{mediaName(m)}</b>
              <small>
                {kinds[m.kind]} · {m.bytes ? "Storage" : "Local"}
              </small>
            </div>
          </button>
        ))}
      </div>
      {!filtered.length && <p className={s.empty}>No hay recursos con estos filtros.</p>}
    </>
  );
}
export function MediaEditor({
  value: v,
  patch,
  file,
  select,
  ...ctx
}: Form<Asset> & { file?: File; select: (file?: File) => void }) {
  const [url, show] = useState("");
  useEffect(() => {
    if (!file) return;
    const path = URL.createObjectURL(file);
    const timer = setTimeout(() => show(path), 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(path);
    };
  }, [file]);
  const refs = usage(ctx, v.id),
    logo = ctx.site.slots.some((x) => x.media_id === v.id && x.slot === "logo"),
    facade = ctx.site.slots.some(
      (x) => x.media_id === v.id && x.slot === "home" && x.position === 4,
    );
  return (
    <div className={s.two}>
      <div className={s.block}>
        {(v as Asset & {restore?:number}).restore!=null&&!file&&<p role="status">Versión anterior seleccionada. Guardar restaurará el archivo en todos sus usos. Descarta para cancelar.</p>}
        <h2>{v.path ? "Detalles del recurso" : "Nuevo recurso"}</h2>
        {facade && <a href="/admin/inicio">Cambiar la fachada desde Portada →</a>}
        {!logo && (
          <label>
            {v.path ? "Reemplazar archivo en todos los usos" : "Elegir archivo"}
            <input
              type="file"
              required={!v.path}
              accept={
                v.path
                  ? { image: "image/*", video: "video/mp4", audio: "audio/mpeg" }[v.kind]
                  : "image/*,video/mp4,audio/mpeg"
              }
              onChange={(e) => {
                const f = e.target.files?.[0];
                select(f);
                if (!f) return;
                patch({
                  kind: v.path
                    ? v.kind
                    : f.type.startsWith("video/")
                      ? "video"
                      : f.type.startsWith("audio/")
                        ? "audio"
                        : "image",
                  title: v.title || f.name.replace(/\.[^.]+$/, ""),
                });
              }}
            />
          </label>
        )}
        <small>
          JPG, PNG o WebP. Las fotos grandes se reducen en el dispositivo. MP4 H.264 hasta
          1080p o MP3 de hasta 4 MB.
        </small>
        {v.path && file && (
          <div className={s.note}>El reemplazo se verá en todos los usos de este archivo.</div>
        )}
        <Text label="Nombre" required v={v.title} set={(title) => patch({ title })} />
        {v.kind === "image" && (
          <Text
            label="Texto alternativo"
            required={!v.path || !!file}
            v={v.alt}
            set={(alt) => patch({ alt })}
          />
        )}
        <Season
          catalog={ctx.catalog}
          id={v.season_id}
          set={(x) => patch({ season_id: x || null })}
        />
        <Check
          label="Permitir uso público al vincular"
          v={v.published}
          disabled={!!refs.length || !v.active}
          set={(published) => patch({ published })}
        />
        <Check
          label="Archivar recurso"
          v={!v.active}
          disabled={!!refs.length}
          set={(x) => patch({ active: !x, published: false })}
        />
      </div>
      <div className={s.block}>
        {(file || v.path) && <Preview m={file ? v : {...v,...ctx.site.history?.["file:"+v.id]?.[(v as Asset & {restore?:number}).restore??-1]}} url={file ? url : undefined} />}
        {v.kind==="video" && v.path && <Assignment slot={`poster:${v.id}`} dirty={()=>patch({})}/>}
        {!file && ctx.site.history?.["file:"+v.id]?.map((item,i)=><button className={s.row} type="button" key={i} onClick={()=>patch({restore:i} as Partial<Asset>)}>Recuperar versión global {i+1} · {item.title}</button>)}
        <h2>Usos del archivo</h2>
        {refs.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
        <small>
          {refs.length
            ? "Para archivar, desvincula primero todos los usos."
            : "Todavía no está vinculado."}
        </small>
        <a href="/admin/productos" target="_blank">
          Asignar en Productos y variantes ↗
        </a>
      </div>
    </div>
  );
}
