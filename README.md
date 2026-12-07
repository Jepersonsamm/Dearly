# Dearly — Digital Love Letters

> *A little letter, a lot of feelings.*

Dearly adalah aplikasi web untuk membuat dan membagikan surat digital yang personal, interaktif, dan ekspresif. Dibangun mengikuti `dearly-prd-erd.md`.

## Menjalankan Secara Lokal (Mode Demo Otomatis)

Jika `.env` belum diisi kredensial Supabase, aplikasi otomatis berjalan dalam **Demo Mode** lokal (menggunakan `localStorage` dengan template, musik latar Web Audio, surat contoh `/letter/demo-love-letter`, serta akun `demo@dearly.app` dan `admin@dearly.app`).

```bash
npm install
npm run dev
```

## Menghubungkan ke Supabase

1. Salin `.env.example` menjadi `.env` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
2. Jalankan migrasi SQL & seed data di Supabase:
   - `supabase/migrations/202612070001_initial_schema.sql`
   - `supabase/migrations/202612070002_rls_and_storage.sql`
   - `supabase/seed.sql`
3. Deploy Edge Functions di `supabase/functions/`:
   - `publish-letter`
   - `get-public-letter`
   - `unlock-letter`
   - `send-letter-notification`
   - `process-scheduled-letters`
   - `payment-webhook`

## Pengujian & Build

```bash
npm run build
npm test
```
