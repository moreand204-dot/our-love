-- OUR LOVE — Phase 9: رحلتنا (التايم لاين) + صور الملفات الشخصية
-- شغّله بعد 001..007 من SQL Editor
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 600),
  happened_on date not null,
  kind text not null default 'moment' check (kind in ('first','moment','trip','gift','promise','celebration')),
  photo_path text,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists milestones_date_idx on public.milestones (happened_on);
alter table public.milestones enable row level security;
create policy ms_read on public.milestones for select using (is_member());
create policy ms_ins  on public.milestones for insert with check (is_member() and created_by = auth.uid());
create policy ms_upd  on public.milestones for update using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy ms_del  on public.milestones for delete using (created_by = auth.uid());

-- صورة الملف الشخصي: كل واحد يحدّث avatar_path بتاعه (لو سياسة تحديث الملف موجودة من قبل مش هتحتاج حاجة)
-- المسار بيكون <user_id>/avatar/<uuid>.<ext> داخل bucket اسمه media (سياسات التخزين الموجودة تكفي)
