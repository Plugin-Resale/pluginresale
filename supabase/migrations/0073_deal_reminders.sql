-- Step 73: reminders and automatic cancellation for purchases that stall (Victor, 2026-12-01).
-- Found on 2026-12-01: 5 of the 8 real purchases were stuck for over a month, which kept
-- their listings reserved and unbuyable. A daily Vercel cron (/api/cron/deal-reminders) now:
--   requested (seller has not confirmed the payment):
--     day 3   reminder to both sides
--     day 10  last warning to both sides (and at least 3 days after the reminder)
--     4 days after the warning: cancelled, listing back to active, both sides told
--   paid (buyer has not confirmed the license):
--     7 and 21 days after the payment was confirmed: reminder to the buyer, nothing more
-- A purchase gets at most one step per run, so an old one walks through the steps
-- over a week instead of being cancelled on the first run.
-- cancelled_by stays null when the site cancels.
-- Run once in Supabase > SQL Editor.

alter table public.deals
  add column reminders_sent smallint not null default 0,
  add column last_reminder_at timestamptz,
  add column paid_reminders_sent smallint not null default 0,
  add column paid_last_reminder_at timestamptz;

-- Marks the due purchases and returns them in the same statement, so two runs
-- at the same time never email twice. kind is one of
-- cancelled, final_warning, reminder, license_reminder.
create function public.claim_deal_reminders()
returns table (
  deal_id bigint,
  listing_id bigint,
  buyer_id uuid,
  seller_id uuid,
  developer_name text,
  plugin_name text,
  price_eur numeric,
  kind text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  create temporary table claimed (deal_id bigint, kind text) on commit drop;

  with due as (
    update public.deals d
    set status = 'cancelled', cancelled_at = now(), cancelled_by = null
    where d.status = 'requested'
      and d.reminders_sent >= 2
      and d.last_reminder_at < now() - interval '4 days'
    returning d.id, d.listing_id
  ), freed as (
    update public.listings l
    set status = 'active'
    from due
    where l.id = due.listing_id and l.status = 'reserved'
  )
  insert into claimed select due.id, 'cancelled' from due;

  with due as (
    update public.deals d
    set reminders_sent = 2, last_reminder_at = now()
    where d.status = 'requested'
      and d.reminders_sent = 1
      and d.created_at < now() - interval '10 days'
      and d.last_reminder_at < now() - interval '3 days'
    returning d.id
  )
  insert into claimed select due.id, 'final_warning' from due;

  with due as (
    update public.deals d
    set reminders_sent = 1, last_reminder_at = now()
    where d.status = 'requested'
      and d.reminders_sent = 0
      and d.created_at < now() - interval '3 days'
    returning d.id
  )
  insert into claimed select due.id, 'reminder' from due;

  with due as (
    update public.deals d
    set paid_reminders_sent = d.paid_reminders_sent + 1, paid_last_reminder_at = now()
    where d.status = 'paid'
      and (
        (d.paid_reminders_sent = 0 and d.paid_at < now() - interval '7 days')
        or (d.paid_reminders_sent = 1
            and d.paid_at < now() - interval '21 days'
            and d.paid_last_reminder_at < now() - interval '7 days')
      )
    returning d.id
  )
  insert into claimed select due.id, 'license_reminder' from due;

  return query
    select d.id, d.listing_id, d.buyer_id, d.seller_id, dev.name, p.name, d.price_eur, c.kind
    from claimed c
    join public.deals d on d.id = c.deal_id
    join public.listings l on l.id = d.listing_id
    join public.plugins p on p.id = l.plugin_id
    join public.developers dev on dev.id = p.developer_id
    order by d.id;
end;
$$;

revoke all on function public.claim_deal_reminders() from public, anon, authenticated;
grant execute on function public.claim_deal_reminders() to service_role;
