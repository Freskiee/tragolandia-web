"use client";
import {useMedia} from "../site/Picker";
import { useEffect, useRef, useState, useTransition } from "react";
import { X, ArrowRight, Check, Eye, AlertTriangle } from "lucide-react";
import {
  type Catalog,
  type Row,
  fields,
  localDate,
  price,
  changes,
  diff,
  validate,
  value,
  equal,
  rowSection,
  sectionNames,
  availability,
  kindNames,
} from "@/lib/admin/catalog/model";
import { saveCatalog } from "@/app/admin/catalog-actions";
import { FormFields } from "./FormFields";
import { Thumbnail } from "./Thumbnail";
import s from "./Catalog.module.css";

function show(k: string, v: unknown, c: Catalog): string {
  if (v == null || v === "") return "Sin asignar";
  if (Array.isArray(v))
    return (
      v
        .map((x) =>
          typeof x === "string"
            ? show(k, x, c)
            : x.name +
              ("price_mxn" in x
                ? " · " + price(x.price_mxn)
                : [x.display_name, x.image_id]
                    .filter(Boolean)
                    .map((a) => " · " + a)
                    .join("")),
        )
        .join(", ") || "Ninguno"
    );
  if (typeof v === "boolean") return v ? "Sí" : "No";
  if (k === "price_mxn") return price(Number(v));
  if (k === "starts_at" || k === "ends_at")
    return localDate(String(v)).replace("T", " ") + " CDMX";
  if (k === "category_id" || k === "related")
    return c.categories.find((r) => r.id === v)?.title ?? String(v);
  if (k === "subcategory_id")
    return c.subcategories.find((r) => r.id === v)?.title ?? String(v);
  if (k === "members") return c.products.find((r) => r.id === v)?.name ?? String(v);
  if (k === "season_id") return c.seasons.find((r) => r.id === v)?.title ?? String(v);
  if (k === "availability") return availability[v as keyof typeof availability];
  if (k === "drink_kind") return kindNames[v as keyof typeof kindNames];
  return String(v);
}
export function Editor({
  original,
  draft,
  catalog,
  quick,
  close,
}: {
  original: Row | null;
  draft: Row;
  catalog: Catalog;
  quick?: boolean;
  close: (saved: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(original),
    [r, set] = useState(draft),
    [review, preview] = useState(!!quick);
  const [error, warn] = useState(""),
    [busy, start] = useTransition(),
    [marked, mark] = useState<string[]>([]);
  const [latest, conflict] = useState<Row | null>(null),
    [choices, choose] = useState<Record<string, string>>({});
  const {busy:uploading}=useMedia();
  const dirty = !base || !equal(r, base);
  const keys = base ? diff(base, r) : Object.keys(fields).filter((k) => value(r, k) != null);
  const remote = base && latest ? diff(base, latest) : [];
  const overlaps = remote.filter(
    (k) => keys.includes(k) && !equal(value(latest!, k), value(r, k)),
  );
  const { warnings } = changes(base, r);
  const label = sectionNames[rowSection(r)];
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  function cancel() {
    if (!uploading && !busy && (!dirty || window.confirm("¿Descartar los cambios sin guardar?")))
      close(false);
  }
  function stage(next: boolean) {
    const problem = next ? validate(r) : "";
    warn(problem);
    if (problem) return;
    mark([]);
    preview(next);
    area.current?.scrollTo(0, 0);
  }
  function merge() {
    if (!latest) return;
    const revised = { ...r };
    for (const k of remote)
      if (!keys.includes(k) || choices[k] === "theirs")
        Object.assign(revised, { [k]: value(latest, k) });
    setBase(latest);
    set(revised);
    choose({});
    conflict(null);
    stage(false);
  }
  function submit() {
    if (!review || busy || latest || !warnings.every((w) => marked.includes(w))) return;
    start(async () => {
      try {
        const result = await saveCatalog(
          base,
          r,
          warnings.filter((w) => marked.includes(w)),
        );
        if (result.ok) {
          close(true);
          return;
        }
        if (result.latest) {
          conflict(result.latest);
          area.current?.scrollTo(0, 0);
        }
        warn(result.message);
      } catch {
        warn("Se interrumpió la conexión. Verifica el resultado antes de reintentar.");
      }
    });
  }
  return (
    <dialog
      className={s.dialog}
      ref={dialog}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!review && !latest) stage(true);
        }}
        aria-busy={busy}
      >
        <header>
          <div>
            <span className={s.eyebrow}>
              {latest
                ? "Edición simultánea"
                : review
                  ? "Revisión"
                  : base
                    ? "Editar " + label
                    : "Crear " + label}
            </span>
            <h2 id="editor-title">
              {latest
                ? "Revisa las diferencias"
                : review
                  ? "Vista previa"
                  : ("name" in draft ? draft.name : draft.title) || "Nueva ficha"}
            </h2>
          </div>
          <button aria-label="Cerrar editor" type="button" onClick={cancel}>
            <X />
          </button>
        </header>
        <div className={s.scroll} ref={area}>
          {latest ? (
            <div className={s.form}>
              <p>
                Tu borrador sigue aquí. Se incorporarán los cambios de la otra sesión en los
                campos que no editaste. Cuando ambos cambiaron el mismo campo, elige qué valor
                conservar.
              </p>
              {remote.map((k) => (
                <fieldset key={k} className={s.option}>
                  <legend>{fields[k]}</legend>
                  <small>Al abrir · {show(k, value(base!, k), catalog)}</small>
                  {(["mine", "theirs"] as const).map((choice) => (
                    <label key={choice}>
                      {overlaps.includes(k) && (
                        <input
                          type="radio"
                          name={k}
                          value={choice}
                          checked={choices[k] === choice}
                          onChange={() => choose({ ...choices, [k]: choice })}
                        />
                      )}
                      <span>
                        <strong>{choice === "mine" ? "Mi borrador" : "Otra sesión"}</strong> ·{" "}
                        {show(k, value(choice === "mine" ? r : latest, k), catalog)}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
          ) : review ? (
            <div className={s.form}>
              {"name" in r && (
                <article className={s.preview}>
                  <Thumbnail catalog={catalog} id={r.image_id} size={102} />
                  <div>
                    <small>
                      {show("category_id", r.category_id, catalog)} ·{" "}
                      {r.contains_alcohol ? "Con alcohol" : "Sin alcohol"}
                    </small>
                    <h3>{r.name}</h3>
                    <strong>
                      {r.formats.length
                        ? show("formats", r.formats, catalog)
                        : price(r.price_mxn)}{" "}
                      {r.presentation && " · " + r.presentation}
                    </strong>
                    <p>{r.description}</p>
                    <p>{r.ingredients_text || "Ingredientes pendientes"}</p>
                    {r.variants.length > 0 && <p>{show("variants", r.variants, catalog)}</p>}
                  </div>
                </article>
              )}
              <h3>{base ? "Cambios para guardar" : "Datos de la ficha"}</h3>
              {keys.map((k) => (
                <div key={k} className={s.diff}>
                  <strong>{fields[k]}</strong>
                  {base && (
                    <span>
                      {show(k, value(base, k), catalog)} <ArrowRight size={15} />
                    </span>
                  )}
                  <b>{show(k, value(r, k), catalog)}</b>
                </div>
              ))}
              {!keys.length && <p>La ficha ya está actualizada.</p>}
              {warnings.length > 0 && (
                <div className={s.caution}>
                  <strong>
                    <AlertTriangle size={17} />
                    Confirma cada cambio
                  </strong>
                  {warnings.map((w) => (
                    <label key={w}>
                      <input
                        type="checkbox"
                        checked={marked.includes(w)}
                        onChange={() =>
                          mark(
                            marked.includes(w)
                              ? marked.filter((m) => m !== w)
                              : [...marked, w],
                          )
                        }
                      />
                      {w}
                    </label>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <FormFields
              row={r}
              create={!base}
              catalog={catalog}
              set={(next) => {
                set(next);
                warn("");
              }}
            />
          )}
        </div>
        {error && (
          <div role="alert" className={s.error}>
            {error}
          </div>
        )}
        <footer>
          {latest ? (
            <button
              type="button"
              className={s.primary}
              disabled={overlaps.some((k) => !choices[k])}
              onClick={merge}
            >
              Revisar borrador combinado
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={uploading || busy}
                className={s.secondary}
                onClick={() => (review ? stage(false) : cancel())}
              >
                {review ? "Editar" : "Cancelar"}
              </button>
              {review ? (
                <button
                  key="save"
                  type="button"
                  disabled={uploading || busy || !keys.length || warnings.some((w) => !marked.includes(w))}
                  className={s.primary}
                  onClick={submit}
                >
                  <Check size={17} />
                  {busy ? "Guardando…" : "Guardar cambios"}
                </button>
              ) : (
                <button key="preview" type="submit" className={s.primary}>
                  <Eye size={17} />
                  Vista previa
                </button>
              )}
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
}
