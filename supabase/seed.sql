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
    'Rosewood Classic',
    'Kertas krem klasik dengan segel lilin merah marun dan tipografi editorial romantis.',
    'romantic',
    '{
      "paperStyle": "paper-cream",
      "fontFamily": "Playfair Display",
      "fontSize": "md",
      "textColor": "#2C1E21",
      "envelopeColor": "#8B2E46",
      "sealColor": "#C59B48",
      "ornament": "floral",
      "animationEffect": "petals",
      "signature": "Dengan segenap hati,"
    }'::jsonb,
    false,
    true
  ),
  (
    'Warm Parchment',
    'Nuansa kertas vintage bergaris halus untuk surat sahabat, keluarga, dan kenangan hangat.',
    'friendship',
    '{
      "paperStyle": "paper-vintage",
      "fontFamily": "Lora",
      "fontSize": "md",
      "textColor": "#3D2B1F",
      "envelopeColor": "#7B5E45",
      "sealColor": "#A63D40",
      "ornament": "stars",
      "animationEffect": "none",
      "signature": "Sahabatmu selalu,"
    }'::jsonb,
    false,
    true
  ),
  (
    'Blush Confession',
    'Lembut bernuansa merah muda dengan tulisan tangan hangat untuk menyatakan rasa.',
    'crush',
    '{
      "paperStyle": "paper-blush",
      "fontFamily": "Caveat",
      "fontSize": "lg",
      "textColor": "#4A202A",
      "envelopeColor": "#C06C84",
      "sealColor": "#E8C5C8",
      "ornament": "hearts",
      "animationEffect": "confetti",
      "signature": "Dari seseorang yang mengagumimu,"
    }'::jsonb,
    false,
    true
  ),
  (
    'Midnight Starlight',
    'Surat malam elegan berlatar gelap berbintang dengan tinta keemasan.',
    'anniversary',
    '{
      "paperStyle": "paper-midnight",
      "fontFamily": "Cormorant Garamond",
      "fontSize": "lg",
      "textColor": "#F5EDE2",
      "envelopeColor": "#2C2438",
      "sealColor": "#D4AF37",
      "ornament": "stars",
      "animationEffect": "typewriter",
      "signature": "Selamanya milikmu,"
    }'::jsonb,
    true,
    true
  ),
  (
    'Sage Botanical',
    'Ketulusan bernuansa hijau daun sage yang tenang untuk ucapan terima kasih dan keluarga.',
    'family',
    '{
      "paperStyle": "paper-sage",
      "fontFamily": "Lora",
      "fontSize": "md",
      "textColor": "#26382E",
      "envelopeColor": "#5B7065",
      "sealColor": "#C59B48",
      "ornament": "botanical",
      "animationEffect": "petals",
      "signature": "Dengan penuh kasih,"
    }'::jsonb,
    true,
    true
  );

insert into public.music_tracks (title, artist, storage_path, duration_seconds, is_premium, is_active)
values
  ('Letters in Rain (Piano)', 'Dearly Studio', 'builtin/piano-rain', 120, false, true),
  ('Golden Hour Waltz', 'Dearly Studio', 'builtin/golden-waltz', 145, false, true),
  ('Paper Boat Memories', 'Dearly Studio', 'builtin/paper-boat', 110, false, true),
  ('Midnight Lullaby', 'Dearly Studio', 'builtin/midnight-lullaby', 165, true, true);
