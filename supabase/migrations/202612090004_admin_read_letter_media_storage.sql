-- Allow admins to read letter-images and letter-audio objects so admins can preview user letters with media
drop policy if exists "Users read own letter images" on storage.objects;
create policy "Users read own letter images"
  on storage.objects for select
  using (
    bucket_id = 'letter-images'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_admin()
    )
  );

drop policy if exists "Users read own letter audio" on storage.objects;
create policy "Users read own letter audio"
  on storage.objects for select
  using (
    bucket_id = 'letter-audio'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_admin()
    )
  );
