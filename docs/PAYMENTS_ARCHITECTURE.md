# Pave It Forward — payments architecture and launch gates

## Confirmed transaction model

Pave It Forward is a two-sided U.S.-first service marketplace. The user's confirmed fee decision is:

- The posted service amount belongs to the Paver and is not reduced by the platform fee.
- The customer pays the posted service amount plus a separate $0.99 platform fee.
- The Paver receives the full posted service amount and separately pays a $0.99 platform fee.
- Both parties must see and accept the exact fee terms before either side is charged.
- The two $0.99 fees are separate charges, not deductions from the task amount or Paver payout.
- The Paver transfer is initiated only after customer-confirmed completion and all safety/eligibility checks pass.
- Supporter payments to individual Pavers are separate voluntary support transactions; they are not task payments, do not change task ratings or Paver University recognition, and are not represented as tax-deductible charitable gifts.
- Charitable donations are a separate, sponsor-administered flow. The fiscal sponsor remains in the background as the public-facing brand remains Pave It Forward; sponsor identity, control, and required disclosures must still be shown where law, the sponsor agreement, payment processing, or donation receipts require them.

Example for a $25.00 task:
- Customer task payment: $25.00
- Customer platform fee: $0.99
- Customer total: $25.99
- Paver task payout: $25.00
- Paver platform fee: $0.99, charged separately
- Platform gross fee revenue: $1.98 before Stripe processing fees, refunds, disputes, taxes, and other costs.

Do not implement the Paver's fee by reducing the $25.00 transfer to $24.01. The fee must be collected separately and transparently.

## Candidate Stripe architecture

The task-payment flow may use separate charges and transfers because the Paver is paid only after completion confirmation. The customer task charge is created on the platform account; the Paver transfer is created later to the eligible connected account. The Paver's separate $0.99 fee is a distinct platform charge to the Paver, using a payment method and consent flow that Stripe permits for the chosen account configuration.

Important consequences:
- Confirm the appropriate Stripe Connect configuration and who is merchant of record before implementation.
- The platform may carry responsibility for refunds, disputes, chargebacks, and related costs depending on the selected charge type and account configuration.
- Destination charges are not suitable for a hold-until-completion flow if they transfer funds automatically.
- Link a delayed transfer to its original charge using source_transaction where supported and use a stable transfer_group.
- Verify webhook signatures, persist/deduplicate event IDs, and process events idempotently.
- Do not treat a client-side success redirect as proof of payment. Only verified server-side Stripe events may move a ledger into paid state.
- Refunds do not automatically reverse separate transfers. Refund and transfer-reversal decisions need an explicit policy and auditable operations.
- A dispute affects the platform balance and needs an operator workflow and response deadlines.
- Never charge the Paver's $0.99 without clear advance disclosure, affirmative acceptance, and a valid authorized payment method. Do not silently deduct it from the task payout.

References:
- https://docs.stripe.com/connect/separate-charges-and-transfers
- https://docs.stripe.com/connect/marketplace/tasks/refunds-disputes
- https://docs.stripe.com/connect/charges
- https://docs.stripe.com/webhooks

## Required backend lifecycle

1. A listing owner chooses one responder. The database creates a pending paid-task ledger row and records the immutable fee agreement version.
2. Both customer and Paver accept the exact task amount and separate $0.99 fee terms. Store each party's acceptance timestamp and the displayed terms/version.
3. A trusted server function creates the customer PaymentIntent for posted_price_cents + 99, with an idempotency key derived from the transaction ID.
4. A separate trusted server flow collects the Paver's $0.99 platform fee using a permitted, explicitly authorized payment method. Do not subtract this from the Paver's payout. Use a distinct ledger record and idempotency key.
5. Verified payment_intent.succeeded webhooks update the respective ledger records through server-only finalizers. Handle failures and cancellations.
6. Work can move into progress only after the required task payment and both fee collections are confirmed.
7. The Paver submits completion details. The customer confirms completion.
8. A trusted server function checks transaction state, both fee agreements, connected-account transfer capability, the full posted amount, currency, and source charge, then transfers posted_price_cents to the Paver with an idempotency key.
9. A verified transfer event or successful API result updates the ledger. Failed transfers remain retryable without duplicate transfers.
10. Refunds, disputes, and transfer reversals have separate auditable paths. Never silently rewrite completed payment records.

## Paver support and charitable donations

- Individual Paver support is a voluntary support/tip product with clear recipient, fee, refund, and tax language. Do not imply it is tax deductible.
- Charitable donations must be accepted and controlled by the selected fiscal sponsor under a written sponsorship agreement and approved charitable project/budget.
- Keep sponsor charitable funds, donation records, receipts, and reporting separate from the for-profit business and Stripe task-payment balances.
- Pave It Forward remains the public-facing project name. The sponsor can stay visually secondary, but it cannot be concealed where legal disclosures, donor receipts, processor requirements, or the sponsor agreement require identification.
- Do not launch charitable checkout until the sponsor has approved the project, donation wording, funds flow, fee treatment, grant/disbursement process, and reporting.
- Do not build a tax-deductible donation claim for direct Paver support.

## Existing project state

The Supabase database already contains paid_task_transactions, a private Connect-account mapping, fee invariants, agreement timestamps, completion/dispute fields, and server-only finalizer functions. The deployed paver-stripe-connect Edge Function currently handles Express onboarding/status only. It is not a payment processor.

## Before implementing or enabling payments

- Confirm the correct Stripe account for Pave It Forward. The only Stripe account context visible in the working session was live-mode and labelled brec; it has not been confirmed as the intended business account.
- Obtain a usable Stripe test-mode context and test Connect account setup. Do not test by creating real charges.
- Reconcile the current Express onboarding account configuration with Stripe's current Connect marketplace guidance. Do not create a second connected account for an existing Paver without a deliberate migration plan.
- Confirm merchant-of-record, refund, dispute, cancellation, and customer-completion policies.
- Confirm how Pavers authorize and pay their separate $0.99 fee without a payout deduction.
- Verify Stripe account country, platform liability settings, and domestic connected-account scope before choosing the exact charge/transfer API configuration.
- Build payment intent, webhook, transfer, refund, reversal, dispute, and supporter-payment functions as separate trusted server operations; keep secret keys out of browser code.
- Agree the fiscal sponsor's written terms before building/activating charitable donation checkout.
- Complete end-to-end tests in test mode before enabling live payments.

**No live payment, payout, or Stripe account configuration change is authorized by this architecture document.**
