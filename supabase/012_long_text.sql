alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check check (char_length(body) <= 20000);
alter table public.milestones drop constraint if exists milestones_description_check;
alter table public.milestones add constraint milestones_description_check check (char_length(description) <= 20000);
alter table public.dreams drop constraint if exists dreams_note_check;
alter table public.dreams add constraint dreams_note_check check (char_length(note) <= 20000);
