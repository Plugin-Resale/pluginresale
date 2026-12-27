-- Step 80: where each new account came from (Victor, 2026-12-27, to measure the Agartha
-- Studio Tours sponsorship and later campaigns).
-- The browser keeps the source of the visit (the utm_source of the link, else the site the
-- visitor came from, else "direct") for the time the tab stays open, and sends it with the
-- sign-in form. sign_in_sources holds it by email until the sign-in link is opened, because
-- the link often opens in another browser (same reason as sign_in_redirects, step 37).
-- signup_sources keeps one row per account, written once, when the account is new.
-- No RLS policy on purpose: only the server, with the service role key, reads or writes them.
-- Run once in Supabase > SQL Editor.

create table public.sign_in_sources (
  email text primary key,
  source text not null check (source ~ '^[a-z0-9._-]{1,60}$'),
  created_at timestamptz not null default now()
);

alter table public.sign_in_sources enable row level security;
revoke all on public.sign_in_sources from anon, authenticated;
grant select, insert, update, delete on public.sign_in_sources to service_role;

create table public.signup_sources (
  user_id uuid primary key references auth.users (id) on delete cascade,
  source text not null check (source ~ '^[a-z0-9._-]{1,60}$'),
  created_at timestamptz not null default now()
);

comment on table public.signup_sources is
  'Where a new account came from: utm_source of the link, else the referring site, else direct.';

alter table public.signup_sources enable row level security;
revoke all on public.signup_sources from anon, authenticated;
grant select, insert, delete on public.signup_sources to service_role;
