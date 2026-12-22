-- Support Manual QRIS payments with uploaded proof + Admin Dearly Plus management

-- 1. Extend payments table with manual proof & admin review metadata
alter table public.payments
  add column if not exists proof_path text,
  add column if not exists sender_name text,
  add column if not exists note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;

-- Allow authenticated users to submit pending manual QRIS payment requests with proof
drop policy if exists "Users submit own manual QRIS payments" on public.payments;
create policy "Users submit own manual QRIS payments"
  on public.payments for insert
  with check (
    auth.uid() = user_id
    and provider = 'qris_manual'
    and status = 'pending'
    and subscription_id is null
    and paid_at is null
    and reviewed_at is null
    and reviewed_by is null
    and proof_path is not null
    and length(trim(proof_path)) > 0
    and amount = coalesce(
      (select price from public.subscription_plans where code = 'premium' limit 1),
      20000
    )
  );

-- 2. Private storage bucket for payment proof images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Users upload own payment proofs" on storage.objects;
create policy "Users upload own payment proofs"
  on storage.objects for insert
  with check (
    bucket_id = 'payment-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users and admins read payment proofs" on storage.objects;
create policy "Users and admins read payment proofs"
  on storage.objects for select
  using (
    bucket_id = 'payment-proofs'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_admin()
    )
  );

drop policy if exists "Admins delete payment proofs" on storage.objects;
create policy "Admins delete payment proofs"
  on storage.objects for delete
  using (
    bucket_id = 'payment-proofs'
    and public.is_admin()
  );

-- 3. Platform setting for Manual QRIS configuration
insert into public.platform_settings (key, value)
values (
  'manual_qris',
  '{
    "enabled": true,
    "qris_image_url": "",
    "merchant_name": "Dearly",
    "instructions_id": "Scan kode QRIS di atas via e-wallet (GoPay, OVO, DANA, ShopeePay) atau m-banking sesuai nominal, lalu unggah bukti transfer Anda.",
    "instructions_en": "Scan the QRIS code above using your e-wallet or mobile banking app for the exact amount, then upload your payment proof."
  }'::jsonb
)
on conflict (key) do nothing;

-- Re-enable Dearly Plus checkout if it was previously locked solely due to Midtrans maintenance seed
update public.platform_settings
set value = jsonb_set(
  jsonb_set(value, '{enabled}', 'false'::jsonb),
  '{block_checkout}',
  'false'::jsonb
),
updated_at = now()
where key = 'plus_maintenance'
  and (value ->> 'title_id') = 'Fitur Dearly Plus Sedang Dalam Pemeliharaan'
  and coalesce((value ->> 'block_checkout')::boolean, false) = true;
