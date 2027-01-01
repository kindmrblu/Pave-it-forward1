# Pave It Forward end-to-end test plan

Run this plan against the feature preview with separate test accounts. Do not use real payment details or attempt live charges.

## Invitation-only signup

1. Confirm the Supabase Before User Created Auth Hook is enabled and points to `public.hook_restrict_signup_to_invited_emails`.
2. Attempt account creation with an email address that has no invitation; confirm Auth rejects it.
3. As the trusted administrator, create an invitation for a new test email in `/admin/invitations`.
4. Sign up with that exact email; confirm the account is created and the invitation is marked accepted.
5. Attempt to use the same invitation for a second account; confirm it is rejected.
6. Revoke a pending invitation and confirm the matching email can no longer create an account.
7. Confirm existing accounts can still sign in.
8. Confirm a pending invitation remains valid indefinitely unless revoked.
9. Confirm accepted members have one active permanent row in `public.paver_memberships` and no membership expiry date.
10. Confirm membership remains active after sign-out/sign-in and is not tied to payment or subscription status.

## Accounts and roles

Create at least three test users:
- Paver A: a discoverable Paver profile.
- Paver B: another discoverable Paver profile.
- Partner owner: an organization applicant.

Separately assign a trusted administrator role to a designated moderator using the steps in docs/ADMIN_MODERATION_SETUP.md. Do not assign admin to ordinary test Pavers.

## Paver Network and peer connections

1. Sign in as Paver A and complete a Paver profile. Turn discoverability on.
2. Sign in as Paver B and confirm Paver A appears in /world with only opted-in public profile details.
3. Send Paver A a connection request with an introduction.
4. Sign in as Paver A and open /connections. Confirm the request appears as incoming.
5. Accept the request and confirm it becomes accepted.
6. Send a message from each account. Confirm both participants can read the conversation.
7. Confirm a third account cannot read either the connection or messages.
8. Confirm a duplicate active request is prevented.
9. Turn discoverability off for a test profile and confirm it no longer appears in the public network or accepts new general connection requests.

## Community partner application

1. Sign in as the partner owner and open /partner.
2. Submit a company name, resource/service description, optional website/logo, location, and public visibility choice.
3. Confirm the application appears as pending in the owner's status panel and in the admin moderation queue.
4. Confirm the public directory does not show the pending organization.
5. As admin, approve the organization.
6. Confirm a public-visibility verified organization appears in /world with its website/logo.
7. Confirm a private-visibility verified organization remains hidden from the public directory.
8. Submit another application and reject it with a reason. Confirm the owner can see the private review note.
9. Confirm the organization owner cannot change verification_status or owner_id through the client API.

## Paver University

1. Sign in and accept the standards review and Paver commitment.
2. Confirm enrollment is saved.
3. Complete each of the eight lessons and answer all four questions.
4. Confirm a score below 75% is recorded as failed and does not mark the course complete.
5. Confirm a score of 75% or more records course completion.
6. Confirm users cannot directly insert, update, or delete course progress through the client API.
7. Confirm the final assessment remains locked until all eight core courses are passed.
8. Pass the ten-question final assessment at 80% or more.
9. Confirm the Paver Graduate milestone timestamp is written by the server and cannot be set by the client.
10. Confirm Master Paver and Paver Mentor are not automatically granted.

## Marketplace

1. Create a listing with a photo and a visible paid-task offer.
2. Confirm the listing is pending until moderation approval.
3. Approve it as admin and confirm it appears in the public marketplace.
4. Apply from multiple Paver accounts.
5. As the poster, review applicants and select one.
6. Confirm the listing is assigned and disappears from public listings.
7. Confirm other pending applicants are declined and no longer see an active rejection item.
8. Confirm only the owner and selected Paver can access the assigned listing.
9. Confirm private details are not exposed in public listing views.

## Payments and fee invariants — test mode only

Do not attempt to charge real cards or transfer real funds. PaymentIntent creation, webhook processing, delayed transfers, separate Paver fee collection, refunds, disputes, supporter checkout, and charitable donation checkout are not yet implemented.

When implemented, test all of the following using Stripe test mode and test connected accounts:

1. For a $25.00 task, show the customer $25.00 task amount + $0.99 customer fee = $25.99 total before acceptance.
2. Show the Paver the full $25.00 task payout and a separate $0.99 platform fee before acceptance.
3. Confirm the Paver's $0.99 fee is collected as a separate authorized charge and is never deducted from the $25.00 task payout.
4. Confirm neither party can accept an outdated or altered fee agreement; persist the exact agreement version and acceptance timestamps.
5. Confirm the task cannot enter progress until required task payment and both separately agreed platform fees are confirmed by verified server-side events.
6. Confirm client redirects alone cannot mark a payment successful.
7. Confirm duplicate webhook deliveries do not create duplicate ledger updates or charges.
8. Confirm the Paver receives the full $25.00 only after customer-confirmed completion and all transfer eligibility checks pass.
9. Confirm failed payments, canceled PaymentIntents, failed transfers, refunds, disputes, and transfer reversals are recorded and recoverable through an auditable operator workflow.
10. Confirm supporter payments to individual Pavers are separate from task payments and are not described as tax-deductible.
11. Confirm a charitable donation cannot be accepted until the fiscal sponsor has approved the project, donation wording, fund flow, fee treatment, grant/disbursement process, and receipts.
12. Confirm charitable donations use sponsor-controlled approved payment/accounting flows, separate from business revenue and direct Paver support.
13. Confirm the sponsor stays visually secondary in the Pave It Forward experience while appearing in all legally, processor-, receipt-, and contract-required disclosures.
14. Confirm all public pages, agreements, receipts, refunds, and support pages use accurate fee, recipient, and tax language.

## Privacy and map

1. Save a Paver profile photo and confirm it is served with a short-lived signed URL.
2. Confirm a non-discoverable profile does not appear in public network results.
3. Create a city-precision footprint and confirm only the opted-in public record appears on the map.
4. Create region/country precision footprints with stored coordinates and confirm the public map view returns null coordinates for those records.
5. Confirm private footprints and unverified organizations are not visible publicly.
6. Confirm no public profile response contains Stripe account identifiers or server-managed Stripe status fields.
