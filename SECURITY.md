# Security Policy

## Reporting a vulnerability

Please report suspected security issues privately to the site owner:

- Email: vishwakarmatoolsdiesworks@gmail.com
- Subject: Security issue report

Please include the affected page or endpoint, steps to reproduce, and the
potential impact. Do not include customer personal data or publish details
before the issue has been reviewed.

We aim to acknowledge reports within five business days and will provide
updates as we investigate. Please do not attempt to access, modify, or delete
other people's data while testing.

## Deployment notes

- Keep `SUPABASE_SECRET_KEY` and `TURNSTILE_SECRET_KEY` in server-only
  Vercel environment variables. Never put either key in HTML or browser code.
- Set `TURNSTILE_ALLOWED_HOSTNAMES` to the comma-separated production
  hostnames configured in Cloudflare Turnstile (for example, the apex and
  www hostnames actually used by the site).
- Keep Preview and Development credentials separate from Production.
- The database migration in `supabase/migrations` removes direct
  `anon` and `authenticated` table grants. Apply it only after reviewing
  the production deployment and confirming the server-side API uses the
  secret key.
- Turnstile hostname restrictions, Vercel rate limiting/WAF, environment
  variable rotation, and database advisor checks must be completed in their
  respective dashboards; a Git branch alone does not enforce them.
