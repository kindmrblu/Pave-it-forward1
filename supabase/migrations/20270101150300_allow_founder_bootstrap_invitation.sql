-- Permit a one-time founder bootstrap invitation before the first administrator account exists.
alter table public.paver_invitations alter column created_by drop not null;
comment on column public.paver_invitations.created_by is 'Administrator who created the invitation; NULL only for the initial founder bootstrap invitation.';
