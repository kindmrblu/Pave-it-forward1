# Pave It Forward administrator moderation setup

The moderation screen is available at `/admin`. Access is checked twice: the page checks the signed-in user's trusted Supabase app metadata, and both database RPCs independently enforce the same claim.

## Assign an administrator

Only an authorized Supabase project administrator should do this.

1. In Supabase Dashboard, open **Authentication → Users**.
2. Find the intended moderator and copy their user UUID. Verify the identity before granting access.
3. Open **SQL Editor** and run the following statement, replacing the placeholder with that exact UUID:

```sql
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'REPLACE-WITH-VERIFIED-USER-UUID';
```

4. Confirm exactly one user row was updated.
5. Have that moderator sign out and sign in again so their JWT contains the updated app metadata.
6. Visit `/admin` and confirm the moderation queue loads.

Do not put this role in `user_metadata`: users can edit their own user metadata. The database functions specifically check `auth.jwt() -> 'app_metadata' ->> 'role'`.

## Revoke administrator access

Run this only after verifying the target UUID:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
where id = 'REPLACE-WITH-VERIFIED-USER-UUID';
```

Ask the moderator to sign out and back in so their JWT refreshes. Do not grant this role to ordinary Pavers.

## What moderators can do

- View pending listing, deed, and community partner submissions.
- Approve a pending listing or deed, making it public according to the existing public-feed policies.
- Verify or reject a community partner application. Verified organizations appear in the public partner directory only when the owner selected public visibility.
- Reject a pending submission with a required reason.
- Record moderator, decision, optional note, and timestamp in a private moderation audit table. The audit table is not readable by browser clients.

The moderation RPCs are callable by authenticated users at the API layer but explicitly reject requests unless the verified JWT app metadata has `role=admin`. Anonymous execution is revoked. Keep these checks in the database even though the UI also hides the queue from non-admins.


## Invitation-only first release

The first release is invitation-only. The migration `20270101150000_invitation_only_access.sql` creates a private invitation registry, administrator-only invitation management RPCs, and the `hook_restrict_signup_to_invited_emails(event jsonb)` Auth Hook function.

After applying the migration:

1. Assign the verified founder account the trusted `app_metadata.role = admin` using the administrator procedure above.
2. In Supabase Dashboard, open **Authentication → Hooks**.
3. Enable **Before User Created** and select the Postgres function `public.hook_restrict_signup_to_invited_emails`.
4. Save the hook, then test a new uninvited email (must be rejected) and an invited email (must be allowed).
5. Sign in as the administrator and open `/admin/invitations` to add, review, or revoke invited email addresses. Invitations do not expire and are single-use. Once accepted, the person receives permanent membership; it does not expire or require a subscription.

Existing accounts can continue signing in. New account creation is blocked only after the Before User Created hook is enabled. Do not announce the first release as invitation-only until that hook has been enabled and both negative and positive signup tests pass.


## First founder account bootstrap

The project currently has no Supabase Auth users. Before enabling the Before User Created hook, create a single founder invitation for the founder's confirmed sign-in email. The invitation may have `created_by = NULL` only for this initial bootstrap; all invitations created through `/admin/invitations` require the trusted admin role and record the creator. After the founder signs up and confirms their email, assign `raw_app_meta_data.role = admin` to that verified user UUID using the SQL procedure above, then sign out and back in. Do not create a public signup exception or enable the hook before the founder invitation exists.
