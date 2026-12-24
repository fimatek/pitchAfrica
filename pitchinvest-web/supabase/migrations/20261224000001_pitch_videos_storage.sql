-- Bucket public pour les vidéos de pitch lorsque Cloudflare Stream
-- n'est pas encore activé. Le chemin commence par l'UUID du porteur.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pitch-videos',
  'pitch-videos',
  true,
  104857600,
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "pitch_videos_public_read" on storage.objects;
create policy "pitch_videos_public_read"
on storage.objects
for select
using (bucket_id = 'pitch-videos');

drop policy if exists "pitch_videos_owner_insert" on storage.objects;
create policy "pitch_videos_owner_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'pitch-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "pitch_videos_owner_update" on storage.objects;
create policy "pitch_videos_owner_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'pitch-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'pitch-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "pitch_videos_owner_delete" on storage.objects;
create policy "pitch_videos_owner_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'pitch-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
