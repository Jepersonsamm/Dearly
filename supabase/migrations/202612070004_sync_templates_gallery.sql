-- Sync curated 6 romantic templates matching the Templates gallery redesign
-- Safely deactivates old seed template names (preserving existing letter references) and inserts the 6 curated templates.

update public.letter_templates
set is_active = false
where name in ('Rosewood Classic', 'Warm Parchment', 'Blush Confession', 'Midnight Starlight', 'Sage Botanical');

insert into public.letter_templates (name, description, category, design_config, is_premium, is_active)
select v.name, v.description, v.category, v.design_config::jsonb, v.is_premium, true
from (
  values
    (
      'Mawar Senja',
      'Amplop merah muda pucat berpadu kertas putih gading dan segel lilin burgundy untuk ungkapan rindu yang hangat.',
      'Surat Cinta',
      '{"paperStyle":"paper-cream","fontFamily":"Cormorant Garamond","fontSize":"md","textColor":"#261B1E","envelopeColor":"#F2DCE0","sealColor":"#8B2E46","ornament":"floral","animationEffect":"petals","signature":"Dengan segenap hati,"}',
      false
    ),
    (
      'Malam Berbintang',
      'Balutan amplop beludru gelap dengan kertas krem hangat dan segel lilin emas untuk merayakan malam penuh kenangan.',
      'Hari Jadi',
      '{"paperStyle":"paper-vintage","fontFamily":"Cormorant Garamond","fontSize":"lg","textColor":"#2C1E21","envelopeColor":"#241B1E","sealColor":"#C59B48","ornament":"stars","animationEffect":"typewriter","signature":"Selamanya milikmu,"}',
      true
    ),
    (
      'Kebun Melati',
      'Nuansa hijau daun sage yang menenangkan dengan segel botani, cocok untuk ucapan terima kasih yang tulus kepada pasangan.',
      'Kasih Tenang',
      '{"paperStyle":"paper-cream","fontFamily":"Plus Jakarta Sans","fontSize":"md","textColor":"#26382E","envelopeColor":"#E5EBE7","sealColor":"#4E6557","ornament":"botanical","animationEffect":"petals","signature":"Dengan penuh kasih,"}',
      false
    ),
    (
      'Janji Sampanye',
      'Sutra sampanye bertekstur halus dan cap lilin keemasan untuk menyampaikan janji suci di momen paling berharga.',
      'Lamaran',
      '{"paperStyle":"paper-cream","fontFamily":"Cormorant Garamond","fontSize":"md","textColor":"#3D2B1F","envelopeColor":"#EAE0D2","sealColor":"#C59B48","ornament":"stars","animationEffect":"none","signature":"Untuk selamanya,"}',
      true
    ),
    (
      'Anggur Klasik',
      'Amplop merah marun pekat dengan kertas perkamen lembut untuk surat cinta panjang penuh gairah dan ketulusan.',
      'Rindu Mendalam',
      '{"paperStyle":"paper-vintage","fontFamily":"Cormorant Garamond","fontSize":"lg","textColor":"#2C1E21","envelopeColor":"#7B2840","sealColor":"#561B33","ornament":"hearts","animationEffect":"confetti","signature":"Selalu merindukanmu,"}',
      true
    ),
    (
      'Pagi di Paris',
      'Kesederhanaan kertas linen hangat dengan sentuhan mawar pastel untuk sapaan manis di awal hari.',
      'Catatan Pagi',
      '{"paperStyle":"paper-cream","fontFamily":"Cormorant Garamond","fontSize":"md","textColor":"#2C1E21","envelopeColor":"#EFE6D9","sealColor":"#D6A5AC","ornament":"floral","animationEffect":"petals","signature":"Selamat pagi, sayang,"}',
      false
    )
) as v(name, description, category, design_config, is_premium)
where not exists (
  select 1 from public.letter_templates lt where lt.name = v.name and lt.is_active = true
);
