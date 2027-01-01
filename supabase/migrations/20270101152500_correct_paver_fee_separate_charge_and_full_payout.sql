-- Correct the Paver fee model: the task payout remains the full posted amount.
-- The Paver's $0.99 platform fee is collected separately and recorded independently.
alter table public.paid_task_transactions
  drop constraint if exists paid_task_paver_net_matches_fees;

alter table public.paid_task_transactions
  drop column paver_net_cents;

alter table public.paid_task_transactions
  add column paver_net_cents bigint generated always as (posted_price_cents) stored;

alter table public.paid_task_transactions
  add column paver_fee_payment_intent_id text,
  add column paver_fee_paid_at timestamptz;

alter table public.paid_task_transactions
  add constraint paid_task_paver_net_matches_posted_amount
  check (paver_net_cents = posted_price_cents and paver_net_cents > 0);

create unique index paid_task_transactions_paver_fee_payment_intent_id_key
  on public.paid_task_transactions (paver_fee_payment_intent_id)
  where paver_fee_payment_intent_id is not null;

create or replace function public.record_paid_task_payment(
  p_transaction_id uuid,
  p_stripe_payment_intent_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_role text := coalesce(auth.jwt() ->> 'role', '');
begin
  if v_role <> 'service_role' then
    raise exception 'Only the verified payment service can record payment';
  end if;
  if nullif(trim(coalesce(p_stripe_payment_intent_id, '')), '') is null then
    raise exception 'A Stripe payment intent ID is required';
  end if;

  update public.paid_task_transactions
  set stripe_payment_intent_id = p_stripe_payment_intent_id,
      paid_at = coalesce(paid_at, now()),
      status = case when paver_fee_paid_at is not null then 'work_in_progress' else 'paid' end,
      updated_at = now()
  where id = p_transaction_id
    and status in ('pending', 'paid')
    and customer_agreed_at is not null
    and paver_agreed_at is not null
    and customer_fee_agreed_at is not null
    and paver_fee_agreed_at is not null
    and dispute_open = false
    and (stripe_payment_intent_id is null or stripe_payment_intent_id = p_stripe_payment_intent_id);

  if not found then
    if exists (
      select 1 from public.paid_task_transactions t
      where t.id = p_transaction_id
        and t.status in ('paid', 'work_in_progress', 'completion_submitted', 'transfer_pending', 'completed')
        and t.stripe_payment_intent_id = p_stripe_payment_intent_id
        and t.paid_at is not null
    ) then
      return;
    end if;
    raise exception 'Customer payment cannot be recorded for this transaction state or fee agreement';
  end if;
end;
$function$;

create or replace function public.record_paver_platform_fee_payment(
  p_transaction_id uuid,
  p_stripe_payment_intent_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_role text := coalesce(auth.jwt() ->> 'role', '');
begin
  if v_role <> 'service_role' then
    raise exception 'Only the verified payment service can record the Paver platform fee';
  end if;
  if nullif(trim(coalesce(p_stripe_payment_intent_id, '')), '') is null then
    raise exception 'A Stripe Paver-fee payment intent ID is required';
  end if;

  update public.paid_task_transactions
  set paver_fee_payment_intent_id = p_stripe_payment_intent_id,
      paver_fee_paid_at = coalesce(paver_fee_paid_at, now()),
      status = case when paid_at is not null then 'work_in_progress' else 'paid' end,
      updated_at = now()
  where id = p_transaction_id
    and status in ('pending', 'paid')
    and customer_agreed_at is not null
    and paver_agreed_at is not null
    and customer_fee_agreed_at is not null
    and paver_fee_agreed_at is not null
    and dispute_open = false
    and (paver_fee_payment_intent_id is null or paver_fee_payment_intent_id = p_stripe_payment_intent_id);

  if not found then
    if exists (
      select 1 from public.paid_task_transactions t
      where t.id = p_transaction_id
        and t.status in ('paid', 'work_in_progress', 'completion_submitted', 'transfer_pending', 'completed')
        and t.paver_fee_payment_intent_id = p_stripe_payment_intent_id
        and t.paver_fee_paid_at is not null
    ) then
      return;
    end if;
    raise exception 'Paver fee cannot be recorded for this transaction state or fee agreement';
  end if;
end;
$function$;

revoke all on function public.record_paid_task_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.record_paid_task_payment(uuid, text) to service_role;

revoke all on function public.record_paver_platform_fee_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.record_paver_platform_fee_payment(uuid, text) to service_role;
