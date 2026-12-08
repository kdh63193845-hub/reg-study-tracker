create table public.reg_workspace (
  user_id uuid not null default auth.uid() references auth.users(id),
  kind text not null check (kind in ('attempt', 'review', 'handwriting', 'book', 'lecture')),
  record_key text not null check (length(record_key) between 1 and 400),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  primary key (user_id, kind, record_key)
);
alter table public.reg_workspace enable row level security;
revoke all on public.reg_workspace from public, anon;
grant select, insert, update on public.reg_workspace to authenticated;
create policy reg_workspace_owner on public.reg_workspace for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reg-private-materials', 'reg-private-materials', false, 52428800,
        array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
create policy reg_materials_read on storage.objects for select to authenticated
  using (bucket_id = 'reg-private-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy reg_materials_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'reg-private-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
