# Pave It Forward University

## Required Paver foundation

Every Paver is expected to review the shared standards, accept the Paver commitment, complete eight core lessons, pass each four-question knowledge check at 75% or higher, and pass the ten-question final assessment at 80% or higher.

### Core courses

1. **The Pave It Forward Mission** — purpose, values, and the many ways to contribute.
2. **Understanding the Marketplace** — listings, visible offers, applications, selection, and assignments.
3. **Agreements, Money and Fairness** — posted task amount, separate $0.99 fees, and voluntary appreciation.
4. **Safety Comes First** — hazards, boundaries, privacy, and when to decline work.
5. **Respect and Communication** — reliability, inclusion, honesty, and resolving disagreements.
6. **Completing a Deed** — follow-through, evidence, customer confirmation, and accountability.
7. **Your Footprint and Reputation** — consent, public sharing, location precision, and genuine reviews.
8. **The Responsibility of Being a Paver** — peer support, reporting concerns, and responsible leadership.

Each core lesson includes a four-question knowledge check. The server scores the answers; the browser cannot directly create or edit course completion records. Failed attempts are recorded privately and the learner may retry.

## Final assessment and Paver Graduate milestone

After all eight core courses are passed, the learner can take the ten-question cumulative final assessment. An 80% score is required. When all eight core courses and the final assessment are passed, the database records the Paver Graduate milestone. The graduation timestamp is server-managed and cannot be set by a browser client.

## Recognition hierarchy

- **Paver Initiate** — enrolled and learning the shared foundation.
- **Paver Scholar** — core courses and knowledge checks completed.
- **Paver Practitioner** — practical scenarios and applicable skill checks completed.
- **Paver Graduate** — eight core courses and final assessment passed.
- **Master Paver** — advanced study, demonstrated service, and community trust.
- **Paver Mentor** — approved to guide and support other Pavers.

Master Paver and Mentor recognition are not automatically awarded by task volume, donation, or course completion. They require a separate advanced program and review.

## Database safeguards

- Enrollment and commitment are stored per authenticated user.
- Assessment answers are scored in a server-side Supabase function.
- Assessment attempts and course progress are private to the learner.
- Clients can read their own progress but cannot insert, update, or delete earned course completion records.
- Only the trusted assessment function can add passed course progress.
- The function requires an enrolled user and verifies the required core-course completion before allowing the final assessment.
- The final assessment function writes the graduation timestamp only after all required conditions are met.
