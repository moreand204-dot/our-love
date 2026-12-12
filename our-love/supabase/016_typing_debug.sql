create table if not exists public.typing_pings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_at timestamptz not null default now()
);
alter table public.typing_pings enable row level security;
create or replace function public.send_typing() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := auth.uid(); p uuid;
begin
  if not is_member() then raise exception 'forbidden'; end if;
  select id into p from profiles where id <> me limit 1;
  if p is null then return; end if;
  insert into typing_pings (user_id, last_at) values (me, now())
    on conflict (user_id) do update set last_at = now() where typing_pings.last_at < now() - interval '90 seconds';
  if not found then return; end if;
  perform net.http_post(
    url := 'https://eevfrnyvqdnltsuggras.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', '5f789f979aad2df31acab379997022ad497d099038547916'),
    body := jsonb_build_object('table', 'typing', 'record', jsonb_build_object('sender_id', me, 'to', p)),
    timeout_milliseconds := 5000
  );
end $$;
revoke all on function public.send_typing() from public, anon;
grant execute on function public.send_typing() to authenticated;
create or replace function public.send_test_push() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_member() then raise exception 'forbidden'; end if;
  perform net.http_post(
    url := 'https://eevfrnyvqdnltsuggras.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', '5f789f979aad2df31acab379997022ad497d099038547916'),
    body := jsonb_build_object('table', 'test', 'record', jsonb_build_object('user_id', auth.uid())),
    timeout_milliseconds := 8000
  );
end $$;
revoke all on function public.send_test_push() from public, anon;
grant execute on function public.send_test_push() to authenticated;
create or replace function public.push_debug() returns table (status int, content text, err text, at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_member() then raise exception 'forbidden'; end if;
  return query select r.status_code, left(r.content, 300), r.error_msg, r.created from net._http_response r order by r.created desc limit 3;
end $$;
revoke all on function public.push_debug() from public, anon;
grant execute on function public.push_debug() to authenticated;
