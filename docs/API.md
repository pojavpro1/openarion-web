# OpenArion API

The Vercel project exposes an OpenAI-compatible API under `/v1`.

## Authentication

Create a secret API key in the signed-in dashboard. Send it in the `Authorization` header:

```http
Authorization: Bearer oa_live_...
```

Keys are displayed once and stored as SHA-256 hashes. Do not put them in browser bundles, source control or client-side applications.

## List models

```http
GET /v1/models
```

Returns enabled models available to the authenticated account.

## Chat completions

```http
POST /v1/chat/completions
Content-Type: application/json
Authorization: Bearer oa_live_...
```

```json
{
  "model": "my-chat-model",
  "messages": [
    { "role": "user", "content": "Explain serverless inference." }
  ],
  "max_tokens": 1024
}
```

The gateway validates account status, model access tier, provider configuration, monthly quota and per-minute rate limit before forwarding the request. Free accounts can call free-tier models; premium models require a premium plan or administrator role. Only non-streaming chat completions are currently supported.

## Browser playground

The first-party playground uses the same authenticated server endpoint with a Supabase access token. API keys are not required for playground requests.

## Images and speech

- `POST /api/media/images` accepts `{ "model": "image-model-id", "prompt": "..." }`.
- `POST /api/media/tts` accepts `{ "model": "tts-model-id", "text": "..." }`.

The Cloudflare adapters require `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Only the explicitly allowlisted model IDs in the server implementation are accepted.

## Error codes

| HTTP | Meaning |
| --- | --- |
| 400 | Invalid request or unsupported modality |
| 401 | Missing, invalid or expired credentials |
| 403 | Administrator privileges required |
| 404 | Model or resource not found |
| 429 | Quota or rate limit reached |
| 502 | Upstream provider failure |
| 503 | Service/provider not configured |

Streaming, embeddings, reranking, PDF ingestion and video generation are not implemented in this release.
