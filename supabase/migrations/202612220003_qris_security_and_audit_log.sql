-- Extra Security Hardening:
-- 1. Remove SVG from template-assets storage bucket (allow only PNG, JPEG, WEBP)
-- 2. Add admin_audit_logs table + automatic trigger on public.platform_settings

-- 1. Restrict template-assets MIME types (no SVG to prevent stored XSS risks)
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'template-assets';

-- 2. Create immutable admin audit log table
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  table_name text not null,
  record_key text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

create index if not exists idx_admin_audit_logs_table_key
  on public.admin_audit_logs (table_name, record_key);

alter table public.admin_audit_logs enable row level security;

-- Admins can ONLY read audit logs (no INSERT/UPDATE/DELETE from client; written by trigger only)
drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  using (public.is_admin());

-- 3. Trigger function to automatically log every change to platform_settings (e.g., manual_qris, plus_maintenance)
create or replace function public.log_platform_settings_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.admin_audit_logs (actor_id, action, table_name, record_key, old_value, new_value)
    values (auth.uid(), 'INSERT', 'platform_settings', new.key, null, new.value);
    return new;
  elsif tg_op = 'UPDATE' then
    if old.value is distinct from new.value then
      insert into public.admin_audit_logs (actor_id, action, table_name, record_key, old_value, new_value)
      values (auth.uid(), 'UPDATE', 'platform_settings', new.key, old.value, new.value);
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.admin_audit_logs (actor_id, action, table_name, record_key, old_value, new_value)
    values (auth.uid(), 'DELETE', 'platform_settings', old.key, old.value, null);
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_audit_platform_settings on public.platform_settings;
create trigger trg_audit_platform_settings
  after insert or update or delete on public.platform_settings
  for each row execute function public.log_platform_settings_change();
