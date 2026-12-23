-- Step 75: opt-in for the good deals email (Victor, 2026-12-23).
-- One row = the user ticked the box, created_at = when they agreed. Opting out deletes the row.
-- The token goes in the unsubscribe link of each email, so it works without signing in.
-- It is not readable by users, only by the server (service role).
-- Run once in Supabase > SQL Editor, before the deploy.

create table public.deal_email_optins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

comment on table public.deal_email_optins is
  'Users who asked for the good deals email. No row means no such email, ever.';

alter table public.deal_email_optins enable row level security;

create policy "Users read their own deals email choice"
  on public.deal_email_optins for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users opt in to the deals email"
  on public.deal_email_optins for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users opt out of the deals email"
  on public.deal_email_optins for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.deal_email_optins from anon, authenticated;
grant select (user_id, created_at), insert (user_id), delete on public.deal_email_optins to authenticated;
grant select, delete on public.deal_email_optins to service_role;
