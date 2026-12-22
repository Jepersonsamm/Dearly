-- Referral Program: unique referral codes, bonus letter slots, and 7-day Dearly Plus milestone rewards

-- 1. Extend profiles with referral fields
alter table public.profiles
  add column if not exists referral_code text,
  add column if not exists referred_by uuid references public.profiles(id) on delete set null,
  add column if not exists bonus_letter_slots integer not null default 0;

-- Unique index on referral_code (case-insensitive via uppercase enforcement)
create unique index if not exists idx_profiles_referral_code_unique
  on public.profiles (upper(referral_code))
  where referral_code is not null;

-- Helper: generate a unique DEAR-XXXXXX code
create or replace function public.generate_unique_referral_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i integer;
  v_exists boolean;
begin
  loop
    v_code := 'DEAR-';
    for v_i in 1..6 loop
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars))::integer + 1, 1);
    end loop;

    select exists (
      select 1 from public.profiles where upper(referral_code) = v_code
    ) into v_exists;

    exit when not v_exists;
  end loop;

  return v_code;
end;
$$;

-- Trigger to auto-assign referral_code on profile insert
create or replace function public.assign_referral_code()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.referral_code is null or length(trim(new.referral_code)) = 0 then
    new.referral_code := public.generate_unique_referral_code();
  else
    new.referral_code := upper(trim(new.referral_code));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assign_referral_code on public.profiles;
create trigger trg_assign_referral_code
  before insert on public.profiles
  for each row execute function public.assign_referral_code();

-- Backfill existing profiles without a referral code
do $$
declare
  r record;
begin
  for r in select id from public.profiles where referral_code is null or length(trim(referral_code)) = 0 loop
    update public.profiles
    set referral_code = public.generate_unique_referral_code()
    where id = r.id;
  end loop;
end;
$$;

-- 2. Create referrals table
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null unique references public.profiles(id) on delete cascade,
  referral_code text not null,
  status text not null default 'rewarded' check (status in ('pending', 'rewarded')),
  bonus_slots_awarded integer not null default 1,
  plus_days_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_referrals_referrer_id on public.referrals(referrer_id);

alter table public.referrals enable row level security;

drop policy if exists "Users read own referrals" on public.referrals;
create policy "Users read own referrals"
  on public.referrals for select
  using (auth.uid() = referrer_id or auth.uid() = referred_id or public.is_admin());

-- Prevent direct client tampering with bonus_letter_slots / referred_by / referral_code
-- (All updates happen via security definer RPCs)

-- 3. Update get_user_feature_limits to include bonus_letter_slots on max_letters
create or replace function public.get_user_feature_limits(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_limits jsonb;
  v_bonus integer := 0;
  v_max_letters integer;
begin
  select coalesce(
    (
      select sp.feature_limits
      from public.subscriptions s
      join public.subscription_plans sp on sp.id = s.plan_id
      where s.user_id = p_user_id
        and s.status = 'active'
        and (s.ends_at is null or s.ends_at > now())
      order by s.created_at desc
      limit 1
    ),
    (
      select feature_limits
      from public.subscription_plans
      where code = 'free'
      limit 1
    ),
    '{
      "max_letters": 3,
      "max_photos_per_letter": 2,
      "max_voice_seconds": 60,
      "custom_music_upload": false,
      "premium_templates": false,
      "scheduled_send": false,
      "password_protection": true
    }'::jsonb
  ) into v_limits;

  select coalesce(bonus_letter_slots, 0)
  into v_bonus
  from public.profiles
  where id = p_user_id;

  v_max_letters := coalesce((v_limits ->> 'max_letters')::integer, 3);
  if v_max_letters >= 0 and v_bonus > 0 then
    v_limits := jsonb_set(v_limits, '{max_letters}', to_jsonb(v_max_letters + v_bonus), true);
  end if;

  return v_limits;
end;
$$;

-- 4. RPC: apply_referral_code (single use, no self-referral, awards +1 slot each & +7 days Plus every 3 referrals)
create or replace function public.apply_referral_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_clean_code text := upper(trim(coalesce(p_code, '')));
  v_referrer public.profiles%rowtype;
  v_me public.profiles%rowtype;
  v_referral_count integer := 0;
  v_plus_days integer := 0;
  v_premium_plan_id uuid;
  v_existing_sub public.subscriptions%rowtype;
  v_new_ends_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if length(v_clean_code) < 4 then
    raise exception 'Kode referral tidak valid.' using errcode = 'P0001';
  end if;

  select * into v_me from public.profiles where id = v_user_id;
  if not found then
    raise exception 'Profil tidak ditemukan.' using errcode = 'P0001';
  end if;

  if v_me.referred_by is not null then
    raise exception 'Akun Anda sudah pernah menggunakan kode referral.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.referrals where referred_id = v_user_id) then
    raise exception 'Akun Anda sudah pernah menggunakan kode referral.' using errcode = 'P0001';
  end if;

  select * into v_referrer
  from public.profiles
  where upper(referral_code) = v_clean_code
  limit 1;

  if not found then
    raise exception 'Kode referral tidak ditemukan.' using errcode = 'P0001';
  end if;

  if v_referrer.id = v_user_id then
    raise exception 'Anda tidak dapat menggunakan kode referral Anda sendiri.' using errcode = 'P0001';
  end if;

  -- Check referrer's current rewarded referrals count
  select count(*) into v_referral_count
  from public.referrals
  where referrer_id = v_referrer.id and status = 'rewarded';

  -- Every 3rd referral awards +7 days Dearly Plus to the referrer
  if ((v_referral_count + 1) % 3) = 0 then
    v_plus_days := 7;
    select id into v_premium_plan_id
    from public.subscription_plans
    where code = 'premium'
    limit 1;

    if v_premium_plan_id is not null then
      select * into v_existing_sub
      from public.subscriptions
      where user_id = v_referrer.id
        and status = 'active'
        and plan_id = v_premium_plan_id
        and (ends_at is null or ends_at > now())
      order by created_at desc
      limit 1;

      if found and v_existing_sub.ends_at is not null then
        v_new_ends_at := v_existing_sub.ends_at + interval '7 days';
        update public.subscriptions
        set ends_at = v_new_ends_at
        where id = v_existing_sub.id;
      elsif not found then
        insert into public.subscriptions (user_id, plan_id, status, starts_at, ends_at)
        values (v_referrer.id, v_premium_plan_id, 'active', now(), now() + interval '7 days');
      end if;
    end if;
  end if;

  -- Record referral
  insert into public.referrals (
    referrer_id,
    referred_id,
    referral_code,
    status,
    bonus_slots_awarded,
    plus_days_awarded
  ) values (
    v_referrer.id,
    v_user_id,
    v_clean_code,
    'rewarded',
    1,
    v_plus_days
  );

  -- Update both profiles with +1 bonus letter slot (capped at 20 for referrer bonus safety)
  update public.profiles
  set bonus_letter_slots = least(coalesce(bonus_letter_slots, 0) + 1, 20),
      updated_at = now()
  where id = v_referrer.id;

  update public.profiles
  set referred_by = v_referrer.id,
      bonus_letter_slots = coalesce(bonus_letter_slots, 0) + 1,
      updated_at = now()
  where id = v_user_id;

  return jsonb_build_object(
    'success', true,
    'referrer_name', v_referrer.display_name,
    'bonus_slots_awarded', 1,
    'plus_days_awarded', v_plus_days
  );
end;
$$;

grant execute on function public.apply_referral_code(text) to authenticated;

-- 5. RPC: get_my_referral_summary
create or replace function public.get_my_referral_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_me public.profiles%rowtype;
  v_total_referred integer := 0;
  v_total_plus_days integer := 0;
  v_referrals jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_me from public.profiles where id = v_user_id;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0001';
  end if;

  if v_me.referral_code is null or length(trim(v_me.referral_code)) = 0 then
    v_me.referral_code := public.generate_unique_referral_code();
    update public.profiles set referral_code = v_me.referral_code where id = v_user_id;
  end if;

  select
    count(*),
    coalesce(sum(r.plus_days_awarded), 0),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'referred_name', coalesce(p.display_name, 'Teman Dearly'),
          'status', r.status,
          'bonus_slots_awarded', r.bonus_slots_awarded,
          'plus_days_awarded', r.plus_days_awarded,
          'created_at', r.created_at
        )
        order by r.created_at desc
      ),
      '[]'::jsonb
    )
  into v_total_referred, v_total_plus_days, v_referrals
  from public.referrals r
  left join public.profiles p on p.id = r.referred_id
  where r.referrer_id = v_user_id;

  return jsonb_build_object(
    'referral_code', v_me.referral_code,
    'bonus_letter_slots', coalesce(v_me.bonus_letter_slots, 0),
    'referred_by', v_me.referred_by,
    'total_referred', v_total_referred,
    'total_plus_days_earned', v_total_plus_days,
    'next_plus_milestone_progress', (v_total_referred % 3),
    'referrals', v_referrals
  );
end;
$$;

grant execute on function public.get_my_referral_summary() to authenticated;
