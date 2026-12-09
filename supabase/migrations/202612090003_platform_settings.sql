-- Platform-wide configurable settings (e.g., Dearly Plus maintenance & announcement banner)
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;

drop policy if exists "Anyone can read platform settings" on public.platform_settings;
create policy "Anyone can read platform settings"
  on public.platform_settings for select
  using (true);

drop policy if exists "Admins manage platform settings" on public.platform_settings;
create policy "Admins manage platform settings"
  on public.platform_settings for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.platform_settings (key, value)
values (
  'plus_maintenance',
  '{
    "enabled": true,
    "banner_enabled": true,
    "block_checkout": true,
    "title_id": "Fitur Dearly Plus Sedang Dalam Pemeliharaan",
    "message_id": "Upgrade & pembayaran baru Dearly Plus sedang dalam tahap pemeliharaan sistem pembayaran. Anda tetap dapat membuat dan membagikan surat gratis seperti biasa.",
    "title_en": "Dearly Plus Upgrade Under Maintenance",
    "message_en": "New Dearly Plus upgrades and payments are temporarily under maintenance. You can still write and share free letters as usual."
  }'::jsonb
)
on conflict (key) do nothing;
