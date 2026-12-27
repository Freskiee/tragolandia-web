"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Upload, Save } from "lucide-react";
import {
  defaultDeal,
  period,
  sectionNames,
  type Section,
  type Draft,
  type Asset,
  type Promo,
  type Business,
  type Home,
  type Music,
  type Delivery,
} from "@/lib/site/model";
import {useMedia} from "./Picker";
import { Library, MediaEditor } from "./Media";
import { Offers, Promotion } from "./Promotions";
import { Service, Song, Shop } from "./Settings";
import { HomeEditor } from "./HomeEditor";
import type { Context } from "./Fields";
import s from "./Site.module.css";
import c from "../catalog/Catalog.module.css";
async function prepare(file: File) {
  if (file.size > 30000000) throw Error("Selecciona un archivo de menos de 30 MB.");
  if (
    file.type.startsWith("image/") &&
    (file.size > 4000000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
  ) {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap)
      throw Error(
        "Tu navegador no puede convertir esta foto. Selecciona la versión JPG o PNG.",
      );
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(scale * bitmap.width);
    canvas.height = Math.round(scale * bitmap.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("No se pudo abrir la fotografía.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const out = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.93),
    );
    if (!out || out.size > 4000000) throw Error("Exporta una fotografía de hasta 4 MB.");
    return new File([out], "foto", { type: out.type });
  }
  if (file.size > 4000000)
    throw Error("El archivo supera los 4 MB. Recorta o comprime el archivo antes de subirlo.");
  return file;
}
export function SitePanel({ section, ...ctx }: Context & { section: Section }) {
  const {site,assignments,reset,busy:uploading}=useMedia();
  ctx={...ctx,site};
  const media = section === "multimedia",
    offers = section === "promociones";
  const [draft, set] = useState<Draft | null>(media || offers ? null : site[section]);
  const [file, select] = useState<File>(),
    [busy, wait] = useState(false),
    [error, report] = useState(""),
    [dirty, mark] = useState(false),
    [success, notify] = useState(false),
    [conflict, review] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (sessionStorage.getItem("saved73") === section) {
      sessionStorage.removeItem("saved73");
      const h = setTimeout(() => notify(true), 0);
      return () => clearTimeout(h);
    }
  }, [section]);
  function open(v: Draft | null) {
    reset();
    set(v);
    select(undefined);
    report("");
    notify(false);
    review(false);
    mark(false);
    window.scrollTo(0, 0);
  }
  function patch(v: Partial<Draft>) {
    if (draft) set({ ...draft, ...v } as Draft);
    mark(true);
    notify(false);
    report("");
  }
  function create() {
    const base = {
      id: crypto.randomUUID(),
      title: "",
      active: true,
      published: false,
      season_id: null,
    };
    open(
      media
        ? { ...base, bytes: 0, kind: "image", alt: "", path: "", poster_path: null }
        : {
            ...base,
            ...period,
            description: "",
            terms: null,
            deal: defaultDeal,
            image_id: null,
            video_id: null,
          },
    );
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (uploading || busy || !site.revision || !draft || conflict) return;
    if (
      !confirm(
        media && file && (draft as Asset).path
          ? "¿Reemplazar el archivo en todos sus usos?"
          : offers && (draft as Promo).published && (draft as Promo).active
            ? "¿Publicar esta promoción según su vigencia?"
            : "¿Guardar los cambios de " + sectionNames[section] + "?",
      )
    )
      return;
    wait(true);
    report("");
    try {
      const form = new FormData();
      form.set("section", section);
      form.set("assignments",JSON.stringify(assignments));
      const restore=(draft as Asset & {restore?:number}).restore;
      if(media && (file||restore!=null) && (draft as Asset).path){
        if(restore!=null&&!file){
          if(!confirm("¿Restaurar esta versión en TODOS los usos?"))return;
          form.set("restore",String(restore));
        }
        form.set("confirmation",(draft as Asset).id);
      }
      form.set("revision", site.revision);
      form.set("draft", JSON.stringify(draft,(k,v)=>k==="restore"?undefined:v));
      if (file) form.set("file", await prepare(file));
      const res = await fetch("/admin/archivos", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        review(res.status === 409);
        report(data.message || "Revisa los datos.");
        return;
      }
      mark(false);
      sessionStorage.setItem("saved73", section);
      setTimeout(() => location.reload(), 80);
    } catch (e) {
      report(
        e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError)
          ? e.message
          : "No se pudo confirmar el guardado. Conservamos el borrador.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className={c.root}>
      <header className={c.heading}>
        <div>
          <span className={c.eyebrow}>Administración · Tienda</span>
          <h1>
            {sectionNames[section]}
            {media && <small>{site.multimedia.length}</small>}
            {offers && <small>{site.promociones.length}</small>}
          </h1>
        </div>
        {!draft && (
          <button className={c.primary} type="button" onClick={create}>
            {media ? <Upload size={18} /> : <Plus size={18} />}
            {media ? "Subir archivo" : "Nueva promoción"}
          </button>
        )}
      </header>
      <div className={s.pane}>
        {!site.revision && (
          <div className={s.note}>
            Vista de revisión · El guardado está deshabilitado hasta aplicar la migración 7.3.
          </div>
        )}
        {success && (
          <div role="status" className={s.ok}>
            Cambios guardados correctamente.
          </div>
        )}
        {!draft ? (
          media ? (
            <Library {...ctx} open={open} />
          ) : (
            <Offers {...ctx} open={open} />
          )
        ) : (
          <form className={s.pane} onSubmit={save} aria-busy={busy}>
            <fieldset disabled={busy} className={s.pane}>
              {media && (
                <MediaEditor
                  {...ctx}
                  value={draft as Asset}
                  patch={patch}
                  file={file}
                  select={(f) => {
                    select(f);
                    mark(true);
                  }}
                />
              )}
              {offers && <Promotion {...ctx} value={draft as Promo} patch={patch} />}
              {section === "negocio" && (
                <Shop {...ctx} value={draft as Business} patch={patch} />
              )}
              {section === "servicio" && (
                <Service {...ctx} value={draft as Delivery} patch={patch} />
              )}
              {section === "inicio" && (
                <HomeEditor {...ctx} value={draft as Home} patch={patch} />
              )}
              {section === "musica" && <Song {...ctx} value={draft as Music} patch={patch} />}
            </fieldset>
            <div className={s.bar}>
              {error && (
                <div role="alert" className={s.bad}>
                  {error}{" "}
                  {conflict && (
                    <a target="_blank" href={"/admin/" + section}>
                      Comparar en otra pestaña
                    </a>
                  )}
                </div>
              )}
              <button
                disabled={busy}
                className={c.secondary}
                type="button"
                onClick={() => {
                  if (!dirty || confirm("¿Descartar este borrador?"))
                    open(media || offers ? null : site[section]);
                }}
              >
                {media || offers ? "Volver" : "Descartar"}
              </button>
              <button
                type="submit"
                className={c.primary}
                disabled={uploading || !site.revision || busy || conflict || !dirty}
              >
                <Save size={18} />
                {busy ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
