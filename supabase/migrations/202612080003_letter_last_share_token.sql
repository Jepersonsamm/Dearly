-- Store last generated share token on letters (RLS restricts SELECT to owner/admin only)
-- so owners can still copy/preview their active share link after refreshing the page.
alter table public.letters
  add column if not exists last_share_token text;
