alter table public.tags
  add column if not exists image_media_id bigint;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tags_image_media_id_fkey'
      and conrelid = 'public.tags'::regclass
  ) then
    alter table public.tags
      add constraint tags_image_media_id_fkey
      foreign key (image_media_id)
      references public.media_library(id)
      on delete set null;
  end if;
end
$$;

notify pgrst, 'reload schema';
