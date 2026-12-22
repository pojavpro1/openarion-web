# OpenArion

OpenArion is a responsive AI platform interface with a Vercel serverless API layer. The existing landing page visual system is retained; `platform.html` hosts the developer platform, playground, models, docs, pricing, solutions, blog, account workspace and admin console.

## Included
- Responsive landing page links and a shared dark/light platform shell.
- Models catalogue, OpenAI-compatible chat completions, API-key creation/revocation.
- Supabase email/password authentication and Google, GitHub, Discord OAuth.
- Race-safe first-account administrator bootstrap.
- Server-side API key hashing, server-only service-role database access, role checks, quota and per-minute request enforcement.
- Admin APIs for users, free/premium plan assignment, model access tiers, provider enablement and platform limits.
- Cloudflare Workers AI image generation for explicitly allowlisted Flux models and a Cloudflare TTS adapter.
- MCP connector/product UI foundations; PDF and video are marked planned.
- Vercel security headers and environment template.

## Deploy prerequisites

This repository is a frontend plus serverless API. It does **not** become a functioning inference service until the external auth/database and provider credentials below are configured.

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
   - Before enabling registration, set `platform_settings.initial_admin_email` to the exact owner email:
     ```sql
     update public.platform_settings set value='"owner@yourdomain.com"'::jsonb where key='initial_admin_email';
     ```
   - The first signup is accepted only when its email matches this value and becomes the first admin. This prevents an attacker from racing to claim the empty instance.
3. In Supabase Authentication:
   - Enable email/password sign-up.
   - Require email confirmation and set a minimum password length of at least 10 characters.
   - Add Google, GitHub and Discord OAuth providers and their callback URLs.
   - Set the Site URL and redirect allowlist to your production and preview app origins.
4. Add these Vercel environment variables for Production and Preview:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)
   - `ALLOWED_ORIGINS` (comma-separated exact trusted origins)
   - `PROVIDER_HOST_ALLOWLIST` (comma-separated exact public provider hostnames)\n   - `MCP_HOST_ALLOWLIST` (comma-separated exact public MCP endpoint hostnames)
   - `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` for Workers AI media.
   - Any provider key referenced by a provider row, e.g. `OPENAI_API_KEY`.
5. Configure OAuth credentials in Supabase, not in this repository. Use least-privilege credentials.
6. Insert provider/model rows after setting the required provider hostname allowlist and credentials. Models are disabled by default. Example SQL (replace values with your own approved provider):
   ```sql
   insert into public.providers(id,name,base_url,api_key_env,enabled)
   values ('my-provider','My provider','https://api.provider.example/v1','OPENAI_API_KEY',true);
   insert into public.models(id,name,provider,upstream_model,modality,enabled)
   values ('my-chat-model','My chat model','my-provider','provider-model-id','text',true);
   ```
   Cloudflare image models use provider id `cloudflare-workers-ai`, modality `image`, and upstream IDs `@cf/black-forest-labs/flux-1-schnell` or `@cf/black-forest-labs/flux-2-dev`. Cloudflare speech uses modality `audio` and `@cf/myshell-ai/melotts`. Add the `cloudflare-workers-ai` provider row with `https://api.cloudflare.com/client/v4` as base URL and `CLOUDFLARE_API_TOKEN` as its env key. The image/audio adapters call Cloudflare directly.
7. Set Supabase allowed redirect URLs for `https://YOUR_DOMAIN/platform.html?page=dashboard` and the equivalent preview URLs.
8. Deploy through the existing Vercel Git integration.

## Local development

```bash
npm install
cp .env.example .env.local
npm run test
npx vercel dev
```

The static landing page can also be served with any static HTTP server, but authentication and API routes require Vercel Functions and configured Supabase credentials.

## Plan and billing scope\n\nFree accounts default to 100 inference requests per month and 10 requests per minute; administrators can change the global and per-user limits. Models can be marked free or premium. Premium access is currently assigned manually by an administrator. Payment checkout, automatic credit top-ups and a live billing ledger are not implemented in this release.\n\n## Important security notes
- Never commit `.env.local`, provider credentials, Supabase service-role keys, OAuth secrets or Cloudflare tokens.
- Configure `PROVIDER_HOST_ALLOWLIST` with exact hostnames; provider creation is rejected unless its hostname is allowlisted.
- The initial account is promoted to administrator only when no profile exists and its signup email matches `platform_settings.initial_admin_email`. Configure this before enabling signups; otherwise first-account registration is intentionally blocked.
- The API enforces request quotas and rate limits in Postgres under a transaction lock. Adjust `monthly_limit` per user and platform settings in the admin panel.
- MCP servers can execute external actions. The current build includes connector foundations, not an unrestricted remote execution broker. Add isolated execution, URL/egress restrictions, per-connector scopes and audit logging before enabling arbitrary MCP servers.
- PDF and video generation are planned and are not exposed as working endpoints.
- Security is defense-in-depth, not a guarantee of absolute security. Complete OAuth, provider, database, abuse, logging, and penetration testing before production launch.

## Routes
- `/` — existing marketing landing page
- `/platform.html?page=playground`
- `/platform.html?page=models`
- `/platform.html?page=docs`
- `/platform.html?page=tools`
- `/platform.html?page=pricing`
- `/platform.html?page=solutions`
- `/platform.html?page=blog`
- `/platform.html?page=login` / `signup`
- `/platform.html?page=dashboard`
- `/platform.html?page=admin`

## API
- `GET /v1/models` (authenticated)\n- `GET /api/models` (public enabled catalogue)
- `POST /v1/chat/completions` and `POST /api/chat/completions`
- `POST /api/keys`, `DELETE /api/keys/:id`
- `POST /api/media/images`
- `POST /api/media/tts`
- `GET/PATCH /api/admin/:resource`

## License
See `LICENSE`.
