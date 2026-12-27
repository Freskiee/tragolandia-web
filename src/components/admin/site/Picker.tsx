"use client";
import { createContext,useContext,useEffect,useState,type ReactNode } from "react";
import { mediaName, type Site,type Asset,type Placement,hydrated } from "@/lib/site/model";
import { norm } from "@/lib/admin/catalog/model";
import { Preview } from "./Fields";
import s from "./Picker.module.css";

type MapDraft=Record<string,Placement>;
const Context=createContext<{
 site:Site; refresh:(site:Site)=>void; assignments:MapDraft;
 assign:(key:string,p:Placement)=>void; reset:()=>void;
 busy:boolean; pending:(x:boolean)=>void;
} | null>(null);
export const useMedia=()=>useContext(Context)!;
export function MediaProvider({initial,children}:{initial:Site;children:ReactNode}){
 const [site,refresh]=useState(initial),[assignments,change]=useState<MapDraft>({}),[busy,pending]=useState(false);
 return <Context.Provider value={{site,refresh,assignments,busy,pending,assign:(key,p)=>change(x=>({...x,[key]:p})),reset:()=>change({})}}>{children}</Context.Provider>
}

export function Picker({kind,id,set,label,required,destination,onRestore}:{
 kind:Asset["kind"]; id:string|null;set:(s:string)=>void;label?:string;required?:boolean;destination?:string;site?:Site;
 onRestore?:(p:Placement)=>void;
}){
 const {site,refresh,busy,pending}=useMedia();
 const [q,search]=useState(""),[message,report]=useState(""),[open,toggle]=useState(false);
 const [alt,describe]=useState(""),[file,select]=useState<File>(),[url,preview]=useState("");
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 const item=site.multimedia.find(x=>x.id===id);
 const history=site.history?.[destination||""]||[];
 const name=label||{image:"Fotografía",video:"Video",audio:"Canción"}[kind];
 const pool=site.multimedia.filter(x=>x.kind===kind&&x.active&&x.published);
 const matches=pool.filter(m=>norm([mediaName(m),m.alt].join(" ")).includes(norm(q)));
 function close(){select(undefined);preview("");toggle(false);search("");report("");describe("")}
 async function upload(){
  if(!file||busy)return;
  pending(true);report("");
  const key=crypto.randomUUID();
  try{
    const form=new FormData();
    form.set("section","multimedia");form.set("revision",site.revision);
    form.set("draft",JSON.stringify({id:key,kind,active:true,published:true,bytes:0,season_id:null,title:file.name.slice(0,140),path:"",poster_path:null,alt:alt.trim()}));
    form.set("file",file);
    const res=await fetch("/admin/archivos",{method:"POST",body:form});
    const result=await res.json();
    if(!result.ok){report(result.message);return}
    refresh(hydrated(result.site));set(key);close();report("Archivo guardado en Multimedia. Guarda la sección para aplicar el cambio.");
  }catch{report("No se pudo confirmar la carga. Revisa Multimedia.")}finally{pending(false)}
 }
 return <div className={s.root}>
  <strong>{name}</strong>
  <div className={s.current}>{item&&<Preview small m={item}/>}<span>{item?mediaName(item):"Sin asignar"}</span>
   <button type="button" disabled={busy} aria-expanded={open} onClick={()=>{report("");if(open)close();else toggle(true)}}>{open?"Cerrar":"Elegir"}</button>
   {id&&!required&&<button type="button" onClick={()=>{set("");close()}}>Quitar</button>}
  </div>
  {!open&&message&&<small role="status">{message}</small>}
  {open&&<div className={s.editor}>
    <input type="search" aria-label={"Buscar "+name} placeholder="Buscar en la biblioteca" value={q} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}}/>
    <small>Solo recursos activos de este tipo. Para recuperar un archivo archivado, actívalo primero en Multimedia.</small>
    <div className={s.grid}>{!matches.length&&<small>Sin resultados</small>}{matches.map(m=>
      <button key={m.id} type="button" aria-pressed={id===m.id} onClick={()=>{set(m.id);close()}}><Preview small m={m}/>{mediaName(m)}</button>)}</div>
    {history.map((h,i)=>{const old=pool.find(m=>m.id===h.media);return old?<button type="button" key={i} onClick={()=>{if(onRestore)onRestore(h);else set(old.id);close()}}>Recuperar · {mediaName(old)}</button>:null})}
    <label>Subir a Multimedia · hasta 4 MB
    <input type="file" accept={{image:"image/png,image/jpeg,image/webp",video:"video/mp4",audio:"audio/mpeg"}[kind]} onChange={e=>{
      const f=e.target.files?.[0];report("");select(undefined);preview("");
      if(!f)return;if(f.size>4000000){report("El archivo supera los 4 MB.");return}
      select(f);preview(URL.createObjectURL(f))
    }}/></label>
    {file&&<>
      <Preview url={url} m={{kind,alt,title:file.name,path:""} as Asset}/>
      {kind==="image"&&<label>Texto alternativo<input value={alt} maxLength={400} onChange={e=>describe(e.target.value)}/></label>}
      <small>La carga se conserva en Multimedia aunque descartes el cambio de esta sección.</small>
      <button type="button" disabled={busy||(kind==="image"&&!alt.trim())} onClick={upload}>{busy?"Subiendo…":"Subir y seleccionar"}</button>
    </>}
    {message&&<p role="alert">{message}</p>}
    <button type="button" disabled={busy} onClick={close}>Cancelar selección</button>
  </div>}
 </div>
}
