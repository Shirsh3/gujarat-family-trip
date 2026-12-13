# Zerodha Kite MCP — secure authentication foundation

This is a separate Cloudflare Worker in the same Cloudflare account as the Gujarat trip app. It reuses the existing D1 database but creates only Kite-specific tables. It does not modify the Gujarat Worker or its deployment workflow.

## Redirect URL

`https://kite-mcp-auth.shirsh3.workers.dev/zerodha/callback`

## Login

Open:

`https://kite-mcp-auth.shirsh3.workers.dev/zerodha/login`

The Worker creates a cryptographically random state, stores only its SHA-256 hash with a five-minute expiry, and sends the state back through Kite's documented redirect_params feature. The callback validates and consumes the state before exchanging the one-time request token.

## Secrets and encryption

Configure these on the `kite-mcp-auth` Worker. Never commit them or paste them into chat.

- `KITE_API_KEY` — Zerodha API key (Cloudflare Worker secret).
- `KITE_API_SECRET` — Zerodha API secret (Cloudflare Worker secret).
- `KITE_TOKEN_ENCRYPTION_KEY` — base64-encoded 32-byte AES-256-GCM key, held separately in Cloudflare Secrets Store and bound to the Worker under this name.

Cloudflare encrypts Worker secrets at rest. The API secret is not stored in D1 or GitHub. The access token is encrypted with AES-256-GCM before being stored in D1. The encryption key is stored separately from D1. The Worker necessarily has access to secrets in memory while processing a request.

Generate the encryption key locally:

```bash
openssl rand -base64 32
```

Create an account-level secret in Cloudflare Secrets Store named `KITE_TOKEN_ENCRYPTION_KEY_V1`, then bind it in Wrangler as `KITE_TOKEN_ENCRYPTION_KEY`. Use the existing Cloudflare Secrets Store in this account. Do not put the key in GitHub, D1, source code, or chat. Keep a secure offline backup; loss of the key makes existing encrypted tokens unreadable.

Add the Zerodha API credentials using Wrangler:

```bash
cd kite-mcp
npx wrangler secret put KITE_API_KEY
npx wrangler secret put KITE_API_SECRET
```

These commands prompt for values without putting them in shell command history.

## Token expiry

Kite documents that access tokens expire at 6:00 AM India time on the next day, unless invalidated earlier. The Worker stores this expiry in UTC. A new daily login is required after expiry.

## Current scope and limitations

Implemented:
- Login initiation and redirect to Kite.
- Five-minute, single-use state validation on callback.
- Server-side request-token exchange using Kite's documented SHA-256 checksum.
- AES-256-GCM encryption of the access token before D1 storage.
- Session metadata and expiry storage.

Not yet implemented:
- Authenticated session-status or token-decryption endpoint.
- MCP transport and read-only portfolio/market-data tools.
- Admin authentication/rate limiting for login initiation.
- Automated key rotation workflow.

This is an authentication foundation, not yet the complete AI analyst. No order placement, modification or cancellation APIs are included.

## Deployment

Push a change under `kite-mcp/` on branch `zerodha-kite-mcp-p0`, or run the GitHub Actions workflow manually. The workflow deploys only this Worker and applies the idempotent Kite schema to the existing D1 database.

GitHub Actions secrets are used only for Cloudflare deployment credentials:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Do not share the API secret, encryption key or access token in chat, source control, browser code, screenshots or logs.
