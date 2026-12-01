-- Private avatars: every operation remains scoped to the caller.
-- No service role is used by the application. Every replacement has a new URL.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',false,786432,array['image/webp']);

create policy avatars_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid()::text)
  and array_length(storage.foldername(name),1) = 1 and storage.extension(name) = 'webp');
create policy avatars_select_own on storage.objects for select to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy avatars_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));
-- No UPDATE policy: clients cannot overwrite existing objects or another user's image.
