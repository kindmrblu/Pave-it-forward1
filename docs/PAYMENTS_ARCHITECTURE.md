# Pave It Forward — payments architecture and launch gates

## Intended transaction model

Pave It Forward is a two-sided U.S.-first service marketplace. The current product decision is:

- The posted service amount is the amount agreed for the work.
- The customer pays the posted service amount plus a separate $0.99 customer fee.
- The Paver's transfer is the posted service amount less a separate $0.99 Paver fee.
- Both sides must accept the fee agreement before the customer is charged.
- The Paver transfer is initiated only after the customer confirms completion and all safety/eligibility checks pass.
- Donations/supporter contributions are separate products and must never change task ratings, Paver University recognition, or task payment records.

For a posted task amount of $25.00, the intended customer charge is $25.99 and the intended Paver transfer is $24.01. The platform's gross fee allocation is $1.98 before Stripe processing fees, refunds, disputes, and other costs.

## Candidate Stripe architecture

The Stripe Connect planner recommends a marketplace using **separate charges and transfers** because funds must not be transferred to the Paver at initial payment. The platform creates the customer charge on its own Stripe account, then creates a separate transfer to the Paver's eligible connected account after completion confirmation.

Important consequences:
- The platform is the merchant of record for the indirect charge and carries responsibility for refunds, disputes, chargebacks, and related costs.
- Destination charges are not suitable for this hold-until-completion flow because they transfer funds automatically.
- The transfer must be linked to the original charge using source_transaction where supported, and use a stable transfer_group.
- Stripe webhook events must be verified using the webhook signing secret, persisted/deduplicated, and processed idempotently.
- Do not treat a client-side success redirect as proof of payment. Only verified server-side Stripe events may move the ledger into paid state.
- A refund does not automatically reverse a separate transfer. Refund and transfer reversal decisions need an explicit policy and auditable operations.
- A dispute immediately affects the platform balance. Dispute evidence and transfer reversal decisions need an operator workflow and response deadlines.

References:
- https://docs.stripe.com/connect/separate-charges-and-transfers
- https://docs.stripe.com/connect/marketplace/tasks/refunds-disputes
- https://docs.stripe.com/connect/charges
- https://docs.stripe.com/webhooks

## Required backend lifecycle

1. A listing owner chooses one responder. The database creates a pending paid-task ledger row and records the immutable fee agreement version.
2. Both customer and Paver accept the exact task amount and separate fee terms. The server checks the identities and records each acceptance timestamp.
3. A trusted server function creates a PaymentIntent for posted_price_cents + 99. It must use an idempotency key derived from the transaction ID and refuse any transaction that is not eligible for payment.
4. A verified payment_intent.succeeded webhook updates the ledger through a server-only finalizer. Payment failures and cancellations must also be handled.
5. Work can move into progress only after confirmed payment.
6. The Paver submits completion details. The customer confirms completion.
7. A trusted server function checks the transaction state, both fee agreements, the connected account's transfer capability, the amount, currency, and source charge, then transfers posted_price_cents - 99 to the Paver with an idempotency key.
8. A verified transfer event or successful API result updates the ledger. Failed transfers remain retryable without duplicate transfers.
9. Refunds, disputes, and transfer reversals have separate auditable paths. Never silently rewrite completed payment records.

## Required event handling

At minimum, implement and test:
- payment_intent.succeeded
- payment_intent.payment_failed
- payment_intent.canceled
- charge.refunded
- charge.dispute.created
- charge.dispute.updated
- transfer.created and transfer.reversed (or the current equivalent events supported by the chosen Connect configuration)

Use a durable webhook event-id table with a unique constraint, verify signatures before accepting events, and acknowledge duplicate deliveries safely.

## Existing project state

The Supabase database already contains paid_task_transactions, a private Connect-account mapping, fee invariants, agreement timestamps, completion/dispute fields, and server-only finalizer functions. The deployed paver-stripe-connect Edge Function currently handles Express onboarding/status only. It is not a payment processor.

## Before implementing or enabling payments

- Confirm the correct Stripe account for Pave It Forward. The only Stripe account context visible in this working session was live-mode and labelled brec; it has not been confirmed as the intended business account.
- Obtain a usable Stripe test-mode context and test Connect account setup. Do not test by creating real charges.
- Reconcile the current Express onboarding account configuration with Stripe's current Connect marketplace guidance. Do not create a second connected account for an existing Paver without a deliberate migration plan.
- Confirm the platform's merchant-of-record, refund, dispute, cancellation, and customer-completion policies.
- Verify Stripe account country, platform liability settings, and domestic connected-account scope before choosing the exact charge/transfer API configuration.
- Build the payment intent, webhook, transfer, refund, reversal, and dispute functions as separate trusted server operations; keep secret keys out of browser code.
- Complete end-to-end tests in test mode before enabling live payments.

**No live payment, payout, or Stripe account configuration change was made during this project audit.**
