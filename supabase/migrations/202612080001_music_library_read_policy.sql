-- Allow authenticated users to create signed URLs / preview tracks uploaded to music-library
drop policy if exists "Authenticated users read music library" on storage.objects;
create policy "Authenticated users read music library"
  on storage.objects for select
  using (
    bucket_id = 'music-library'
    and auth.role() = 'authenticated'
  );
