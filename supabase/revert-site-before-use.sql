-- Solo antes de estrenar 7.3 y con autorización independiente. No elimina archivos ni el bucket.
begin;
select pg_advisory_xact_lock(72102,1);
lock table public.tg_media, public.tg_promotions, public.tg_business in access exclusive mode;
do $$ begin
 if exists(select from storage.objects where bucket_id='tragolandia-assets')
 or exists(select from public.tg_media where bytes<>0 or alt<>'' or season_id is not null or path like '/media/files/%')
 or exists(select from public.tg_business where settings<>'{}')
 or exists(select from public.tg_promotions where deal<>'{}' or video_id is not null)
 then raise exception 'Hay datos de 7.3. Conservar el esquema y revertir solo la aplicación.'; end if;
end $$;
drop policy tg_assets_read on storage.objects;
drop policy tg_assets_review on storage.objects;
drop policy tg_assets_upload on storage.objects;
drop policy tg_site_assets on public.tg_media;
drop trigger protect_asset on public.tg_media;
drop function tg_private.protect_asset();
drop function public.tg_save_site(text,text,jsonb);
drop function public.tg_site();
alter table public.tg_media drop column alt restrict,drop column bytes restrict,drop column season_id restrict;
alter table public.tg_business drop column settings restrict;
alter table public.tg_promotions drop column video_id restrict,drop column deal restrict;
commit;
