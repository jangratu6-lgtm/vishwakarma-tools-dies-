-- Restrict the enquiries table to the server-side submission API.
-- The API uses the Supabase secret key (service_role); keep that role's access.
-- No customer rows are modified or deleted by this migration.

alter table public.enquiries enable row level security;

revoke all privileges on table public.enquiries from anon, authenticated;

-- Deliberately do not add an anon/authenticated policy. Public enquiries
-- must be submitted through /api/enquiry, which validates Turnstile and
-- writes using the server-only Supabase secret key.
