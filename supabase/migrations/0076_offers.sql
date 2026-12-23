-- Step 76: make an offer (design approved by Victor, 2026-12-23).
-- A buyer proposes a lower price, the seller accepts or declines within 3 days. An accepted
-- offer lets that buyer buy at that price for 48 hours. Nothing is reserved until they confirm
-- on the purchase page, so someone else can still buy at the listed price meanwhile.
-- expires_at is the deadline of the current status (answer, then purchase). An offer past it is
-- expired: nothing has to run for that.
-- Rules: at least half the listed price, below it, one live offer and two offers in total per
-- buyer and listing. Every write goes through the functions below.
-- Run once in Supabase > SQL Editor, before the deploy.

create table public.offers (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  amount_eur numeric(10, 2) not null check (amount_eur >= 1),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'used')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 days',
  check (buyer_id <> seller_id)
);

create index offers_listing_id_idx on public.offers (listing_id);
create index offers_buyer_id_idx on public.offers (buyer_id);
create index offers_seller_id_idx on public.offers (seller_id);

alter table public.offers enable row level security;

create policy "Buyer and seller see their offers" on public.offers
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));

revoke all on public.offers from anon, authenticated;
grant select on public.offers to authenticated;

create function public.make_offer(p_listing_id bigint, p_amount numeric)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing public.listings%rowtype;
  v_amount numeric := round(p_amount, 2);
  v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and username is not null) then
    raise exception 'USERNAME_REQUIRED';
  end if;

  -- The lock also keeps two offers sent at once from both passing the checks below.
  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found or v_listing.status <> 'active' then
    raise exception 'NOT_AVAILABLE';
  end if;
  if v_listing.seller_id = auth.uid() then
    raise exception 'OWN_LISTING';
  end if;
  if v_amount is null or v_amount < 1 or v_amount * 2 < v_listing.price_eur
     or v_amount >= v_listing.price_eur then
    raise exception 'BAD_AMOUNT';
  end if;
  if exists (select 1 from public.offers
             where listing_id = p_listing_id and buyer_id = auth.uid()
               and status in ('pending', 'accepted') and expires_at > now()) then
    raise exception 'OFFER_OPEN';
  end if;
  if (select count(*) from public.offers
      where listing_id = p_listing_id and buyer_id = auth.uid()) >= 2 then
    raise exception 'NO_OFFER_LEFT';
  end if;

  insert into public.offers (listing_id, buyer_id, seller_id, amount_eur)
  values (p_listing_id, auth.uid(), v_listing.seller_id, v_amount)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.answer_offer(p_offer_id bigint, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.offers o
  set status = case when p_accept then 'accepted' else 'declined' end,
      expires_at = case when p_accept then now() + interval '48 hours' else o.expires_at end
  where o.id = p_offer_id and o.seller_id = auth.uid()
    and o.status = 'pending' and o.expires_at > now()
    and p_accept is not null
    and (not p_accept or exists (select 1 from public.listings l
                                 where l.id = o.listing_id and l.status = 'active'));
  if not found then
    raise exception 'NOT_ALLOWED';
  end if;
end;
$$;

-- Buying now takes the price the buyer saw on the confirmation page. If it no longer matches
-- (offer expired, price changed by the seller) nothing is reserved. The old start_deal(bigint)
-- stays until the new code is live: it ignores offers.
create function public.start_deal(p_listing_id bigint, p_expected_price numeric)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing public.listings%rowtype;
  v_offer_id bigint;
  v_offer_amount numeric;
  v_price numeric;
  v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and username is not null) then
    raise exception 'USERNAME_REQUIRED';
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found or v_listing.status <> 'active' then
    raise exception 'NOT_AVAILABLE';
  end if;
  if v_listing.seller_id = auth.uid() then
    raise exception 'OWN_LISTING';
  end if;

  select o.id, o.amount_eur into v_offer_id, v_offer_amount
  from public.offers o
  where o.listing_id = p_listing_id and o.buyer_id = auth.uid()
    and o.status = 'accepted' and o.expires_at > now()
  order by o.id desc
  limit 1;

  v_price := least(v_listing.price_eur, v_offer_amount);
  if p_expected_price is distinct from v_price then
    raise exception 'PRICE_CHANGED';
  end if;

  insert into public.deals (listing_id, buyer_id, seller_id, price_eur)
  values (v_listing.id, auth.uid(), v_listing.seller_id, v_price)
  returning id into v_id;

  update public.offers set status = 'used' where id = v_offer_id;
  update public.listings set status = 'reserved' where id = v_listing.id;
  return v_id;
end;
$$;

revoke execute on function public.make_offer(bigint, numeric),
  public.answer_offer(bigint, boolean), public.start_deal(bigint, numeric) from public, anon;
grant execute on function public.make_offer(bigint, numeric),
  public.answer_offer(bigint, boolean), public.start_deal(bigint, numeric) to authenticated;

-- Same as 0009, plus the offers: nobody else needs them once the account is gone.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if exists (select 1 from public.deals
             where v_uid in (buyer_id, seller_id) and status in ('requested', 'paid')) then
    raise exception 'OPEN_DEAL';
  end if;

  insert into public.deleted_accounts (user_id, email, username)
  select u.id, u.email, p.username
  from auth.users u join public.profiles p on p.id = u.id
  where u.id = v_uid
  on conflict (user_id) do nothing;
  delete from public.deleted_accounts where deleted_at < now() - interval '1 year';

  delete from public.offers where v_uid in (buyer_id, seller_id);

  update public.listings set status = 'removed'
  where seller_id = v_uid and status = 'active';

  delete from public.listing_private
  where listing_id in (select id from public.listings where seller_id = v_uid);

  update public.profiles
  set username = 'deleted_' || substr(md5(id::text), 1, 12), deleted_at = now()
  where id = v_uid;
end;
$$;
