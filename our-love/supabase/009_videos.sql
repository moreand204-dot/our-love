alter table public.photos
  add column if not exists kind text not null default 'image' check (kind in ('image','video')),
  add column if not exists thumb_path text,
  add column if not exists mime text;
update storage.buckets set
  file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']
where id = 'media';
