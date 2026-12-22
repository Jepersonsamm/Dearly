-- Allow up to 12 Polaroid photos per letter/scrapbook on Dearly Plus
update public.subscription_plans
set feature_limits = jsonb_set(feature_limits, '{max_photos_per_letter}', '12'::jsonb)
where code = 'premium';
