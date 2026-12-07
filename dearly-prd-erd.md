# Dearly --- Product Requirements Document (PRD) & Entity Relationship Diagram (ERD)

**Nama produk:** Dearly -- Digital Love Letters\
**Tagline:** *A little letter, a lot of feelings.*\
**Versi dokumen:** 1.0\
**Status:** Draft untuk validasi dan implementasi\
**Bahasa produk:** Bahasa Indonesia dan English\
**Target platform:** Web responsif (desktop dan mobile)

------------------------------------------------------------------------

# 1. Ringkasan Produk

Dearly adalah aplikasi web untuk membuat dan membagikan surat digital
yang personal, interaktif, dan ekspresif. Pengguna dapat menulis surat,
memilih template, mengatur tampilan, menambahkan foto, musik, serta
pesan suara, kemudian membagikannya melalui tautan khusus.

Penerima dapat membuka tautan tanpa harus membuat akun. Mereka akan
melihat pengalaman interaktif berupa amplop digital yang dapat dibuka,
diikuti animasi kertas surat dan konten surat.

Dearly ditujukan untuk berbagai hubungan personal: pasangan, gebetan,
sahabat, teman, dan keluarga.

## 1.1 Tujuan Produk

-   Memudahkan pengguna menyampaikan perasaan melalui surat digital yang
    menarik.
-   Memberikan pengalaman penerimaan surat yang lebih personal daripada
    pesan teks biasa.
-   Menyediakan editor yang mudah digunakan tanpa kemampuan desain atau
    pemrograman.
-   Mendukung konten multimedia seperti foto, musik, dan pesan suara.
-   Membangun produk freemium yang dapat dikembangkan menjadi layanan
    berlangganan.

## 1.2 Nilai Utama

1.  **Personal:** surat dapat disesuaikan dengan penerima dan momen.
2.  **Emosional:** animasi amplop dan surat membuat pengalaman membuka
    surat lebih berkesan.
3.  **Mudah dibagikan:** surat dapat diakses melalui tautan unik.
4.  **Multimedia:** pengguna dapat menambahkan foto, musik, dan rekaman
    suara.
5.  **Lintas bahasa:** antarmuka tersedia dalam Bahasa Indonesia dan
    English.

------------------------------------------------------------------------

# 2. Target Pengguna dan Peran

## 2.1 Target Pengguna

-   Pasangan atau suami/istri.
-   Gebetan atau orang yang disukai.
-   Sahabat dan teman.
-   Anggota keluarga.
-   Siapa pun yang ingin mengirim pesan personal dalam bentuk surat
    digital.

## 2.2 Peran Pengguna

  -----------------------------------------------------------------------
  Peran                   Deskripsi               Hak akses utama
  ----------------------- ----------------------- -----------------------
  Guest / Recipient       Penerima surat yang     Membuka surat yang
                          membuka tautan          diizinkan, memasukkan
                                                  password jika diminta,
                                                  memutar media

  Registered User         Pengguna yang memiliki  Membuat, mengedit,
                          akun                    mengelola, dan
                                                  membagikan surat
                                                  miliknya

  Admin                   Pengelola platform      Mengelola pengguna,
                                                  template, musik, paket,
                                                  transaksi, dan laporan
  -----------------------------------------------------------------------

**Catatan:** Free dan Premium merupakan status paket/berlangganan
pengguna, bukan role atau peran keamanan.

------------------------------------------------------------------------

# 3. Ruang Lingkup Produk

## 3.1 Fitur Utama (MVP / P0)

-   Registrasi, login, logout, dan reset password.
-   Dashboard pengguna.
-   Membuat, mengedit, menghapus, dan menyimpan draft surat.
-   Memilih template surat.
-   Editor konten dan tampilan surat.
-   Preview surat.
-   Pengalaman amplop interaktif.
-   Publikasi surat dan pembuatan tautan unik.
-   Halaman penerima yang dapat dibuka tanpa akun.
-   Pengaturan bahasa Indonesia dan English.
-   Pengaturan keamanan dasar untuk tautan surat.

## 3.2 Fitur Lanjutan (P1)

-   Menambahkan foto.
-   Menambahkan musik latar.
-   Mengunggah atau merekam pesan suara.
-   Password untuk membuka surat.
-   Masa berlaku tautan.
-   Batas jumlah akses.
-   Status surat telah dibuka.
-   Menonaktifkan tautan yang sudah dibagikan.

## 3.3 Pengembangan Berikutnya (P2/P3)

-   Pengiriman surat terjadwal.
-   Paket Free dan Premium.
-   Pembayaran dan pengelolaan langganan.
-   Koleksi template premium.
-   Statistik surat.
-   Asisten penulisan berbasis AI.
-   Notifikasi kepada pembuat saat surat dibuka.

------------------------------------------------------------------------

# 4. Kebutuhan Fungsional

## 4.1 Autentikasi dan Akun

  -----------------------------------------------------------------------
  ID                      Kebutuhan               Prioritas
  ----------------------- ----------------------- -----------------------
  FR-AUTH-01              Pengguna dapat          P0
                          mendaftar menggunakan   
                          email dan password      

  FR-AUTH-02              Pengguna dapat login    P0
                          dan logout              

  FR-AUTH-03              Pengguna dapat meminta  P0
                          reset password          

  FR-AUTH-04              Pengguna dapat mengubah P1
                          nama dan informasi      
                          profil                  

  FR-AUTH-05              Sistem dapat            P2
                          menyediakan login       
                          Google sebagai opsi     

  FR-AUTH-06              Pengguna dapat          P1
                          menghapus akun          

  FR-AUTH-07              Pengguna dapat memilih  P0
                          bahasa antarmuka        
  -----------------------------------------------------------------------

## 4.2 Dashboard

  -----------------------------------------------------------------------
  ID                      Kebutuhan               Prioritas
  ----------------------- ----------------------- -----------------------
  FR-DASH-01              Dashboard menampilkan   P0
                          ringkasan surat         
                          pengguna                

  FR-DASH-02              Pengguna dapat melihat  P0
                          daftar surat            

  FR-DASH-03              Pengguna dapat          P1
                          memfilter surat         
                          berdasarkan status      

  FR-DASH-04              Pengguna dapat mencari  P1
                          surat berdasarkan judul 
                          atau penerima           

  FR-DASH-05              Dashboard menampilkan   P0
                          status draft,           
                          terjadwal, terbit,      
                          kedaluwarsa, dan arsip  
  -----------------------------------------------------------------------

## 4.3 Manajemen Surat

  -----------------------------------------------------------------------
  ID                      Kebutuhan               Prioritas
  ----------------------- ----------------------- -----------------------
  FR-LETTER-01            Pengguna dapat membuat  P0
                          surat baru              

  FR-LETTER-02            Pengguna dapat mengubah P0
                          dan menghapus surat     
                          miliknya                

  FR-LETTER-03            Sistem menyimpan surat  P0
                          sebagai draft           

  FR-LETTER-04            Sistem mendukung        P1
                          penyimpanan otomatis    
                          (autosave)              

  FR-LETTER-05            Pengguna dapat melihat  P0
                          preview sebelum         
                          publikasi               

  FR-LETTER-06            Pengguna dapat          P1
                          mengarsipkan surat      

  FR-LETTER-07            Pengguna dapat mengatur P2
                          waktu publikasi         

  FR-LETTER-08            Pengguna dapat          P1
                          menentukan tanggal      
                          kedaluwarsa             
  -----------------------------------------------------------------------

### Status Surat

  Status        Keterangan
  ------------- ----------------------------------------------------
  `draft`       Surat sedang dibuat dan belum dipublikasikan
  `scheduled`   Surat menunggu waktu publikasi
  `published`   Surat dapat diakses melalui tautan
  `expired`     Masa berlaku surat telah habis
  `archived`    Surat diarsipkan oleh pembuat
  `disabled`    Tautan surat dinonaktifkan oleh pembuat atau admin

## 4.4 Editor Surat

Editor setidaknya menyediakan:

-   Judul surat.
-   Nama penerima.
-   Isi surat dengan format teks dasar.
-   Pilihan font dan ukuran tulisan.
-   Warna teks.
-   Latar kertas.
-   Dekorasi atau ornamen.
-   Foto atau gambar.
-   Tanda tangan.
-   Preview secara langsung.

Editor perlu menyediakan pengalaman yang sederhana dan responsif,
khususnya pada perangkat mobile.

## 4.5 Template

-   Pengguna dapat memilih template sebelum menulis.
-   Template memiliki nama, deskripsi, thumbnail, kategori, dan
    konfigurasi tampilan.
-   Admin dapat menambah, mengubah, mengaktifkan, atau menonaktifkan
    template.
-   Template gratis dan premium dapat dibedakan berdasarkan paket
    pengguna.
-   Surat yang sudah dibuat sebaiknya menyimpan konfigurasi tampilannya
    sendiri agar perubahan template tidak mengubah surat lama secara
    tidak sengaja.

## 4.6 Pengalaman Penerima dan Amplop Interaktif

Alur penerima:

1.  Penerima membuka tautan surat.
2.  Sistem memvalidasi token, status surat, masa berlaku, dan batas
    akses.
3.  Jika surat dilindungi password, penerima diminta memasukkan
    password.
4.  Penerima melihat halaman pembuka atau amplop.
5.  Penerima menekan amplop atau segel.
6.  Amplop terbuka dengan animasi.
7.  Kertas surat muncul dengan transisi.
8.  Penerima membaca surat.
9.  Penerima dapat memutar musik atau pesan suara jika tersedia.

Animasi dapat mencakup:

-   Segel terbuka.
-   Tutup amplop bergerak.
-   Kertas keluar dari amplop.
-   Transisi menuju isi surat.
-   Efek kelopak bunga, confetti, atau efek mengetik sebagai opsi.

Persyaratan pengalaman:

-   Animasi tidak boleh menghalangi akses ke isi surat.
-   Harus tersedia fallback tanpa animasi.
-   Hormati pengaturan `prefers-reduced-motion`.
-   Performa tetap baik pada perangkat mobile.
-   Audio tidak otomatis diputar sebelum ada interaksi pengguna karena
    pembatasan autoplay browser.

## 4.7 Foto, Musik, dan Pesan Suara

### Foto

-   Pengguna dapat mengunggah foto ke surat.
-   Pengguna dapat menghapus atau mengganti foto.
-   Sistem memvalidasi tipe dan ukuran file.
-   Foto disimpan di Supabase Storage.

### Musik

-   Pengguna dapat memilih musik dari pustaka Dearly.
-   Pengguna dapat mengunggah musik sendiri jika paket dan kebijakan
    produk mengizinkan.
-   Pengguna dapat mengatur volume.
-   Musik dapat mulai diputar setelah penerima melakukan interaksi,
    misalnya membuka amplop.
-   Sistem harus memperhatikan hak cipta dan ketentuan penggunaan musik.

### Pesan Suara

-   Pengguna dapat merekam pesan suara atau mengunggah file audio.
-   Pengguna dapat mendengarkan preview, menghapus, dan merekam ulang.
-   Format yang disarankan: WebM/Opus untuk rekaman browser dan MP3
    sebagai format kompatibilitas.
-   Sistem membatasi ukuran dan durasi file berdasarkan paket.

## 4.8 Berbagi dan Keamanan Tautan

-   Setiap surat yang dipublikasikan memiliki token berbagi acak yang
    sulit ditebak.
-   Tautan dapat disalin dan dibagikan melalui WhatsApp atau Telegram.
-   Pengguna dapat mengatur password surat.
-   Pengguna dapat mengatur tanggal kedaluwarsa.
-   Pengguna dapat membatasi jumlah akses.
-   Pengguna dapat menonaktifkan tautan.
-   Penerima tidak wajib memiliki akun.

**Rekomendasi keamanan:** token mentah hanya ditampilkan saat tautan
dibuat/dibagikan. Simpan hash token di database, bukan token mentah.
Saat penerima membuka tautan, backend melakukan hashing token yang
diterima lalu mencocokkannya dengan hash yang tersimpan.

Pengambilan surat publik dilakukan melalui Supabase Edge Function atau
endpoint backend yang memvalidasi akses. Jangan membuka akses `SELECT`
publik secara langsung ke seluruh tabel `letters`.

## 4.9 Paket dan Pembayaran

Fitur ini dapat dikembangkan setelah MVP.

-   Sistem memiliki paket Free dan Premium.
-   Setiap paket memiliki batas fitur dan kuota.
-   Pengguna dapat melihat paket aktif dan masa berlakunya.
-   Sistem menyimpan riwayat langganan dan transaksi.
-   Webhook pembayaran divalidasi di sisi server.
-   Service role key dan kredensial pembayaran tidak boleh berada di
    frontend.

## 4.10 Admin

Admin dapat:

-   Melihat dan mengelola pengguna.
-   Mengelola template.
-   Mengelola pustaka musik.
-   Melihat dan mengelola paket langganan.
-   Memantau transaksi.
-   Meninjau laporan atau penyalahgunaan.
-   Melihat statistik penggunaan platform.

------------------------------------------------------------------------

# 5. Kebutuhan Nonfungsional

  -----------------------------------------------------------------------
  Area                                Persyaratan
  ----------------------------------- -----------------------------------
  Responsif                           Tampilan mendukung mobile, tablet,
                                      dan desktop

  Performa                            Halaman utama dan surat
                                      dioptimalkan agar cepat dimuat

  Keamanan                            RLS diterapkan pada tabel sensitif

  Privasi                             Isi surat hanya dapat diakses oleh
                                      pemilik dan penerima dengan tautan
                                      yang valid

  Penyimpanan                         File media disimpan di Supabase
                                      Storage, bukan sebagai binary di
                                      tabel

  Aksesibilitas                       Navigasi keyboard, kontras yang
                                      memadai, dan reduced motion

  Reliabilitas                        Kegagalan memuat musik tidak boleh
                                      menghalangi pembacaan surat

  Lokalisasi                          Antarmuka tersedia dalam Bahasa
                                      Indonesia dan English

  Validasi                            Validasi input dilakukan di
                                      frontend dan backend

  Skalabilitas                        Struktur aplikasi mendukung
                                      penambahan fitur premium dan admin
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 6. Alur Pengguna

## 6.1 Alur Pembuat Surat

1.  Pengguna registrasi atau login.
2.  Pengguna masuk ke dashboard.
3.  Pengguna memilih buat surat.
4.  Pengguna memilih template.
5.  Pengguna mengisi judul, penerima, dan isi surat.
6.  Pengguna mengatur font, warna, latar, dan dekorasi.
7.  Pengguna menambahkan foto, musik, atau pesan suara jika diperlukan.
8.  Pengguna melihat preview.
9.  Pengguna mengatur keamanan tautan.
10. Pengguna memublikasikan surat.
11. Sistem membuat tautan unik.
12. Pengguna menyalin dan membagikan tautan.

## 6.2 Alur Penerima

1.  Penerima membuka tautan.
2.  Sistem memvalidasi akses.
3.  Penerima memasukkan password jika diminta.
4.  Penerima melihat amplop.
5.  Penerima membuka amplop.
6.  Sistem menampilkan surat.
7.  Penerima membaca isi surat dan memutar media yang tersedia.

## 6.3 Alur Admin

1.  Admin login.
2.  Admin membuka dashboard admin.
3.  Admin mengelola pengguna, template, musik, paket, dan transaksi.
4.  Sistem mencatat perubahan penting untuk kebutuhan audit.

------------------------------------------------------------------------

# 7. Aturan Bisnis

1.  Setiap surat dimiliki oleh satu pengguna.
2.  Pengguna hanya dapat mengubah atau menghapus surat miliknya, kecuali
    admin melalui mekanisme khusus.
3.  Surat berstatus `draft` tidak dapat diakses melalui tautan publik.
4.  Surat hanya dapat dibuka jika statusnya `published`, token valid,
    belum kedaluwarsa, dan belum dinonaktifkan.
5.  Jika password diaktifkan, penerima harus melewati verifikasi
    password sebelum konten surat diberikan.
6.  Batas akses harus diperiksa secara atomik di backend agar tidak
    terlampaui akibat permintaan bersamaan.
7.  Penghitungan akses harus memiliki definisi yang konsisten, misalnya
    satu akses per sesi atau satu akses per pembukaan tautan.
8.  Musik dan pesan suara tidak boleh menghalangi pembacaan surat jika
    gagal dimuat.
9.  File media harus divalidasi berdasarkan MIME type, ukuran, dan
    kepemilikan.
10. Perubahan paket tidak boleh menghapus konten pengguna secara
    otomatis; fitur yang melebihi batas paket dapat dibatasi sesuai
    kebijakan produk.
11. Perubahan template tidak boleh mengubah tampilan surat yang telah
    dipublikasikan tanpa tindakan eksplisit.
12. Data pembayaran dan perubahan status langganan hanya boleh diproses
    melalui backend tepercaya.

------------------------------------------------------------------------

# 8. Struktur Halaman dan Navigasi

  -----------------------------------------------------------------------
  Route                   Halaman                 Akses
  ----------------------- ----------------------- -----------------------
  `/`                     Landing page            Publik

  `/login`                Login                   Publik

  `/register`             Registrasi              Publik

  `/dashboard`            Dashboard pengguna      Pengguna login

  `/letters`              Daftar surat            Pengguna login

  `/letters/create`       Membuat surat           Pengguna login

  `/letters/:id/edit`     Editor surat            Pemilik surat

  `/templates`            Galeri template         Publik/pengguna

  `/settings`             Pengaturan akun         Pengguna login

  `/pricing`              Paket harga             Publik

  `/letter/:token`        Halaman penerima surat  Publik dengan token
                                                  valid

  `/admin`                Dashboard admin         Admin
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 9. Rekomendasi Teknologi

  Lapisan              Teknologi
  -------------------- ---------------------------
  Frontend             React, TypeScript, Vite
  Styling              Tailwind CSS
  Routing              React Router
  Server state         TanStack Query
  Client state         Zustand
  Animasi              Framer Motion
  Rich text editor     TipTap
  Form                 React Hook Form + Zod
  Internasionalisasi   i18next
  Icon                 Lucide
  Backend platform     Supabase
  Database             PostgreSQL
  Authentication       Supabase Auth
  File storage         Supabase Storage
  Server-side logic    Supabase Edge Functions
  Scheduled jobs       Supabase Cron / scheduler

## 9.1 Struktur Folder yang Disarankan

``` text
src/
├── app/
├── assets/
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── letters/
│   ├── templates/
│   ├── envelope/
│   ├── media/
│   ├── sharing/
│   ├── subscription/
│   └── admin/
├── hooks/
├── lib/
│   ├── supabase.ts
│   ├── i18n.ts
│   └── utils.ts
├── locales/
│   ├── id.json
│   └── en.json
├── types/
├── config/
└── styles/

supabase/
├── migrations/
├── functions/
│   ├── publish-letter/
│   ├── get-public-letter/
│   ├── unlock-letter/
│   ├── send-letter-notification/
│   ├── process-scheduled-letters/
│   └── payment-webhook/
├── seed.sql
└── config.toml
```

------------------------------------------------------------------------

# 10. Entity Relationship Diagram (ERD)

## 10.1 Ringkasan Entitas

  -----------------------------------------------------------------------
  Entitas                             Fungsi
  ----------------------------------- -----------------------------------
  `profiles`                          Data profil pengguna yang terkait
                                      dengan Supabase Auth

  `letters`                           Data utama surat digital

  `letter_templates`                  Template surat

  `letter_media`                      Metadata foto, musik, dan pesan
                                      suara yang terkait dengan surat

  `letter_recipients`                 Data penerima surat

  `letter_events`                     Catatan aktivitas surat, seperti
                                      dibuka atau diputar

  `music_tracks`                      Pustaka musik yang disediakan
                                      Dearly

  `subscription_plans`                Definisi paket Free dan Premium

  `subscriptions`                     Langganan pengguna

  `payments`                          Riwayat transaksi pembayaran

  `letter_favorites`                  Surat yang ditandai sebagai favorit
                                      oleh pembuat
  -----------------------------------------------------------------------

## 10.2 Diagram ERD (Mermaid)

``` mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ LETTERS : creates
    LETTER_TEMPLATES ||--o{ LETTERS : used_by
    LETTERS ||--o{ LETTER_MEDIA : contains
    LETTERS ||--o{ LETTER_RECIPIENTS : addressed_to
    LETTERS ||--o{ LETTER_EVENTS : records
    MUSIC_TRACKS ||--o{ LETTERS : selected_for
    PROFILES ||--o{ SUBSCRIPTIONS : owns
    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : defines
    PROFILES ||--o{ PAYMENTS : makes
    SUBSCRIPTIONS ||--o{ PAYMENTS : billed_by
    PROFILES ||--o{ LETTER_FAVORITES : saves
    LETTERS ||--o{ LETTER_FAVORITES : favorited

    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK,FK
        text display_name
        text avatar_url
        text preferred_language
        timestamptz created_at
        timestamptz updated_at
    }

    LETTER_TEMPLATES {
        uuid id PK
        text name
        text description
        text category
        text thumbnail_path
        jsonb design_config
        boolean is_premium
        boolean is_active
        timestamptz created_at
    }

    LETTERS {
        uuid id PK
        uuid user_id FK
        uuid template_id FK
        uuid music_track_id FK
        text title
        text recipient_name
        text content
        text status
        jsonb design_config
        text share_token_hash
        text password_hash
        timestamptz scheduled_at
        timestamptz published_at
        timestamptz expires_at
        integer max_views
        integer view_count
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    LETTER_MEDIA {
        uuid id PK
        uuid letter_id FK
        text media_type
        text storage_path
        text original_filename
        text mime_type
        bigint file_size
        integer duration_seconds
        integer sort_order
        timestamptz created_at
    }

    LETTER_RECIPIENTS {
        uuid id PK
        uuid letter_id FK
        text recipient_name
        text recipient_email
        timestamptz created_at
    }

    LETTER_EVENTS {
        uuid id PK
        uuid letter_id FK
        text event_type
        jsonb metadata
        timestamptz created_at
    }

    MUSIC_TRACKS {
        uuid id PK
        text title
        text artist
        text storage_path
        integer duration_seconds
        boolean is_premium
        boolean is_active
        timestamptz created_at
    }

    SUBSCRIPTION_PLANS {
        uuid id PK
        text name
        text code
        integer price
        text currency
        jsonb feature_limits
        boolean is_active
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK
        text status
        timestamptz starts_at
        timestamptz ends_at
        timestamptz created_at
    }

    PAYMENTS {
        uuid id PK
        uuid user_id FK
        uuid subscription_id FK
        text provider
        text provider_reference
        integer amount
        text currency
        text status
        timestamptz paid_at
        timestamptz created_at
    }

    LETTER_FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid letter_id FK
        timestamptz created_at
    }
```

## 10.3 Relasi Antar Entitas

  -----------------------------------------------------------------------
  Relasi                  Kardinalitas            Penjelasan
  ----------------------- ----------------------- -----------------------
  `auth.users` →          1 : 1                   Satu akun autentikasi
  `profiles`                                      memiliki satu profil

  `profiles` → `letters`  1 : N                   Satu pengguna dapat
                                                  membuat banyak surat

  `letter_templates` →    1 : N                   Satu template dapat
  `letters`                                       digunakan banyak surat

  `letters` →             1 : N                   Satu surat dapat
  `letter_media`                                  memiliki banyak file
                                                  media

  `letters` →             1 : N                   Satu surat dapat
  `letter_recipients`                             ditujukan kepada satu
                                                  atau beberapa penerima

  `letters` →             1 : N                   Satu surat dapat
  `letter_events`                                 memiliki banyak catatan
                                                  aktivitas

  `music_tracks` →        1 : N                   Satu track pustaka
  `letters`                                       dapat dipilih oleh
                                                  banyak surat

  `profiles` →            1 : N                   Pengguna dapat memiliki
  `subscriptions`                                 riwayat langganan

  `subscription_plans` →  1 : N                   Satu paket dapat
  `subscriptions`                                 digunakan banyak
                                                  langganan

  `profiles` → `payments` 1 : N                   Pengguna dapat memiliki
                                                  banyak transaksi

  `subscriptions` →       1 : N                   Satu langganan dapat
  `payments`                                      memiliki catatan
                                                  pembayaran

  `profiles` ↔ `letters`  M : N                   Relasi favorit melalui
                                                  `letter_favorites`
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 11. Detail Desain Database

Desain berikut merupakan rekomendasi konseptual untuk PostgreSQL di
Supabase. Tipe dan constraint final dapat disesuaikan saat membuat
migration.

## 11.1 `profiles`

Menyimpan informasi profil tambahan. `id` menggunakan UUID yang sama
dengan `auth.users.id`.

Kolom yang disarankan:

-   `id`: UUID, primary key, foreign key ke `auth.users.id`.
-   `display_name`: nama tampilan.
-   `avatar_url`: lokasi avatar.
-   `preferred_language`: `id` atau `en`.
-   `created_at`, `updated_at`: timestamp.

## 11.2 `letters`

Menyimpan konten dan konfigurasi utama surat.

Kolom penting:

-   `id`: UUID primary key.
-   `user_id`: pemilik surat.
-   `template_id`: template yang dipakai, nullable.
-   `music_track_id`: musik dari pustaka Dearly, nullable.
-   `title`, `recipient_name`, `content`.
-   `status`: status surat.
-   `design_config`: JSONB untuk konfigurasi desain seperti font, warna,
    latar, dekorasi, dan opsi animasi.
-   `share_token_hash`: hash token berbagi, nullable sebelum publikasi.
-   `password_hash`: hash password surat, nullable jika tidak
    dilindungi.
-   `scheduled_at`, `published_at`, `expires_at`.
-   `max_views`, `view_count`.
-   `is_active`.
-   `created_at`, `updated_at`.

**Catatan:** `content` dapat berupa HTML terkontrol atau JSON document
dari TipTap. Validasi dan sanitasi harus dilakukan sebelum konten
ditampilkan.

## 11.3 `letter_media`

Menyimpan metadata file media, bukan isi file.

Nilai `media_type` yang disarankan:

-   `image`
-   `audio`
-   `voice`

Kolom `storage_path` menunjuk ke lokasi file di Supabase Storage.

## 11.4 `letter_recipients`

Menyimpan informasi penerima. Untuk MVP dengan satu penerima, tabel ini
tetap dapat digunakan agar skema mudah dikembangkan ke beberapa
penerima.

Email penerima bersifat opsional. Jangan mewajibkan email jika surat
dibagikan menggunakan tautan.

## 11.5 `letter_events`

Mencatat aktivitas penting, misalnya:

-   `letter_published`
-   `letter_opened`
-   `envelope_opened`
-   `letter_viewed`
-   `audio_played`

Simpan metadata seperlunya. Hindari pengumpulan IP address atau data
pelacakan sensitif tanpa kebutuhan, dasar, dan pemberitahuan yang jelas.

## 11.6 `music_tracks`

Menyimpan metadata pustaka musik resmi Dearly. File musik berada di
Storage. Pastikan platform memiliki hak untuk menyediakan dan memutar
musik tersebut.

## 11.7 `subscription_plans`, `subscriptions`, dan `payments`

Memisahkan definisi paket, status langganan pengguna, dan transaksi
pembayaran agar riwayat pembayaran tidak hilang ketika paket berubah.

## 11.8 `letter_favorites`

Menghubungkan pengguna dengan surat yang ditandai sebagai favorit.
Terapkan unique constraint pada pasangan `user_id` dan `letter_id`.

------------------------------------------------------------------------

# 12. Indeks dan Constraint yang Disarankan

Berikut rekomendasi indeks dan constraint untuk implementasi:

-   Index `letters(user_id, created_at DESC)` untuk daftar surat
    pengguna.
-   Index `letters(status)` untuk filter status.
-   Unique index pada `letters(share_token_hash)` jika nilainya tidak
    null.
-   Index `letters(expires_at)` untuk pemrosesan kedaluwarsa.
-   Index `letter_media(letter_id)`.
-   Index `letter_events(letter_id, created_at DESC)`.
-   Unique constraint `letter_favorites(user_id, letter_id)`.
-   Index `subscriptions(user_id, status)`.
-   Unique constraint pada `subscription_plans.code`.
-   Unique constraint pada `payments(provider, provider_reference)` jika
    provider reference tersedia.
-   Check constraint untuk `max_views` dan `view_count` agar tidak
    negatif.
-   Check constraint untuk bahasa, status, tipe media, dan status
    pembayaran.

Gunakan foreign key dengan aturan penghapusan yang dipikirkan secara
eksplisit. Contohnya, media dan event milik surat dapat dihapus ketika
surat dihapus, sedangkan data pembayaran sebaiknya mengikuti kebutuhan
audit dan kebijakan retensi.

------------------------------------------------------------------------

# 13. Supabase Storage

Bucket yang disarankan:

  -----------------------------------------------------------------------
  Bucket                  Penggunaan              Akses
  ----------------------- ----------------------- -----------------------
  `letter-images`         Foto dalam surat        Private

  `letter-audio`          Pesan suara pengguna    Private

  `music-library`         Musik resmi Dearly      Private atau akses
                                                  terbatas melalui
                                                  backend

  `template-assets`       Thumbnail dan aset      Public jika memang aset
                          template                publik
  -----------------------------------------------------------------------

Prinsip penyimpanan:

-   Database hanya menyimpan path dan metadata file.
-   Gunakan nama file acak/UUID, bukan nama file asli sebagai
    satu-satunya identitas.
-   Validasi MIME type dan ukuran file.
-   Pastikan pengguna hanya dapat mengunggah, membaca, atau menghapus
    file yang menjadi haknya.
-   Untuk surat publik, backend menghasilkan signed URL atau mengalirkan
    file setelah validasi akses.
-   Jangan membuat bucket media pribadi menjadi public hanya agar tautan
    surat berfungsi.

------------------------------------------------------------------------

# 14. Keamanan dan Kebijakan RLS

## 14.1 Prinsip RLS

-   Aktifkan Row Level Security pada semua tabel yang menyimpan data
    pengguna.
-   `profiles`: pengguna hanya dapat membaca dan memperbarui profil
    sendiri.
-   `letters`: pengguna hanya dapat membaca, membuat, memperbarui, dan
    menghapus surat miliknya.
-   `letter_media`: akses pemilik mengikuti kepemilikan surat.
-   `letter_recipients`: akses pemilik mengikuti kepemilikan surat.
-   `letter_events`: akses baca pemilik surat; penulisan event publik
    dilakukan melalui backend yang tervalidasi.
-   `letter_favorites`: pengguna hanya dapat mengelola favorit sendiri.
-   `subscriptions` dan `payments`: pengguna hanya dapat membaca data
    miliknya; perubahan status dilakukan backend.
-   `letter_templates` dan `music_tracks`: pengguna hanya dapat membaca
    item aktif sesuai aturan paket; perubahan hanya oleh admin.

## 14.2 Akses Surat Publik

Jangan memberikan policy publik yang mengizinkan `SELECT` langsung ke
semua baris `letters`.

Gunakan Edge Function, misalnya:

-   `get-public-letter`: menerima token, memvalidasi hash token, status,
    expiry, dan batas akses; mengembalikan data surat yang memang boleh
    dilihat penerima.
-   `unlock-letter`: memverifikasi password surat sebelum mengeluarkan
    akses.
-   `publish-letter`: memvalidasi kepemilikan, membuat token acak,
    menyimpan hash token, dan mengubah status surat.
-   `process-scheduled-letters`: memublikasikan surat yang waktunya
    telah tiba.

Gunakan Supabase service role hanya di lingkungan server/Edge Function
dan jangan pernah mengeksposnya di frontend.

## 14.3 Pengamanan Tambahan

-   Terapkan rate limit pada endpoint pembukaan dan verifikasi password.
-   Gunakan token acak dengan entropi tinggi.
-   Jangan menyimpan password surat dalam bentuk plaintext.
-   Validasi dan sanitasi konten rich text.
-   Validasi webhook pembayaran.
-   Batasi ukuran dan tipe file.
-   Catat aktivitas keamanan penting.
-   Hindari memasukkan isi surat atau password ke log aplikasi.

------------------------------------------------------------------------

# 15. API / Edge Function yang Disarankan

  -----------------------------------------------------------------------------
  Function                      Method konseptual       Kegunaan
  ----------------------------- ----------------------- -----------------------
  `publish-letter`              POST                    Memvalidasi dan
                                                        memublikasikan surat
                                                        serta membuat token
                                                        berbagi

  `get-public-letter`           POST/GET                Memvalidasi token dan
                                                        mengembalikan konten
                                                        surat untuk penerima

  `unlock-letter`               POST                    Memverifikasi password
                                                        surat

  `send-letter-notification`    POST/internal           Mengirim notifikasi
                                                        jika fitur notifikasi
                                                        diaktifkan

  `process-scheduled-letters`   Internal/cron           Memublikasikan surat
                                                        terjadwal

  `payment-webhook`             POST                    Menerima dan
                                                        memvalidasi notifikasi
                                                        pembayaran
  -----------------------------------------------------------------------------

Endpoint final, metode HTTP, payload, dan response schema perlu
ditetapkan pada tahap desain API.

------------------------------------------------------------------------

# 16. Prioritas Pengembangan dan Roadmap

Estimasi berikut adalah urutan pengerjaan awal, bukan komitmen durasi.

  -----------------------------------------------------------------------
  Tahap                   Fokus                   Output
  ----------------------- ----------------------- -----------------------
  1                       Fondasi                 Setup React, Supabase,
                                                  autentikasi, profil,
                                                  struktur database

  2                       Surat dan editor        Dashboard, CRUD surat,
                                                  template, editor,
                                                  preview

  3                       Pengalaman penerima     Halaman publik, token,
                                                  animasi amplop,
                                                  tampilan surat

  4                       Multimedia              Foto, musik, pesan
                                                  suara, validasi file

  5                       Keamanan dan bisnis     Password surat, expiry,
                                                  batas akses, paket dan
                                                  pembayaran

  6                       Peluncuran              Pengujian, optimasi
                                                  mobile, aksesibilitas,
                                                  monitoring, deployment
  -----------------------------------------------------------------------

## 16.1 Definisi Selesai MVP

MVP dapat dianggap siap diuji ketika:

-   Pengguna dapat membuat akun dan login.
-   Pengguna dapat membuat, menyimpan, mengedit, dan menghapus draft.
-   Pengguna dapat memilih template dan mengedit isi surat.
-   Pengguna dapat melihat preview.
-   Pengguna dapat memublikasikan surat dan memperoleh tautan unik.
-   Penerima tanpa akun dapat membuka tautan yang valid.
-   Amplop interaktif dapat dibuka dan isi surat dapat dibaca.
-   Surat yang tidak valid, kedaluwarsa, atau dinonaktifkan tidak dapat
    dibuka.
-   RLS dan validasi backend telah diuji.
-   Tampilan utama berfungsi pada mobile dan desktop.

------------------------------------------------------------------------

# 17. Risiko dan Hal yang Perlu Diputuskan

  -----------------------------------------------------------------------
  Topik                               Risiko / keputusan
  ----------------------------------- -----------------------------------
  Hak cipta musik                     Musik yang disediakan platform
                                      harus memiliki lisensi yang sesuai

  Privasi surat                       Isi surat merupakan konten
                                      personal; akses publik harus
                                      melalui token valid

  Batas akses                         Definisi satu view perlu diputuskan
                                      agar konsisten

  Upload media                        Perlu batas ukuran, durasi, dan
                                      kuota per paket

  Autoplay                            Browser dapat memblokir audio
                                      sebelum interaksi pengguna

  Email penerima                      Belum wajib untuk model berbagi
                                      tautan; dibutuhkan jika fitur
                                      pengiriman email akan dibuat

  Pembayaran                          Provider pembayaran dan negara
                                      operasi perlu diputuskan

  Retensi data                        Tentukan kebijakan penghapusan
                                      akun, surat, file, dan transaksi
  -----------------------------------------------------------------------

## 17.1 Asumsi Awal untuk MVP

Untuk menjaga MVP tetap sederhana, dokumen ini menggunakan asumsi:

-   Surat dibagikan menggunakan tautan unik.
-   Penerima tidak perlu membuat akun.
-   Email penerima bersifat opsional.
-   Pengguna pembuat surat wajib memiliki akun.
-   Fitur pembayaran dan langganan dapat menyusul setelah alur inti
    tervalidasi.
-   Surat publik tetap dilindungi token dan validasi backend; bukan
    berarti seluruh database dapat diakses publik.

Asumsi tersebut dapat diubah saat finalisasi kebutuhan bisnis.

------------------------------------------------------------------------

# 18. Kriteria Penerimaan Utama

1.  Pengguna A tidak dapat mengakses atau mengubah draft milik pengguna
    B.
2.  Pengguna dapat membuat surat dan menyimpannya sebagai draft.
3.  Surat draft tidak dapat dibuka melalui halaman penerima.
4.  Surat yang dipublikasikan menghasilkan tautan unik yang tidak mudah
    ditebak.
5.  Penerima dapat membuka surat tanpa akun jika tautannya valid.
6.  Surat dengan password tidak mengirimkan konten sebelum password
    berhasil diverifikasi.
7.  Surat yang kedaluwarsa atau dinonaktifkan tidak dapat dibuka.
8.  Batas akses tidak dapat dilewati melalui request bersamaan.
9.  File media tidak dapat diakses hanya dengan menebak storage path.
10. Audio hanya diputar setelah interaksi penerima jika browser
    memerlukan interaksi.
11. Tampilan surat tetap dapat digunakan ketika media gagal dimuat.
12. RLS mencegah akses lintas pengguna pada data privat.

------------------------------------------------------------------------

# 19. Penutup

Dearly berfokus pada pengalaman membuat dan menerima surat digital yang
personal. Prioritas implementasi sebaiknya dimulai dari alur inti: akun
pembuat, editor surat, publikasi melalui tautan aman, dan pengalaman
membuka amplop. Multimedia, penjadwalan, langganan, dan fitur AI dapat
ditambahkan setelah MVP digunakan dan kebutuhan pengguna tervalidasi.

Dokumen PRD dan ERD ini menjadi acuan awal untuk desain UI/UX, pembuatan
migration PostgreSQL, implementasi Supabase RLS, pengembangan React, dan
pengujian produk.
