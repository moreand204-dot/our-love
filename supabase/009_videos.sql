-- OUR LOVE — Phase 10: دعم الفيديوهات في الألبوم (شغّله بعد 008)
alter table public.photos
  add column if not exists kind text not null default 'image' check (kind in ('image','video')),
  add column if not exists thumb_path text,
  add column if not exists mime text;
-- السماح بالفيديو في bucket الميديا (الحد 50MB للملف: ده سقف الخطة المجانية في Supabase)
update storage.buckets set
  file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']
where id = 'media';
-- ملاحظة: لو الحد العام للمشروع أقل من 50MB زوّده من Project Settings > Storage > Global file size limit
