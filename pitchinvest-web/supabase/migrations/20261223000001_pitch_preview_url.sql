-- URL MP4 de lecture / prévisualisation (clips de test ou CDN hors Stream).
-- Cloudflare Stream reste la voie de production via stream_video_id.

alter table public.pitches
  add column if not exists preview_url text;
