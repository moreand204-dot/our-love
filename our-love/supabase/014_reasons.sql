create table if not exists public.reasons (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 20000),
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.reasons enable row level security;
drop policy if exists rs_read on public.reasons;
create policy rs_read on public.reasons for select using (is_member());
drop policy if exists rs_ins on public.reasons;
create policy rs_ins on public.reasons for insert with check (is_member() and created_by = auth.uid());
drop policy if exists rs_upd on public.reasons;
create policy rs_upd on public.reasons for update using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists rs_del on public.reasons;
create policy rs_del on public.reasons for delete using (created_by = auth.uid());
