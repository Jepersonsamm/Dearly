-- Dearly PostgreSQL Schema (PRD & ERD v1.0)
-- Extensions
create extension if not exists "pgcrypto";

-- Helper: updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  preferred_language text not null default 'id' check (preferred_language in ('id', 'en')),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    case when (new.raw_user_meta_data ->> 'preferred_language') in ('id', 'en')
      then (new.raw_user_meta_data ->> 'preferred_language')
      else 'id'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. LETTER_TEMPLATES
create table if not exists public.letter_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default 'romantic',
  thumbnail_path text,
  design_config jsonb not null default '{}'::jsonb,
  is_premium boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. MUSIC_TRACKS
create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null default 'Dearly Studio',
  storage_path text not null,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  is_premium boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. LETTERS
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  template_id uuid references public.letter_templates(id) on delete set null,
  music_track_id uuid references public.music_tracks(id) on delete set null,
  title text not null,
  recipient_name text not null default '',
  content text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'published', 'expired', 'archived', 'disabled')),
  design_config jsonb not null default '{}'::jsonb,
  share_token_hash text,
  password_hash text,
  scheduled_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  max_views integer check (max_views is null or max_views >= 0),
  view_count integer not null default 0 check (view_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_letters_updated_at
  before update on public.letters
  for each row execute function public.set_updated_at();

create index if not exists idx_letters_user_created on public.letters(user_id, created_at desc);
create index if not exists idx_letters_status on public.letters(status);
create unique index if not exists uq_letters_share_token_hash
  on public.letters(share_token_hash) where share_token_hash is not null;
create index if not exists idx_letters_expires_at on public.letters(expires_at) where expires_at is not null;

-- 5. LETTER_MEDIA
create table if not exists public.letter_media (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'audio', 'voice')),
  storage_path text not null,
  original_filename text not null default '',
  mime_type text not null default '',
  file_size bigint not null default 0 check (file_size >= 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_letter_media_letter_id on public.letter_media(letter_id);

-- 6. LETTER_RECIPIENTS
create table if not exists public.letter_recipients (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  recipient_name text not null,
  recipient_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_letter_recipients_letter_id on public.letter_recipients(letter_id);

-- 7. LETTER_EVENTS
create table if not exists public.letter_events (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  event_type text not null
    check (event_type in ('letter_published', 'letter_opened', 'envelope_opened', 'letter_viewed', 'audio_played')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_letter_events_letter_created on public.letter_events(letter_id, created_at desc);

-- 8. SUBSCRIPTION_PLANS
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  price integer not null default 0 check (price >= 0),
  currency text not null default 'IDR',
  feature_limits jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

-- 9. SUBSCRIPTIONS
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  status text not null check (status in ('active', 'canceled', 'expired', 'past_due', 'trialing')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_status on public.subscriptions(user_id, status);

-- 10. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  provider text not null,
  provider_reference text,
  amount integer not null check (amount >= 0),
  currency text not null default 'IDR',
  status text not null check (status in ('pending', 'paid', 'failed', 'refunded', 'expired')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_payments_provider_ref
  on public.payments(provider, provider_reference) where provider_reference is not null;

-- 11. LETTER_FAVORITES
create table if not exists public.letter_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  letter_id uuid not null references public.letters(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint uq_letter_favorites_user_letter unique (user_id, letter_id)
);

-- Atomic view increment RPC for Edge Functions (prevents race condition on max_views)
create or replace function public.consume_letter_view(p_letter_id uuid)
returns table (
  allowed boolean,
  new_view_count integer,
  reason text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_letter public.letters%rowtype;
begin
  select * into v_letter
  from public.letters
  where id = p_letter_id
  for update;

  if not found then
    return query select false, 0, 'not_found'::text;
    return;
  end if;

  if not v_letter.is_active or v_letter.status in ('disabled', 'archived', 'draft', 'scheduled') then
    return query select false, v_letter.view_count, 'unavailable'::text;
    return;
  end if;

  if v_letter.expires_at is not null and v_letter.expires_at <= now() then
    update public.letters set status = 'expired' where id = p_letter_id and status = 'published';
    return query select false, v_letter.view_count, 'expired'::text;
    return;
  end if;

  if v_letter.max_views is not null and v_letter.view_count >= v_letter.max_views then
    return query select false, v_letter.view_count, 'max_views_reached'::text;
    return;
  end if;

  update public.letters
  set view_count = view_count + 1
  where id = p_letter_id
  returning view_count into v_letter.view_count;

  return query select true, v_letter.view_count, 'ok'::text;
end;
$$;
