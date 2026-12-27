import {getCatalog} from "@/lib/catalog";
import {placement} from "@/lib/site/facade";
import {adminClient} from "@/lib/admin/client";
import {bucket} from "@/lib/site/file";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
const sharp:typeof import("sharp").default=process.getBuiltinModule("node:module").createRequire(process.cwd()+"/package.json")("sharp");

export async function GET(){
 const headers={"Content-Type":"image/jpeg","Cache-Control":"public,max-age=60"};
 try{
  const {site}=await getCatalog();
  const path=site && placement(site,"social").asset?.path;
  if(path){
   const bytes=path.startsWith("/media/files/")?
    await adminClient("panel",{getAll:()=>[],setAll:()=>{}}).storage.from(bucket).download(path.slice(13)).then(async r=>r.data?.arrayBuffer()):
    /^\/images\/[\w/-]+\.(webp|png|jpg)$/.test(path)?await readFile(join(process.cwd(),"public",path)):null;
   if(bytes){
    const image=await sharp(bytes).resize(1200,630,{fit:"contain",background:"#070e29"}).flatten({background:"#070e29"}).jpeg({quality:90}).toBuffer();
    return new Response(new Uint8Array(image),{headers});
   }
  }
 }catch{/* El original sigue disponible durante una interrupción. */}
 return new Response(new Uint8Array(await readFile(join(process.cwd(),"public/brand/feria-78.jpg"))),{headers});
}
