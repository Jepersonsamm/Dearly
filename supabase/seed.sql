-- Seed initial templates, music library, and subscription plans

insert into public.subscription_plans (name, code, price, currency, feature_limits, is_active)
values
  (
    'Free',
    'free',
    0,
    'IDR',
    '{
      "max_letters": 10,
      "max_photos_per_letter": 2,
      "max_voice_seconds": 60,
      "custom_music_upload": false,
      "premium_templates": false,
      "scheduled_send": false,
      "password_protection": true
    }'::jsonb,
    true
  ),
  (
    'Dearly Plus',
    'premium',
    39000,
    'IDR',
    '{
      "max_letters": -1,
      "max_photos_per_letter": 10,
      "max_voice_seconds": 300,
      "custom_music_upload": true,
      "premium_templates": true,
      "scheduled_send": true,
      "password_protection": true
    }'::jsonb,
    true
  )
on conflict (code) do nothing;

insert into public.letter_templates (name, description, category, design_config, is_premium, is_active)
values
  (
    'Mawar Senja',
    'Amplop merah muda pucat berpadu kertas putih gading dan segel lilin burgundy untuk ungkapan rindu yang hangat.',
    'Surat Cinta',
    '{
      "paperStyle": "paper-cream",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "md",
      "textColor": "#261B1E",
      "envelopeColor": "#F2DCE0",
      "sealColor": "#8B2E46",
      "ornament": "floral",
      "animationEffect": "petals",
      "signature": "Dengan segenap hati,"
    }'::jsonb,
    false,
    true
  ),
  (
    'Malam Berbintang',
    'Balutan amplop beludru gelap dengan kertas krem hangat dan segel lilin emas untuk merayakan malam penuh kenangan.',
    'Hari Jadi',
    '{
      "paperStyle": "paper-vintage",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "lg",
      "textColor": "#2C1E21",
      "envelopeColor": "#241B1E",
      "sealColor": "#C59B48",
      "ornament": "stars",
      "animationEffect": "typewriter",
      "signature": "Selamanya milikmu,"
    }'::jsonb,
    true,
    true
  ),
  (
    'Kebun Melati',
    'Nuansa hijau daun sage yang menenangkan dengan segel botani, cocok untuk ucapan terima kasih yang tulus kepada pasangan.',
    'Kasih Tenang',
    '{
      "paperStyle": "paper-cream",
      "fontFamily": "Plus Jakarta Sans",
      "fontSize": "md",
      "textColor": "#26382E",
      "envelopeColor": "#E5EBE7",
      "sealColor": "#4E6557",
      "ornament": "botanical",
      "animationEffect": "petals",
      "signature": "Dengan penuh kasih,"
    }'::jsonb,
    false,
    true
  ),
  (
    'Janji Sampanye',
    'Sutra sampanye bertekstur halus dan cap lilin keemasan untuk menyampaikan janji suci di momen paling berharga.',
    'Lamaran',
    '{
      "paperStyle": "paper-cream",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "md",
      "textColor": "#3D2B1F",
      "envelopeColor": "#EAE0D2",
      "sealColor": "#C59B48",
      "ornament": "stars",
      "animationEffect": "none",
      "signature": "Untuk selamanya,"
    }'::jsonb,
    true,
    true
  ),
  (
    'Anggur Klasik',
    'Amplop merah marun pekat dengan kertas perkamen lembut untuk surat cinta panjang penuh gairah dan ketulusan.',
    'Rindu Mendalam',
    '{
      "paperStyle": "paper-vintage",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "lg",
      "textColor": "#2C1E21",
      "envelopeColor": "#7B2840",
      "sealColor": "#561B33",
      "ornament": "hearts",
      "animationEffect": "confetti",
      "signature": "Selalu merindukanmu,"
    }'::jsonb,
    true,
    true
  ),
  (
    'Pagi di Paris',
    'Kesederhanaan kertas linen hangat dengan sentuhan mawar pastel untuk sapaan manis di awal hari.',
    'Catatan Pagi',
    '{
      "paperStyle": "paper-cream",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "md",
      "textColor": "#2C1E21",
      "envelopeColor": "#EFE6D9",
      "sealColor": "#D6A5AC",
      "ornament": "floral",
      "animationEffect": "petals",
      "signature": "Selamat pagi, sayang,"
    }'::jsonb,
    false,
    true
  );

insert into public.music_tracks (title, artist, storage_path, duration_seconds, is_premium, is_active)
values
  ('Letters in Rain (Piano)', 'Dearly Studio', 'builtin/piano-rain', 120, false, true),
  ('Golden Hour Waltz', 'Dearly Studio', 'builtin/golden-waltz', 145, false, true),
  ('Paper Boat Memories', 'Dearly Studio', 'builtin/paper-boat', 110, false, true),
  ('Midnight Lullaby', 'Dearly Studio', 'builtin/midnight-lullaby', 165, true, true);
