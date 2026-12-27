import Image from "next/image";
import { originals,placement,type Destination } from "@/lib/site/facade";
import { Picker,useMedia } from "./Picker";
import { Preview } from "./Fields";
import s from "./Site.module.css";
import p from "./Picker.module.css";

export function Assignment({slot,dirty}:{slot:Destination|`poster:${string}`;dirty:()=>void}){
 const {site,assignments,assign}=useMedia();
 const key=slot.startsWith("poster:")?null:slot as Destination;
 const saved=site.positions?.[slot];
 const current=assignments[slot]??saved;
 const original=key?placement({...site,positions:{}},key):null;
 const id=current?.media||null;
 const m=site.multimedia.find(x=>x.id===id);
 const path=original?.path||site.multimedia.find(x=>x.id===slot.slice(7))?.poster_path;
 function change(media:string|null,alt=""){assign(slot,{media,alt});dirty()}
 return <div className={s.block}>
 <Picker kind={slot==="eventVideo"?"video":"image"} label={key?originals[key][0]:"Miniatura del video"}
 destination={slot} required={!id||!!original?.asset&&!current?.media} id={id||original?.asset?.id||null}
 set={x=>change(x||null,site.multimedia.find(a=>a.id===x)?.alt||"")} onRestore={h=>change(h.media,h.alt)}/>
 {m?<Preview m={m}/>:path?<div className={s.preview}><Image src={path.replace("/media/files/","/admin/archivos/")} unoptimized width={480} height={260} alt={original?.alt||"Miniatura original"}/></div>:null}
 {slot!=="eventVideo"&&<label>Texto alternativo de esta posición
 <input maxLength={400} value={current?.alt??original?.alt??""} onChange={e=>change(id,e.target.value)}/></label>}
 <div className={s.actions}>
 {current&&<button type="button" className={s.row} onClick={()=>change(null)}>Recuperar original</button>}
 {assignments[slot]&&<button type="button" className={s.row} onClick={()=>change(saved?.media||null,saved?.alt)}>Cancelar cambio</button>}
 </div></div>
}
export function HomeMedia({dirty}:{dirty:()=>void}){
 const {site,assignments}=useMedia();
 const view={...site,positions:{...site.positions,...assignments}};
 return <div className={s.block}><h2>Imágenes de portada</h2>
 <p>Cambia solo esta posición. Los archivos originales se conservan. Para los vasos utiliza recortes verticales con fondo transparente.</p>
 <details><summary>Vista previa de los tres vasos</summary><div className={p.cups}>{(["blue","red","white"] as const).map(k=><Image key={k} src={placement(view,k).path.replace("/media/files/","/admin/archivos/")} unoptimized width={120} height={235} alt={originals[k][0]}/>)}</div></details>
 <div className={s.grid}>{(["facade","inside","ducks","events","blue","white","red","eventVideo"] as const).map(slot=><Assignment key={slot} slot={slot} dirty={dirty}/>)}</div></div>
}
