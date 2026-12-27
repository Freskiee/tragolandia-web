import type { Site } from "./model";
export const originals = {
 blue:["Vaso azul","/images/vaso-azul.png"],
 white:["Vaso con sombrilla","/images/vaso-sombrilla.png"],
 red:["Vaso rojo","/images/vaso-rojo.png"],
 facade:["Fachada","/images/inicio/fachada.webp",4],
 inside:["Interior y murales","/images/inicio/feria.webp",5],
 ducks:["Vitrina de patitos","/images/inicio/patitos.webp",6],
 events:["Eventos privados","/images/inicio/para-llevar.webp",7],
 eventVideo:["Video de eventos",""],
 social:["Imagen para compartir","/brand/feria-78.jpg"],
} as const;
export type Destination=keyof typeof originals;
export const originalFacade={path:originals.facade[1],alt:"Marquesina iluminada de Tragolandia sobre la entrada"};
export function placement(site:Site,key:Destination){
 const [label,path,index]=originals[key];
 const id=site.positions?.[key]?.media;
 const original=site.slots.find(s=>s.slot==="home"&&s.position===index)?.media_id;
 const asset=site.multimedia.find(m=>m.id===(id||original)&&m.active&&m.published);
 return {path:asset?.path||path,alt:site.positions?.[key]?.alt||asset?.alt||({facade:originalFacade.alt,events:"Dos bebidas con gomitas y escarchado en un portavasos de Tragolandia",inside:"Interior del local con murales de feria y luces de colores",ducks:"Colección de patitos de colores en la vitrina"} as Record<string,string>)[key]||label,asset};
}
export function facadePhoto(site:Site){return placement(site,"facade")}
