create or replace function public.log_and_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor uuid := auth.uid(); other uuid; k text; j jsonb := to_jsonb(new);
begin
  if tg_table_name = 'posts' and j->>'visibility' = 'private' then return new; end if;
  k := case tg_table_name when 'posts' then 'new_post' else 'new_section' end;
  insert into activity_logs(actor_id, action, entity, entity_id) values (actor, 'insert', tg_table_name, new.id);
  select id into other from profiles where id <> actor limit 1;
  if other is not null then
    insert into notifications(recipient_id, actor_id, type, ref_id, payload)
    values (other, actor, k, new.id, jsonb_build_object('title', coalesce(j->>'title', '')));
  end if;
  return new;
end $$;
