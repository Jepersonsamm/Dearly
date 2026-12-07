-- 1. Scheduled letter publishing & expiration processor + pg_cron schedule
-- 2. Server-side quota enforcement on letter_media (photos per letter & voice duration)

create or replace function public.process_due_letters()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_published_count integer := 0;
  v_expired_count integer := 0;
begin
  with published as (
    update public.letters
    set status = 'published',
        published_at = v_now
    where status = 'scheduled'
      and scheduled_at is not null
      and scheduled_at <= v_now
    returning id
  )
  select count(*) into v_published_count from published;

  with expired as (
    update public.letters
    set status = 'expired'
    where status = 'published'
      and expires_at is not null
      and expires_at <= v_now
    returning id
  )
  select count(*) into v_expired_count from expired;

  return jsonb_build_object(
    'publishedCount', v_published_count,
    'expiredCount', v_expired_count,
    'processedAt', v_now
  );
end;
$$;

revoke all on function public.process_due_letters() from public, anon, authenticated;
grant execute on function public.process_due_letters() to service_role;

do $$
begin
  create extension if not exists pg_cron with schema extensions;
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'process-due-letters';

  perform cron.schedule(
    'process-due-letters',
    '* * * * *',
    'select public.process_due_letters();'
  );
exception
  when others then
    raise notice 'Skipping pg_cron setup: %', sqlerrm;
end;
$$;

create or replace function public.enforce_letter_media_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_limits jsonb;
  v_max_photos integer;
  v_max_voice integer;
  v_photo_count integer;
begin
  select user_id into v_user_id
  from public.letters
  where id = new.letter_id;

  if v_user_id is null then
    raise exception 'Parent letter not found'
      using errcode = 'P0001';
  end if;

  v_limits := public.get_user_feature_limits(v_user_id);

  if new.media_type = 'image' then
    v_max_photos := coalesce((v_limits ->> 'max_photos_per_letter')::integer, 2);
    if v_max_photos >= 0 then
      select count(*) into v_photo_count
      from public.letter_media
      where letter_id = new.letter_id
        and media_type = 'image'
        and id <> new.id;

      if v_photo_count >= v_max_photos then
        raise exception 'Photo quota reached for your current plan (% photos max per letter)', v_max_photos
          using errcode = 'P0001';
      end if;
    end if;
  elsif new.media_type in ('voice', 'audio') then
    v_max_voice := coalesce((v_limits ->> 'max_voice_seconds')::integer, 60);
    if v_max_voice >= 0 and coalesce(new.duration_seconds, 0) > v_max_voice then
      raise exception 'Voice duration exceeds your current plan limit (% seconds max)', v_max_voice
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_letter_media_plan_limits on public.letter_media;
create trigger trg_enforce_letter_media_plan_limits
  before insert or update on public.letter_media
  for each row execute function public.enforce_letter_media_plan_limits();
