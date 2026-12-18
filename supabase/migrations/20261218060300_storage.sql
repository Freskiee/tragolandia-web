-- Crear el bucket PRIVADO tragolandia-images en Storage después de verificar el proyecto.
-- Estas reglas no crean buckets ni suben archivos. Solo afectan a ese bucket.
create policy tg_read_image on storage.objects for select to anon,authenticated using (
  bucket_id='tragolandia-images' and exists (
    select 1 from public.tg_media m where m.source='storage' and m.kind='image'
      and m.path=storage.objects.name
  )
);
create policy tg_manage_images on storage.objects for all to authenticated
using (bucket_id='tragolandia-images' and (select tg_private.is_admin()))
with check (
  bucket_id='tragolandia-images' and (select tg_private.is_admin())
  and name ~ '^catalog/[a-zA-Z0-9_/-]+[.](webp|avif|jpg|jpeg|png)$'
);
