-- =====================================================================
-- Isoko: one-time Supabase setup.   Supabase dashboard -> SQL Editor -> New query -> paste -> Run
-- Run this AFTER `python manage.py migrate` has created the tables.
-- It is safe to run more than once.
-- =====================================================================

-- 1) PHOTO STORAGE ------------------------------------------------------
-- A public bucket: anyone can VIEW a photo by its link.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- Only logged-in users may UPLOAD, and only into a folder named after their own user id.
drop policy if exists "isoko upload own folder" on storage.objects;
create policy "isoko upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "isoko delete own files" on storage.objects;
create policy "isoko delete own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "isoko public read" on storage.objects;
create policy "isoko public read" on storage.objects
  for select using (bucket_id = 'listing-images');

-- 2) LOCK THE TABLES FROM THE BROWSER ----------------------------------
-- Supabase exposes every table in the "public" schema to the browser through its own
-- REST API (using the anon key). Our rules live in Django, so we switch Row Level
-- Security ON with NO policies: the browser gets nothing, Django (which connects as the
-- database owner) is not affected. This is what forces everything through the server.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- 3) CHECK ---------------------------------------------------------------
select count(*) as listings_in_database from public.market_listing;
