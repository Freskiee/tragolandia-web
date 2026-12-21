import Image from "next/image";
import { ArrowUp, ArrowDown, Play, Music2, Trash2 } from "lucide-react";
import { instant, localDate, type Catalog } from "@/lib/admin/catalog/model";
import { mediaName, type Asset, type Period, type Site } from "@/lib/site/model";
import c from "../catalog/Catalog.module.css";
import s from "./Site.module.css";
export type Context = { site: Site; catalog: Catalog; now: number };
export type Form<T> = Context & { value: T; patch: (patch: Partial<T>) => void };
export function Text({
  label,
  v,
  set,
  area = false,
  required = false,
  type = "text",
}: {
  label: string;
  v: string | null;
  set: (v: string) => void;
  area?: boolean;
  required?: boolean;
  type?: string;
}) {
  const props = {
    value: v ?? "",
    required,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(e.target.value),
  };
  return (
    <label>
      {label}
      {area ? (
        <textarea {...props} maxLength={1500} rows={3} />
      ) : (
        <input {...props} maxLength={type === "url" ? 2048 : 400} type={type} />
      )}
    </label>
  );
}
export function NumberBox({
  label,
  v,
  set,
  whole = false,
  max = 99999999,
  min = 0,
  required = false,
}: {
  label: string;
  v: number | null;
  set: (v: number | null) => void;
  whole?: boolean;
  max?: number;
  min?: number;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        required={required}
        step={whole ? 1 : 0.01}
        min={min}
        max={max}
        value={v ?? ""}
        inputMode={whole ? "numeric" : "decimal"}
        onChange={(e) => set(e.target.value === "" ? null : e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Check({
  label,
  v,
  set,
  disabled = false,
}: {
  label: string;
  v: boolean;
  set: (b: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={s.check}>
      <input
        type="checkbox"
        checked={v}
        disabled={disabled}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function Dates({ value, patch }: { value: Period; patch: (v: Period) => void }) {
  return (
    <div className={s.grid}>
      {(["starts_at", "ends_at"] as const).map((key, i) => (
        <Text
          key={key}
          type="datetime-local"
          label={i ? "Fin · hora de Querétaro" : "Inicio · hora de Querétaro"}
          v={localDate(value[key])}
          set={(v) =>
            patch({ starts_at: value.starts_at, ends_at: value.ends_at, [key]: instant(v) })
          }
        />
      ))}
    </div>
  );
}
export function Season({
  id,
  catalog,
  set,
}: {
  id: string | null;
  catalog: Catalog;
  set: (v: string) => void;
}) {
  return (
    <label>
      Temporada
      <select value={id ?? ""} onChange={(e) => set(e.target.value)}>
        <option value="">Sin temporada</option>
        {catalog.seasons.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Pick({
  kind,
  id,
  site,
  set,
  required = false,
}: {
  kind: Asset["kind"];
  id: string | null;
  site: Site;
  set: (v: string) => void;
  required?: boolean;
}) {
  return (
    <label>
      {{ image: "Fotografía", audio: "Canción", video: "Video" }[kind]}
      <select value={id ?? ""} required={required} onChange={(e) => set(e.target.value)}>
        <option value="">{required ? "Selecciona un recurso" : "Ninguno"}</option>
        {site.multimedia
          .filter((m) => m.kind === kind && m.published && m.active)
          .map((m) => (
            <option value={m.id} key={m.id}>
              {mediaName(m)}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Preview({
  m,
  small = false,
  url,
}: {
  m?: Asset;
  small?: boolean;
  url?: string;
}) {
  if (!m) return null;
  const src = url || m.path.replace("/media/files/", "/admin/archivos/");
  return (
    <div className={small ? s.thumb : s.preview}>
      {m.kind === "image" ? (
        src && (
          <Image
            key={src}
            src={src}
            alt={small ? "" : m.alt || mediaName(m)}
            width={small ? 260 : 700}
            height={small ? 180 : 520}
            unoptimized={!!url || m.bytes > 0}
          />
        )
      ) : m.kind === "audio" ? (
        small ? (
          <Music2 />
        ) : (
          src && <audio src={src} controls preload="none" aria-label={mediaName(m)} />
        )
      ) : (
        <>
          {small && m.poster_path ? (
            <Image src={m.poster_path} width={260} height={180} alt="" />
          ) : (
            src && (
              <video
                src={src + "#t=0.1"}
                playsInline
                preload={small ? "none" : "metadata"}
                controls={!small}
                aria-label={mediaName(m)}
              />
            )
          )}
          {small && <Play />}
        </>
      )}
    </div>
  );
}
export function Moves<T>({
  list,
  i,
  set,
  remove = false,
}: {
  list: T[];
  i: number;
  set: (list: T[]) => void;
  remove?: boolean;
}) {
  function move(d: number) {
    const a = list.slice();
    a.splice(i + d, 0, ...a.splice(i, 1));
    set(a);
  }
  return (
    <div className={s.moves}>
      <button type="button" aria-label="Subir posición" onClick={() => move(-1)} disabled={!i}>
        <ArrowUp size={18} />
      </button>
      <button
        type="button"
        aria-label="Bajar posición"
        onClick={() => move(1)}
        disabled={i === list.length - 1}
      >
        <ArrowDown size={18} />
      </button>
      {remove && (
        <button
          type="button"
          aria-label="Retirar"
          onClick={() => set(list.filter((_, j) => j !== i))}
        >
          <Trash2 size={18} />
        </button>
      )}
    </div>
  );
}
export function Add({ label, click }: { label: string; click: () => void }) {
  return (
    <button className={c.secondary} type="button" onClick={click}>
      {label}
    </button>
  );
}
export function replace<T>(a: T[], i: number, part: Partial<T>) {
  return a.map((x, j) => (i === j ? { ...x, ...part } : x));
}
export function toggle<T>(list: T[], t: T) {
  return list.includes(t) ? list.filter((x) => x !== t) : [...list, t];
}
