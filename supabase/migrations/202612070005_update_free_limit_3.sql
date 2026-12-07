-- Reduce Free plan max_letters quota from 10 to 3

update public.subscription_plans
set feature_limits = jsonb_set(feature_limits, '{max_letters}', '3'::jsonb, true)
where code = 'free';
