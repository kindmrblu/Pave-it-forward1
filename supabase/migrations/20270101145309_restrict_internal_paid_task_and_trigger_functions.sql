create or replace function public.record_paid_task_payment(p_transaction_id uuid,p_stripe_payment_intent_id text)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role','') <> 'service_role' then
    raise exception 'Only the verified payment service can record payment';
  end if;
  if nullif(trim(coalesce(p_stripe_payment_intent_id,'')), '') is null then
    raise exception 'A Stripe payment intent ID is required';
  end if;
  update public.paid_task_transactions
  set status='work_in_progress',stripe_payment_intent_id=p_stripe_payment_intent_id,
      paid_at=coalesce(paid_at,now()),updated_at=now()
  where id=p_transaction_id and status='pending'
    and customer_agreed_at is not null and paver_agreed_at is not null and dispute_open=false;
  if not found then
    if exists(select 1 from public.paid_task_transactions t where t.id=p_transaction_id
      and t.status in ('work_in_progress','completion_submitted','transfer_pending','completed')
      and t.stripe_payment_intent_id=p_stripe_payment_intent_id and t.paid_at is not null) then return; end if;
    raise exception 'Payment cannot be recorded for this transaction state or agreement';
  end if;
end;
$function$;

create or replace function public.record_paid_task_transfer(p_transaction_id uuid,p_stripe_transfer_id text)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role','') <> 'service_role' then
    raise exception 'Only the verified payout service can record a transfer';
  end if;
  if nullif(trim(coalesce(p_stripe_transfer_id,'')), '') is null then
    raise exception 'A Stripe transfer ID is required';
  end if;
  update public.paid_task_transactions
  set status='completed',stripe_transfer_id=p_stripe_transfer_id,
      transferred_at=coalesce(transferred_at,now()),updated_at=now()
  where id=p_transaction_id and status='transfer_pending'
    and paid_at is not null and completion_confirmed_at is not null and dispute_open=false;
  if not found then
    if exists(select 1 from public.paid_task_transactions t where t.id=p_transaction_id
      and t.status='completed' and t.stripe_transfer_id=p_stripe_transfer_id and t.transferred_at is not null) then return; end if;
    raise exception 'Transfer cannot be recorded before payment and completion confirmation';
  end if;
end;
$function$;

revoke all on function public.record_paid_task_payment(uuid,text) from public,anon,authenticated;
grant execute on function public.record_paid_task_payment(uuid,text) to service_role;
revoke all on function public.record_paid_task_transfer(uuid,text) from public,anon,authenticated;
grant execute on function public.record_paid_task_transfer(uuid,text) to service_role;
revoke all on function public.notify_all_responders_for_listing() from public,anon,authenticated;