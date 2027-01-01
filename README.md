# Pave It Forward

**Goodness has a destination. Every deed leaves a footprint.**

Pave It Forward is a community marketplace for people who need help, people who can help, and organizations willing to contribute resources. A Paver can contribute through practical work, knowledge, encouragement, supplies, funding, or connections.

## Current preview

Latest feature code passes GitHub Actions CI, but the newest Vercel preview is pending: the Vercel deployment API reached its daily free deployment limit. The older preview link is outdated and should not be used to review the newest Paver connection and partner features.

- Marketplace home: /
- Live opt-in Paver Network: /world
- Impact map: /impact
- Paver University: /university
- Paver profile: /profile
- Community partner application: /partner
- Administrator moderation: /admin
- Invitation management: /admin/invitations

The feature preview is not the production release. The production branch is intentionally kept separate while payments and final end-to-end testing remain incomplete.

## Current capabilities

- Need listings with photos and visible paid-task offers.
- Paver applications and owner selection of one responder.
- Peer-to-peer Paver connection requests, accept/decline, and private messages.
- Decline/assignment workflow and private applicant roster.
- Live directory of discoverable Paver profiles and verified organizations.
- Community partner applications, administrator verification, and public partner website/logo links.
- Opt-in world footprints and public impact map with location precision controls.
- Private Paver profile photos with short-lived signed URLs.
- Paver University enrollment, eight lesson modules, server-scored knowledge checks, and a final Paver Graduate assessment.
- Role-gated moderation queue for pending listings and deed submissions, including rejection reasons and private audit records.

## Revenue and donations — not enabled yet

- Paid-task payment collection, webhook processing, delayed Paver transfers, refunds, and disputes are not implemented.
- Voluntary Paver-support checkout is not implemented.
- Charitable donation checkout through a fiscal sponsor is not implemented.
- Live end-to-end payment testing has not been completed.

The confirmed paid-task model is a separate $0.99 customer fee and a separate $0.99 Paver fee. The Paver receives the full posted task amount; their $0.99 fee must be charged separately and must never be deducted from the task payout. Both parties must accept the disclosed fees before payment. For example, a $25 task means the customer pays $25.99, the Paver receives $25.00, and the Paver separately pays $0.99.

Supporter contributions to individual Pavers are separate voluntary support payments and are not represented as tax-deductible gifts. Charitable donations will be handled through a selected fiscal sponsor under a written agreement, with separate funds, records, receipts, and approved charitable purposes. Pave It Forward remains the public-facing brand; the sponsor can stay visually secondary but must be identified wherever legally or contractually required.

Payment implementation and launch gates are documented in docs/PAYMENTS_ARCHITECTURE.md and tracked in GitHub issue #3. Do not accept real payments or donations until the test-mode lifecycle, sponsor agreement, and policies are complete.

## Local development

Requirements: Node.js 22+ and npm.

1. Install dependencies: `npm install`
2. Set environment variables in a local `.env.local` file:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
3. Start the development server: `npm run dev`
4. Build check: `npm run build`

Never put Supabase service-role keys or Stripe secret keys in NEXT_PUBLIC variables or browser code.

## Supabase and security

- Supabase migrations are stored in `supabase/migrations/`.
- Public-facing tables use row-level security.
- Private Paver profile photos are served with short-lived signed URLs.
- Public profile grants exclude Stripe account identifiers.
- Public map views use security-invoker behavior and suppress coordinates for region/country precision.
- Paver University progress is written only by a server-side assessment RPC; the browser cannot award completion or set the graduation timestamp.
- Moderation functions require trusted Supabase `app_metadata.role = admin`. See docs/ADMIN_MODERATION_SETUP.md before granting this role.

## Project documents

- docs/PAVER_UNIVERSITY.md — required curriculum and graduation criteria.
- docs/ADMIN_MODERATION_SETUP.md — safe administrator setup.
- docs/PAYMENTS_ARCHITECTURE.md — Stripe Connect marketplace design and payment launch gates.
- docs/END_TO_END_TEST_PLAN.md — test-account checklist for network, partners, University, marketplace, and privacy.

## Release gate

The feature branch remains in draft pull request #2. Before production promotion, confirm the correct Stripe account and test-mode access, implement and test customer task charges, separate Paver fee collection, delayed full-amount Paver transfers, supporter payments, sponsor-approved charitable donations, webhooks, refunds and disputes; assign authorized moderators; and complete end-to-end tests for signup, listing, photos, applications, assignment, University assessments, privacy, payments, donations, and disputes.
