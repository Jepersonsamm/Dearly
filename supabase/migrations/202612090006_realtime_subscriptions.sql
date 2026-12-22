-- Enable Realtime change events on subscriptions & payments so active user sessions reflect admin grant/revoke/approval immediately

alter table public.subscriptions replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.subscriptions;
exception
  when duplicate_object or undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.payments;
exception
  when duplicate_object or undefined_object then null;
end $$;
