create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists ps_sel on public.push_subscriptions;
create policy ps_sel on public.push_subscriptions for select using (user_id = auth.uid());
drop policy if exists ps_ins on public.push_subscriptions;
create policy ps_ins on public.push_subscriptions for insert with check (user_id = auth.uid());
drop policy if exists ps_upd on public.push_subscriptions;
create policy ps_upd on public.push_subscriptions for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ps_del on public.push_subscriptions;
create policy ps_del on public.push_subscriptions for delete using (user_id = auth.uid());
create extension if not exists pg_net with schema extensions;
create or replace function public.push_notify() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://eevfrnyvqdnltsuggras.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', '5f789f979aad2df31acab379997022ad497d099038547916'),
    body := jsonb_build_object('table', tg_table_name, 'record', to_jsonb(new)),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  return new;
end $$;
drop trigger if exists push_on_message on public.messages;
create trigger push_on_message after insert on public.messages for each row execute function public.push_notify();
drop trigger if exists push_on_notification on public.notifications;
create trigger push_on_notification after insert on public.notifications for each row execute function public.push_notify();
