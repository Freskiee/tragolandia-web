import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { localCatalog } from "../src/data/menu.ts";
import { alcoholFreeGroups } from "../src/types/menu.ts";
import { generateSeed,seedFile } from "./catalog-seed.mjs";

// Siempre en memoria. No se acepta ninguna URL ni credencial externa.
const db=new PGlite();
const sql=file=>readFileSync(new URL("../supabase/"+file,import.meta.url),"utf8");
const rows=async query=>(await db.query(query)).rows;
const count=async from=>(await rows("select count(*)::int n from "+from))[0].n;
const read=async()=>(await rows("select public.tg_catalog() as catalog"))[0].catalog;
const admin="00000000-0000-4000-8000-000000000001";
const visitor="00000000-0000-4000-8000-000000000002";
const role=async(id="")=>{
 await db.exec("reset role; set request.jwt.claim.sub='"+id+"'; set role "+(id?"authenticated":"anon"));
};
const denied=async query=>assert.rejects(db.query(query),{code:"42501"});
const seed=readFileSync(seedFile,"utf8").replaceAll("\r\n","\n");

async function test(){
 assert(seed===generateSeed(),"Regenera supabase/seed.sql con npm run catalog:seed");
 await db.exec(sql("tests/local-only.sql"));
 const files=readdirSync(new URL("../supabase/migrations/",import.meta.url)).filter(n=>n.endsWith(".sql")).sort();
 for(const file of files)await db.exec(sql("migrations/"+file));
 await db.exec(seed);
 await db.exec(seed);
 assert.equal(await count("pg_tables where schemaname in ('public','tg_private') and not rowsecurity"),0);
 await db.exec("insert into auth.users values ('"+admin+"'),('"+visitor+"'); insert into tg_private.admins(user_id,active) values ('"+admin+"',true)");
 const permissions = await rows(sql("tests/permissions.sql"));
 assert.equal(permissions.filter(p=>p.schema_name==="public").length,15);
 assert.equal(permissions.filter(p=>p.schema_name==="tg_private").length,1);
 for (const grant of permissions) {
   const visible = grant.schema_name === "public";
   assert(grant.rls && !grant.anon_write && !grant.signed_extra, grant.table_name);
   for (const field of ["anon_read","signed_read","signed_dml","read_policy","admin_policy"]) {
     assert.equal(grant[field],visible,grant.table_name+" / "+field);
   }
   assert.equal(Number(grant.policies),visible?(grant.table_name==="tg_media"?3:2):0,grant.table_name);
 }
 console.log("Permisos verificados en",permissions.length,"tablas.");
 await role();
 await denied('select public.tg_is_admin()');
 const catalog=await read();
 assert.deepEqual(catalog,localCatalog);
 assert.deepEqual(Object.fromEntries((await rows("select id,title from tg_subcategories order by position")).map(r=>[r.id,r.title])),alcoholFreeGroups);
 const options=catalog.products.reduce((n,p)=>n+(p.presentations.length||p.variants.length||1),0);
 console.log("Importación y lectura exactas:",catalog.products.length,"productos,",options,"opciones,",await count("tg_media"),"recursos.");
 assert.equal(await count("tg_hours"),7);
 assert.equal(await count("tg_promotions"),1);
 assert.equal(await count("tg_media where source='storage'"),0);
 await denied("update tg_products set price_mxn=0");
 await denied("select * from tg_private.admins");
 await denied("insert into storage.objects values ('tragolandia-images','catalog/test.webp')");
 await role(visitor);
 assert.deepEqual(await rows("select public.tg_is_admin() ok"),[{ok:false}]);
 assert.deepEqual(await read(),localCatalog);
 await denied("insert into tg_private.admins(user_id,active) values ('"+visitor+"',true)");
 await denied("insert into tg_categories(id,title) values ('test','test')");
 await denied("truncate tg_products");
 assert.equal((await rows("update tg_products set price_mxn=0 returning id")).length,0);
 assert.equal((await rows("delete from tg_business returning id")).length,0);
 await role(admin);
 assert.deepEqual(await rows("select public.tg_is_admin() ok"),[{ok:true}]);
 await denied("update tg_private.admins set active=false");
 await db.exec(`
   insert into tg_categories(id,title) values ('test','test');
   update tg_categories set title='edit' where id='test';
   delete from tg_categories where id='test';
   update tg_products set published=false where id='tg-090';
   update tg_products set active=false where id='tg-092';
   update tg_seasons set active=false where id='navidad';
   update tg_subcategories set published=false where id='jolly';
   update tg_categories set active=false where id='destilados';
   update tg_promotions set ends_at=now() - interval '1 day';
   insert into tg_ingredients(name) values ('test');
   insert into tg_product_ingredients(product_id,ingredient) values ('tg-090','test');
   insert into storage.objects values ('tragolandia-images','catalog/test.webp'),('tragolandia-images','catalog/draft.webp');
   insert into tg_media(id,kind,source,path,published) values
       ('test','image','storage','catalog/test.webp',true),
       ('draft','image','storage','catalog/draft.webp',true);
   update tg_products set image_id='test' where id='tg-001';
   update tg_products set image_id='draft' where id='tg-092';
 `);
 assert.equal(await count("tg_products"),localCatalog.products.length);
 assert.equal(await count("tg_categories where id='test'"),0);
 await denied("insert into storage.objects values ('tragolandia-images','catalog/test.mp4')");
 await denied("insert into storage.objects values ('other','catalog/test.webp')");
 for(const id of ["",visitor]){
   await role(id);
   const visible=await read();
   assert.deepEqual(visible.products.map(p=>p.id),localCatalog.products.filter(p=>
     !['tg-090','tg-092'].includes(p.id)&&p.season!=="navidad"&&p.subcategory!=="jolly"&&p.categoryId!=="destilados").map(p=>p.id));
   for(const hidden of ["tg_variants where product_id='tg-090'","tg_ingredients where name='test'",
    "tg_product_ingredients where product_id='tg-090'","tg_presentations where product_id='tg-092'",
    "tg_promotions","tg_media where id in ('mamalona','draft','image-caguama.webp','image-cafe-de-santa.webp')"]){
    assert.equal(await count(hidden),0,hidden);
   }
   assert.deepEqual(await rows("select name from storage.objects"),[{name:"catalog/test.webp"}]);
 }
 await db.exec("reset role; update tg_private.admins set active=false");
 await role(admin);
 assert.deepEqual(await rows("select public.tg_is_admin() ok"),[{ok:false}]);
 assert.equal((await rows("update tg_products set price_mxn=0 returning id")).length,0);
 console.log("RLS correcta para visitante, usuario, administrador y administrador revocado. Storage simulado.");
}
try {await test()} catch(error){
 console.error(error.message.slice(0,1400),error.detail??"",error.position??"",error.stack?.split("\n").filter(s=>s.includes('catalog-test')).join("\n"));process.exitCode=1;
} finally {await db.close()}
