-- Security Hardening for Referral Program & Profiles
-- 1. Prevent direct client tampering with sensitive profile columns (role, referral_code, referred_by, bonus_letter_slots)
-- 2. Add row-level FOR UPDATE locking in apply_referral_code to prevent milestone race conditions
-- 3. Restrict RPC execute permissions explicitly to authenticated users

-- 1. Tighten RLS UPDATE policy on public.profiles
-- Note: SECURITY DEFINER functions (apply_referral_code, get_my_referral_summary) and service_role
-- bypass RLS when updating referral columns, while direct PostgREST calls from authenticated users
-- are strictly checked against their existing values.
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role is not distinct from (select p.role from public.profiles p where p.id = auth.uid())
      and referral_code is not distinct from (select p.referral_code from public.profiles p where p.id = auth.uid())
      and referred_by is not distinct from (select p.referred_by from public.profiles p where p.id = auth.uid())
      and bonus_letter_slots is not distinct from (select p.bonus_letter_slots from public.profiles p where p.id = auth.uid())
    )
  );

-- 2. Harden apply_referral_code with FOR UPDATE row locks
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

  -- Optional anti-farming check (uncomment if "Confirm email" is enabled in Supabase Auth):
  -- if not exists (select 1 from auth.users where id = v_user_id and email_confirmed_at is not null) then
  --   raise exception 'Silakan verifikasi email Anda terlebih dahulu sebelum menggunakan kode referral.' using errcode = 'P0001';
  -- end if;

  if length(v_clean_code) < 4 then
    raise exception 'Kode referral tidak valid.' using errcode = 'P0001';
  end if;

  -- Lock current user profile row to prevent concurrent duplicate claims
  select * into v_me
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    raise exception 'Profil tidak ditemukan.' using errcode = 'P0001';
  end if;

  if v_me.referred_by is not null then
    raise exception 'Akun Anda sudah pernah menggunakan kode referral.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.referrals where referred_id = v_user_id) then
    raise exception 'Akun Anda sudah pernah menggunakan kode referral.' using errcode = 'P0001';
  end if;

  -- Lock referrer profile row to prevent race conditions on the every-3-referrals milestone
  select * into v_referrer
  from public.profiles
  where upper(referral_code) = v_clean_code
  limit 1
  for update;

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
      limit 1
      for update;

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

-- 3. Restrict RPC execute permissions explicitly
revoke all on function public.apply_referral_code(text) from public, anon;
grant execute on function public.apply_referral_code(text) to authenticated;

revoke all on function public.get_my_referral_summary() from public, anon;
grant execute on function public.get_my_referral_summary() to authenticated;
