create table if not exists public.dreams (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 300),
  done_on date,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.dreams enable row level security;
drop policy if exists dr_read on public.dreams;
create policy dr_read on public.dreams for select using (is_member());
drop policy if exists dr_ins on public.dreams;
create policy dr_ins  on public.dreams for insert with check (is_member() and created_by = auth.uid());
drop policy if exists dr_upd on public.dreams;
create policy dr_upd  on public.dreams for update using (is_member()) with check (is_member());
drop policy if exists dr_del on public.dreams;
create policy dr_del  on public.dreams for delete using (created_by = auth.uid());
create or replace function public.guard_dream_update() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and old.created_by <> auth.uid()
     and (new.title <> old.title or new.note <> old.note or new.created_by <> old.created_by) then raise exception 'immutable'; end if;
  return new;
end $$;
drop trigger if exists dream_guard on public.dreams;
create trigger dream_guard before update on public.dreams for each row execute function public.guard_dream_update();
create or replace function public.send_miss_you() returns void
language plpgsql security definer set search_path = public as $$
declare p uuid;
begin
  if not is_member() then raise exception 'forbidden'; end if;
  select id into p from profiles where id <> auth.uid() limit 1;
  if p is null then return; end if;
  if exists (select 1 from notifications where actor_id = auth.uid() and type = 'miss_you' and created_at > now() - interval '30 seconds')
    then raise exception 'slow down'; end if;
  insert into notifications(recipient_id, actor_id, type) values (p, auth.uid(), 'miss_you');
end $$;
revoke all on function public.send_miss_you() from public, anon;
grant execute on function public.send_miss_you() to authenticated;
