-- Step 77: new price of a plugin + price drop emails (Victor, 2026-12-27).
-- 1. plugins.new_price = the developer list price of the same product and major version,
--    filled by us with supabase/scripts/set-plugin-new-price.mjs, never guessed at runtime.
--    new_price_eur is the same amount in euros at the rate of the day it was checked.
--    new_sale_price is the lower price seen on that page the same day when a sale was on
--    (same currency). Shown on listings as the saving compared to buying new, and no saving
--    is shown when the developer sale was cheaper than the used license.
-- 2. listings.price_floor_eur = the lowest price already announced for a listing.
--    When the seller lowers the price at least 5 percent under it, claim_price_drop()
--    returns who to email (alerts on the plugin, people who wrote to the seller or made
--    an offer on the listing) and moves the floor, so each drop is announced once.
-- Run once in Supabase > SQL Editor, before the deploy.

alter table public.plugins
  add column new_price numeric(10, 2) check (new_price > 0),
  add column new_price_currency text check (new_price_currency in ('EUR', 'USD', 'GBP')),
  add column new_price_eur numeric(10, 2) check (new_price_eur > 0),
  add column new_sale_price numeric(10, 2) check (new_sale_price > 0 and new_sale_price < new_price),
  add column new_price_url text,
  add column new_price_checked date,
  add constraint plugins_new_price_complete check (
    (new_price is null) = (new_price_currency is null)
    and (new_price is null) = (new_price_eur is null)
    and (new_price is null) = (new_price_checked is null)
  );

grant update (new_price, new_price_currency, new_price_eur, new_sale_price, new_price_url,
              new_price_checked)
  on public.plugins to service_role;

-- Listing cards carry the new price. New columns last, a view cannot reorder its columns.
create or replace view public.listing_cards with (security_invoker = true) as
select
  l.id, l.status, l.price_eur, l.version, l.formats, l.description, l.created_at,
  l.seller_id, pr.username as seller_username, pr.created_at as seller_since,
  p.id as plugin_id, p.name as plugin_name, p.category,
  d.id as developer_id, d.name as developer_name, d.slug as developer_slug,
  d.transferable, d.no_fee,
  ss.avg_rating as seller_avg_rating, ss.review_count as seller_review_count,
  p.image_path as plugin_image_path, l.proof_image_path,
  pr.avatar_path as seller_avatar_path,
  p.new_price as plugin_new_price, p.new_price_currency as plugin_new_price_currency,
  p.new_price_eur as plugin_new_price_eur, p.new_sale_price as plugin_new_sale_price
from public.listings l
join public.plugins p on p.id = l.plugin_id
join public.developers d on d.id = p.developer_id
join public.profiles pr on pr.id = l.seller_id
left join public.seller_stats ss on ss.seller_id = l.seller_id;

grant select on public.listing_cards to anon, authenticated;

-- Price floor: starts at the price the listing is created with.
alter table public.listings add column price_floor_eur numeric;
update public.listings set price_floor_eur = price_eur;

create function public.set_listing_price_floor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.price_floor_eur := new.price_eur;
  return new;
end;
$$;

create trigger listings_price_floor
  before insert on public.listings
  for each row execute function public.set_listing_price_floor();

-- Called by the server right after a seller changes a price. Returns one row per person
-- to email, and nothing when the price did not fall 5 percent under the floor.
create function public.claim_price_drop(p_listing_id bigint)
returns table (
  user_id uuid,
  old_price numeric,
  new_price numeric,
  developer_name text,
  plugin_name text
)
language sql
security definer
set search_path = ''
as $$
  with before as (
    select l.id, l.price_floor_eur as old_price
    from public.listings l
    where l.id = p_listing_id
      and l.status = 'active'
      and l.price_eur <= l.price_floor_eur * 0.95
    for update
  ),
  dropped as (
    update public.listings l
    set price_floor_eur = l.price_eur
    from before
    where l.id = before.id
    returning l.id, l.seller_id, l.plugin_id, before.old_price, l.price_eur
  ),
  recipients as (
    select a.user_id from public.listing_alerts a join dropped on a.plugin_id = dropped.plugin_id
    union
    select m.from_id from public.messages m join dropped on m.listing_id = dropped.id
    union
    select o.buyer_id from public.offers o join dropped on o.listing_id = dropped.id
  )
  select r.user_id, dropped.old_price, dropped.price_eur, d.name, p.name
  from dropped
  join public.plugins p on p.id = dropped.plugin_id
  join public.developers d on d.id = p.developer_id
  join recipients r on r.user_id <> dropped.seller_id
$$;

revoke all on function public.claim_price_drop(bigint) from public, anon, authenticated;
grant execute on function public.claim_price_drop(bigint) to service_role;
