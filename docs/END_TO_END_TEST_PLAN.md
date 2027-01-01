# Pave It Forward end-to-end test plan

Run this plan against the feature preview with separate test accounts. Do not use real payment details or attempt live charges.

## Invitation-only signup\n\n1. Confirm the Supabase **Before User Created** Auth Hook is enabled and points to `public.hook_restrict_signup_to_invited_emails`.\n2. Attempt account creation with an email address that has no invitation; confirm Auth rejects it.\n3. As the trusted administrator, create an invitation for a new test email in `/admin/invitations`.\n4. Sign up with that exact email; confirm the account is created and the invitation is marked accepted.\n5. Attempt to use the same invitation for a second account; confirm it is rejected.\n6. Revoke a pending invitation and confirm the matching email can no longer create an account.\n7. Confirm existing accounts can still sign in.\n8. Confirm a pending invitation remains valid indefinitely unless revoked.\n9. Confirm accepted members have one active permanent row in `public.paver_memberships` and no membership expiry date.\n10. Confirm membership remains active after sign-out/sign-in and is not tied to payment or subscription status.\n\n## Accounts and roles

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

## Privacy and map

1. Save a Paver profile photo and confirm it is served with a short-lived signed URL.
2. Confirm a non-discoverable profile does not appear in public network results.
3. Create a city-precision footprint and confirm only the opted-in public record appears on the map.
4. Create region/country precision footprints with stored coordinates and confirm the public map view returns null coordinates for those records.
5. Confirm private footprints and unverified organizations are not visible publicly.
6. Confirm no public profile response contains Stripe account identifiers or server-managed Stripe status fields.

## Payments and donations — intentionally blocked

Do not attempt to charge real cards or transfer real funds. PaymentIntent creation, webhook processing, delayed transfers, refunds, disputes, and donation checkout are not implemented. Complete docs/PAYMENTS_ARCHITECTURE.md and GitHub issue #3 in Stripe test mode before enabling any payment flow.
