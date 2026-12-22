# Security model and launch checklist

- Supabase Auth validates passwords, sessions, email verification and OAuth identity.
- Supabase service-role credentials are used only in Vercel serverless functions.
- API keys are random, shown once and stored as SHA-256 hashes.
- The first profile is only created as admin when the signup email matches the configured `initial_admin_email`; all other signups are blocked until the initial owner profile exists.
- Admin APIs check the authenticated profile role on every request.
- Model enablement, user status, quotas and provider selection are checked server-side.
- PostgreSQL applies row-level security; client write policies are intentionally absent.
- Quota and requests-per-minute counters are updated in a database transaction protected by an advisory lock.
- Provider and MCP hosts must be exact hostnames in allowlists and use HTTPS.
- Provider credentials are environment variables, never stored as plaintext in provider records.
- Vercel sets baseline transport, framing, MIME-sniffing and referrer headers.

Before production:
1. Set `initial_admin_email` to the exact owner email before enabling signups.
2. Enable email confirmation and configure OAuth callback URLs in Supabase.
3. Add secrets only to Vercel environment variables; never commit them.
4. Restrict provider hostnames and rotate provider credentials.
5. Add CAPTCHA/abuse prevention and alerting for public signup and inference endpoints.
6. Add audit logs and admin change history.
7. Perform dependency scanning, penetration testing and provider failure testing.
8. Do not enable arbitrary MCP execution until an isolated runtime, tool scopes, egress policy and audit trail exist.

No software can promise absolute security. This checklist is a baseline, not a substitute for a security review.
