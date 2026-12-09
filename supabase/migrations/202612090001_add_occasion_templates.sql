-- Add 8 curated occasion templates (Birthday, Congratulations, Festive/Holiday, New Year)
-- 1 Free + 1 Dearly Plus per occasion; idempotent by active template name.

insert into public.letter_templates (name, description, category, design_config, is_premium, is_active)
select v.name, v.description, v.category, v.design_config::jsonb, v.is_premium, true
from (
  values
    (
      'Lilin & Harapan',
      'Amplop merah muda hangat dengan kertas krem cerah dan segel bintang emas untuk ucapan ulang tahun yang berkesan.',
      'Ulang Tahun',
      '{"paperStyle":"paper-cream","fontFamily":"Cormorant Garamond","fontSize":"md","textColor":"#2C1E21","envelopeColor":"#F6DDE3","sealColor":"#C59B48","sealStyle":"star","ornament":"stars","animationEffect":"confetti","signature":"Selamat ulang tahun,"}',
      false
    ),
    (
      'Kado Tengah Malam',
      'Amplop burgundy beludru dengan aksen emas, confetti meriah, dan kertas perkamen hangat untuk perayaan ulang tahun spesial.',
      'Ulang Tahun',
      '{"paperStyle":"paper-vintage","fontFamily":"Playfair Display","fontSize":"lg","textColor":"#2C1E21","envelopeColor":"#6D2135","sealColor":"#C59B48","sealStyle":"star","ornament":"stars","animationEffect":"confetti","signature":"Dengan doa terbaik,"}',
      true
    ),
    (
      'Langkah Gemilang',
      'Nuansa hijau sage modern dengan kertas bersih dan segel emas untuk merayakan wisuda, pekerjaan baru, atau pencapaian hebat.',
      'Ucapan Selamat',
      '{"paperStyle":"paper-cream","fontFamily":"Plus Jakarta Sans","fontSize":"md","textColor":"#24352B","envelopeColor":"#DCE6DF","sealColor":"#4E6557","sealStyle":"star","ornament":"botanical","animationEffect":"confetti","signature":"Bangga padamu,"}',
      false
    ),
    (
      'Pita Keemasan',
      'Amplop sampanye elegan dengan ornamen foil emas dan confetti lembut untuk ucapan selamat pernikahan, promosi, atau momen prestasi.',
      'Ucapan Selamat',
      '{"paperStyle":"paper-cream","fontFamily":"Cormorant Garamond","fontSize":"lg","textColor":"#3D2B1F","envelopeColor":"#EFE3CE","sealColor":"#C59B48","sealStyle":"star","ornament":"stars","animationEffect":"confetti","signature":"Selamat dan sukses selalu,"}',
      true
    ),
    (
      'Silaturahmi Hangat',
      'Amplop hijau botani lembut berpadu kertas krem dan segel bunga untuk ucapan Hari Raya penuh kehangatan dan ketulusan.',
      'Hari Raya',
      '{"paperStyle":"paper-sage","fontFamily":"Lora","fontSize":"md","textColor":"#24352B","envelopeColor":"#D9E6DC","sealColor":"#4E6557","sealStyle":"floral","ornament":"botanical","animationEffect":"petals","signature":"Salam hangat,"}',
      false
    ),
    (
      'Cahaya Hari Raya',
      'Balutan amplop hijau zamrud pekat dengan segel lilin emas dan ornamen klasik untuk ucapan Idul Fitri, Natal, dan hari suci lainnya.',
      'Hari Raya',
      '{"paperStyle":"paper-vintage","fontFamily":"Cormorant Garamond","fontSize":"lg","textColor":"#24352B","envelopeColor":"#234235","sealColor":"#C59B48","sealStyle":"floral","ornament":"stars","animationEffect":"petals","signature":"Selamat Hari Raya,"}',
      true
    ),
    (
      'Lembaran Baru',
      'Kertas linen terang dan amplop krem bersih dengan efek ketik klasik untuk menyambut awal tahun penuh harapan baru.',
      'Tahun Baru',
      '{"paperStyle":"paper-cream","fontFamily":"Lora","fontSize":"md","textColor":"#261B1E","envelopeColor":"#EDE5D8","sealColor":"#8B2E46","sealStyle":"star","ornament":"stars","animationEffect":"typewriter","signature":"Selamat Tahun Baru,"}',
      false
    ),
    (
      'Kembang Api Tengah Malam',
      'Amplop midnight biru-gelap dengan confetti keemasan dan nuansa elegan untuk merayakan pergantian tahun bersama orang tercinta.',
      'Tahun Baru',
      '{"paperStyle":"paper-midnight","fontFamily":"Playfair Display","fontSize":"lg","textColor":"#F5EDE2","envelopeColor":"#1B2236","sealColor":"#C59B48","sealStyle":"star","ornament":"stars","animationEffect":"confetti","signature":"Menyambut tahun baru,"}',
      true
    )
) as v(name, description, category, design_config, is_premium)
where not exists (
  select 1 from public.letter_templates lt where lt.name = v.name and lt.is_active = true
);
