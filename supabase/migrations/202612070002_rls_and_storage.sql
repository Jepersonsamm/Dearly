-- Dearly Row Level Security (RLS) & Storage Buckets
-- Helper: check if current authenticated user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.letter_templates enable row level security;
alter table public.music_tracks enable row level security;
alter table public.letters enable row level security;
alter table public.letter_media enable row level security;
alter table public.letter_recipients enable row level security;
alter table public.letter_events enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.letter_favorites enable row level security;

-- PROFILES
create policy "Users can view own profile or admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()))
    or public.is_admin()
  );

-- LETTER_TEMPLATES (Publicly readable when active; admin manages all)
create policy "Active templates are readable"
  on public.letter_templates for select
  using (is_active = true or public.is_admin());

create policy "Admins manage templates"
  on public.letter_templates for all
  using (public.is_admin())
  with check (public.is_admin());

-- MUSIC_TRACKS (Authenticated & public read active; admin manages all)
create policy "Active music tracks are readable"
  on public.music_tracks for select
  using (is_active = true or public.is_admin());

create policy "Admins manage music tracks"
  on public.music_tracks for all
  using (public.is_admin())
  with check (public.is_admin());

-- LETTERS (NO public SELECT! Only owner or admin; public recipients go via Edge Function)
create policy "Owners and admins can select letters"
  on public.letters for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Owners can insert own letters"
  on public.letters for insert
  with check (auth.uid() = user_id);

create policy "Owners and admins can update letters"
  on public.letters for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

create policy "Owners and admins can delete letters"
  on public.letters for delete
  using (auth.uid() = user_id or public.is_admin());

-- LETTER_MEDIA
create policy "Owners and admins can select letter_media"
  on public.letter_media for select
  using (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and (l.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Owners can insert letter_media"
  on public.letter_media for insert
  with check (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and l.user_id = auth.uid()
    )
  );

create policy "Owners can delete letter_media"
  on public.letter_media for delete
  using (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and (l.user_id = auth.uid() or public.is_admin())
    )
  );

-- LETTER_RECIPIENTS
create policy "Owners and admins manage letter_recipients"
  on public.letter_recipients for all
  using (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and (l.user_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and (l.user_id = auth.uid() or public.is_admin())
    )
  );

-- LETTER_EVENTS (Owner reads; backend service_role writes public events)
create policy "Owners and admins read letter_events"
  on public.letter_events for select
  using (
    exists (
      select 1 from public.letters l
      where l.id = letter_id and (l.user_id = auth.uid() or public.is_admin())
    )
  );

-- SUBSCRIPTION_PLANS
create policy "Active subscription plans readable"
  on public.subscription_plans for select
  using (is_active = true or public.is_admin());

create policy "Admins manage subscription plans"
  on public.subscription_plans for all
  using (public.is_admin())
  with check (public.is_admin());

-- SUBSCRIPTIONS (Users read own; service_role/admin mutates)
create policy "Users read own subscriptions or admin"
  on public.subscriptions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins manage subscriptions"
  on public.subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

-- PAYMENTS (Users read own; service_role/admin mutates)
create policy "Users read own payments or admin"
  on public.payments for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins manage payments"
  on public.payments for all
  using (public.is_admin())
  with check (public.is_admin());

-- LETTER_FAVORITES
create policy "Users manage own favorites"
  on public.letter_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- STORAGE BUCKETS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('letter-images', 'letter-images', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('letter-audio', 'letter-audio', false, 15728640, array['audio/webm', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/ogg', 'audio/wav']),
  ('music-library', 'music-library', false, 20971520, array['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav']),
  ('template-assets', 'template-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

-- Storage RLS: users store files under `<user_id>/<letter_id>/<uuid>.<ext>`
create policy "Users upload own letter images"
  on storage.objects for insert
  with check (
    bucket_id = 'letter-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users read own letter images"
  on storage.objects for select
  using (
    bucket_id = 'letter-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete own letter images"
  on storage.objects for delete
  using (
    bucket_id = 'letter-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users upload own letter audio"
  on storage.objects for insert
  with check (
    bucket_id = 'letter-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users read own letter audio"
  on storage.objects for select
  using (
    bucket_id = 'letter-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete own letter audio"
  on storage.objects for delete
  using (
    bucket_id = 'letter-audio'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Public read template assets"
  on storage.objects for select
  using (bucket_id = 'template-assets');

create policy "Admins manage template and music storage"
  on storage.objects for all
  using (
    bucket_id in ('template-assets', 'music-library')
    and public.is_admin()
  )
  with check (
    bucket_id in ('template-assets', 'music-library')
    and public.is_admin()
  );
