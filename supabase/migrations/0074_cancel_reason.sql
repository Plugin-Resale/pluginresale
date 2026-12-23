-- Step 74: ask why a purchase is cancelled (Victor, 2026-12-23).
-- 9 of the 10 purchases started in December 2026 were cancelled and nothing said why.
-- The reason and the optional note are shown to the other side of the purchase.
-- The old cancel_deal(bigint) stays until the new code is live, so the site keeps
-- working between this script and the deploy. Existing and automatic cancellations
-- keep a null reason.
-- Run once in Supabase > SQL Editor, before the deploy.

alter table public.deals
  add column cancel_reason text check (cancel_reason in (
    'not_ready', 'changed_mind', 'price', 'no_reply', 'transfer_rules', 'paypal',
    'no_payment', 'sold_elsewhere', 'keeping_it', 'cannot_transfer', 'other')),
  add column cancel_note text check (char_length(cancel_note) <= 500);

create function public.cancel_deal(p_deal_id bigint, p_reason text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing_id bigint;
begin
  if p_reason is null then
    raise exception 'REASON_REQUIRED';
  end if;

  update public.deals
  set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(),
      cancel_reason = p_reason, cancel_note = nullif(btrim(p_note), '')
  where id = p_deal_id and auth.uid() in (buyer_id, seller_id) and status = 'requested'
  returning listing_id into v_listing_id;
  if not found then
    raise exception 'NOT_ALLOWED';
  end if;

  update public.listings set status = 'active' where id = v_listing_id and status = 'reserved';
end;
$$;

revoke execute on function public.cancel_deal(bigint, text, text) from public, anon;
grant execute on function public.cancel_deal(bigint, text, text) to authenticated;
