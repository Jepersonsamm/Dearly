-- Update Dearly Plus plan price from 39000 to 20000 IDR

update public.subscription_plans
set price = 20000
where code = 'premium';
