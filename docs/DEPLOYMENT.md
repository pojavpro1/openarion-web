# Vercel deployment checklist

1. Confirm the Vercel project root is the repository root and the framework is set to Other/static + Functions (no framework build command required).
2. Install dependencies using the npm lockfile. Commit `package-lock.json` generated with a current Node.js runtime.
3. Create a Supabase project and execute `supabase/schema.sql`.
4. Set `initial_admin_email` before the first signup.
5. Configure Supabase Site URL, allowed redirect URLs, email confirmations and Google/GitHub/Discord OAuth credentials.
6. Add the Supabase URL, anon key and service role key to Vercel Production and Preview environments.
7. Add provider secrets and hostname allowlists to Vercel. Use exact public hostnames only.
8. Add Cloudflare account ID and API token if enabling image generation and TTS.
9. Deploy a Preview first, verify auth, model catalogue, quotas, API key revocation and admin controls, then promote to Production.
10. Configure uptime/error monitoring and database backups.

Do not add secrets to GitHub. Vercel Git integration will deploy pushes to the configured production branch after GitHub access is restored.
