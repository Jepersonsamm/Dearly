-- Enforce Free vs Dearly Plus plan quotas in PostgreSQL

create or replace function public.get_user_feature_limits(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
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
      "max_letters": 10,
      "max_photos_per_letter": 2,
      "max_voice_seconds": 60,
      "custom_music_upload": false,
      "premium_templates": false,
      "scheduled_send": false,
      "password_protection": true
    }'::jsonb
  );
$$;

create or replace function public.enforce_letter_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limits jsonb;
  v_max_letters integer;
  v_letter_count integer;
  v_allow_premium boolean;
  v_allow_scheduled boolean;
  v_is_tpl_premium boolean;
  v_is_track_premium boolean;
begin
  v_limits := public.get_user_feature_limits(new.user_id);
  v_max_letters := coalesce((v_limits ->> 'max_letters')::integer, 10);
  v_allow_premium := coalesce((v_limits ->> 'premium_templates')::boolean, false);
  v_allow_scheduled := coalesce((v_limits ->> 'scheduled_send')::boolean, false);

  if tg_op = 'INSERT' and v_max_letters >= 0 then
    select count(*) into v_letter_count
    from public.letters
    where user_id = new.user_id;

    if v_letter_count >= v_max_letters then
      raise exception 'Letter quota reached for your current plan (% letters max)', v_max_letters
        using errcode = 'P0001';
    end if;
  end if;

  if new.template_id is not null and (tg_op = 'INSERT' or new.template_id is distinct from old.template_id) then
    select is_premium into v_is_tpl_premium
    from public.letter_templates
    where id = new.template_id;

    if coalesce(v_is_tpl_premium, false) and not v_allow_premium then
      raise exception 'Premium templates require Dearly Plus'
        using errcode = 'P0001';
    end if;
  end if;

  if new.music_track_id is not null and (tg_op = 'INSERT' or new.music_track_id is distinct from old.music_track_id) then
    select is_premium into v_is_track_premium
    from public.music_tracks
    where id = new.music_track_id;

    if coalesce(v_is_track_premium, false) and not v_allow_premium then
      raise exception 'Premium music tracks require Dearly Plus'
        using errcode = 'P0001';
    end if;
  end if;

  if new.scheduled_at is not null
     and new.scheduled_at > now()
     and (tg_op = 'INSERT' or new.scheduled_at is distinct from old.scheduled_at)
     and not v_allow_scheduled then
    raise exception 'Scheduled publishing requires Dearly Plus'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_letter_plan_limits on public.letters;
create trigger trg_enforce_letter_plan_limits
  before insert or update on public.letters
  for each row execute function public.enforce_letter_plan_limits();
