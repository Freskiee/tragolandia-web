// Solo genera un archivo. No lee credenciales, no abre conexiones.
import { writeFileSync, existsSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { localCatalog } from "../src/data/menu.ts";
import { alcoholFreeGroups } from "../src/types/menu.ts";
import { business, mapUrl } from "../src/data/business.ts";

export const seedFile = new URL("../supabase/seed.sql",import.meta.url);
const {products,categories,seasons}=localCatalog;
const media=new Map();

function checkFile(path){
 if(!existsSync(new URL("../public"+path,import.meta.url)))throw Error("Falta "+path);
 return path;
}
function asset(path, kind="image",title=null) {
 if(!path)return null;
 const id=kind==="video"?basename(path,".mp4"):kind+"-"+basename(path);
 if(media.has(id)&&media.get(id).path!==path)throw Error("Recurso ambiguo "+path);
 media.set(id,{id,kind,path:checkFile(path),title,poster_path:kind==="video"?checkFile(path.replace(/\.mp4$/,".webp")):null,published:true});
 return id;
}
function reel(clip){
 return clip?asset("/media/"+clip.id+".mp4","video",clip.title):null;
}

// Solo se indexan fragmentos inequívocos. Nunca se deducen recetas sin alcohol.
// Las alternativas se mantienen completas en ingredients_text.
function components({id,ingredients:text}){
 // En estas fichas los sabores son opciones o notas de degustación.
 if (id==="tg-045")return ["tequila","triple sec"];
 if (id==="tg-080")return [];
 if (id==="tg-090")return ["cerveza","gomitas"];
 if (/^tg-(06[5-9]|070)$/.test(id))return ["ron blanco","agua mineral","brocheta de gomitas"];
 if (id==="tg-057")return ["whisky","soda"];
 if (id==="tg-058")return ["whisky","energizante"];
 if(!text)return [];
 const terms=text.toLowerCase().replace('cerveza a elegir','cerveza').replace(/(?:[.] | )con bebida energética/,', bebida energética').split(/, |\. | y /).map(s=>s.replace(/\.$/,"").trim());
 return [...new Set(terms.filter(t=>t && !/\bo\b|\bcon\b|^su |^concentrado$|a elegir|en temporada|sorpresa|sabor| o$/.test(t)))];
}
function literal(value){
 if(value===null)return "null";
 if(typeof value==="boolean"||Number.isFinite(value))return String(value);
 if(typeof value!=="string"||value.includes("\0"))throw Error("Valor no admitido en seed");
 return "'"+value.replaceAll("'","''")+"'";
}
function insert(name,rows,keys){
 if(!rows.length)return "";
 const columns=Object.keys(rows[0]);
 const tuples=rows.map(row=>"  ("+columns.map(c=>literal(row[c])).join(", ")+")");
 return "insert into public.tg_"+name+" ("+columns.join(", ")+") values\n"+
  tuples.join(",\n")+"\non conflict ("+keys+") do nothing;\n";
}
export function generateSeed(){
 media.clear();
 const categoryRows=categories.map(({id,title,subtitle,image},position)=>({id,title,subtitle,image_id:asset(image),position,published:true}));
 const subcategories=Object.entries(alcoholFreeGroups).map(([id,title],position)=>({category_id:"sin-alcohol",id,title,position,published:true}));
 const items=products.map((p,position)=>({
  id:p.id,slug:p.slug,name:p.name,category_id:p.categoryId,subcategory_id:p.subcategory??null,group_name:p.group,
  description:p.description===p.ingredients?null:p.description,ingredients_text:p.ingredients,ingredients_pending:p.ingredientsPending,
  price_mxn:p.presentations.length?null:p.priceMXN,presentation:p.presentation,image_id:asset(p.image),video_id:reel(p.preparationVideo),
  contains_alcohol:p.containsAlcohol,availability:p.availability,featured:p.featured,season_id:p.season,active:p.active,published:true,position
 }));
 const other=products.flatMap(p=>p.relatedCategories.map((category_id,position)=>({product_id:p.id,category_id,position})));
 const formats=products.flatMap(p=>p.presentations.map((f,position)=>({product_id:p.id,name:f.name,price_mxn:f.priceMXN,position,published:true})));
 const variants=products.flatMap(p=>p.variants.map((name,position)=>{
  const info=p.variantDetails?.[name];
  return {product_id:p.id,name,display_name:info?.name??null,slug:info?.slug??null,image_id:asset(info?.image),position,published:true};
 }));
 const links=products.flatMap(p=>components(p).map((ingredient,position)=>({product_id:p.id,ingredient,position})));
 const ingredients=[...new Set(links.map(l=>l.ingredient))].sort().map(name=>({name}));
 // Valores públicos de Footer, Fair y Reels en la fecha de la carga inicial.
 const business_id="tragolandia";
 const shop={id:business_id,name:"Tragolandia",phone:business.phone,whatsapp:business.whatsapp,address:business.address,
  instagram:business.instagram,facebook:business.facebook,facebook_url:business.facebookUrl,tiktok:business.tiktok,map_url:mapUrl,published:true};
 const hours=[1,2,3,4,5,6,7].map(iso_day=>{
  const late=iso_day===5||iso_day===6;
  return {business_id,iso_day,opens:iso_day===1?null:late?"13:00":"15:00",closes:iso_day===1?null:late?"01:00":"22:00",next_day:late};
 });
 const promo={id:"patito-premiado",title:"Patito premiado",description:"Cada bebida es un boleto. Elige un patito para adoptar y busca la marca del premio.",terms:"¡Si te toca el marcado, tu bebida sale gratis!",image_id:asset("/images/inicio/patito-premiado.webp"),published:true};
 const gallery=[
  ["logo",asset("/images/tragolandia.png")],["song",asset("/media/tragolandia.mp3","audio","Canción de Tragolandia")],
  ["reel",reel({id:"patitos",title:"La feria de los patos"})],["reel",reel({id:"queretaro",title:"Querétaro al anochecer"})],
  ...["fachada","feria","patitos","para-llevar"].map(id=>["home",asset("/images/inicio/"+id+".webp")])
 ].map(([slot,media_id],position)=>({business_id,media_id,slot,position}));
 return [
  "-- Tragolandia. Generado con npm run catalog:seed. Solo carga inicial en proyecto confirmado.",
  "begin;\nset local standard_conforming_strings = on;",
  insert("media",[...media.values()],"id"),
  insert("categories",categoryRows,"id"),
  insert("subcategories",subcategories,"category_id,id"),
  insert("seasons",seasons.map((s,position)=>({...s,position,published:true})),"id"),
  insert("products",items,"id"),
  insert("product_categories",other,"product_id,category_id"),
  insert("presentations",formats,"product_id,name"),
  insert("variants",variants,"product_id,name"),
  insert("ingredients",ingredients,"name"),
  insert("product_ingredients",links,"product_id,ingredient"),
  insert("business",[shop],"id"),insert("hours",hours,"business_id,iso_day"),
  insert("business_media",gallery,"business_id,media_id"),
  insert("promotions",[promo],"id"),
  "commit;\n"
 ].join("\n");
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 writeFileSync(seedFile,generateSeed());
 console.log("supabase/seed.sql generado con",products.length,"productos y",media.size,"recursos locales.");
}
