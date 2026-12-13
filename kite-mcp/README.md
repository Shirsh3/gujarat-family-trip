# Zerodha Kite MCP — Authentication callback

This is a separate Cloudflare Worker in the same Cloudflare account as the Gujarat trip app. It reuses the existing D1 database, creating only the isolated `kite_sessions` table. It does not modify the Gujarat Worker or its deployment workflow.

## Callback URL

After the first successful deployment, register:

`https://kite-mcp-auth.shirsh3.workers.dev/zerodha/callback`

Confirm the assigned Workers hostname in Cloudflare before registering it in the Zerodha Developer Portal.

## Current scope

1. Receives Zerodha's `request_token` after the user signs in at Kite.
2. Exchanges it server-to-server using the Kite Connect checksum flow.
3. Encrypts the daily access token with AES-GCM before storing it in the existing D1 database.
4. Stores only the session metadata alongside the encrypted token.

This is an authentication foundation only. Login initiation, CSRF/state validation, token decryption/read endpoints, MCP endpoints, market-data tools and portfolio tools are not implemented yet. Do not treat this starter as production-ready until those controls are added and tested.

## Cloudflare secrets

Set these secrets on the `kite-mcp-auth` Worker (never commit them):

```bash
npx wrangler secret put KITE_API_KEY
npx wrangler secret put KITE_API_SECRET
npx wrangler secret put KITE_TOKEN_ENCRYPTION_KEY
```

Generate the encryption key locally as a base64-encoded 32-byte value:

```bash
openssl rand -base64 32
```

Use the generated value as the input to `wrangler secret put KITE_TOKEN_ENCRYPTION_KEY`. Keep a secure backup; losing it makes previously stored tokens unreadable.

## Deploy

The branch workflow applies the idempotent `schema.sql` to the existing `gujarat-trip-reviews` D1 database, then deploys this separate Worker. Configure these GitHub Actions secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The API token needs permission to deploy Workers and execute D1 commands for this account/database.

Push a change under `kite-mcp/` on branch `zerodha-kite-mcp-p0`, or run the workflow manually from GitHub Actions.

## Zerodha Developer Portal

Set the Redirect URL to the deployed callback URL above. Keep Postback URL blank for the read-only analyst. No order-placement, modification or cancellation API is part of this project.

Do not share the API secret, encryption key or access token in chat, source control, browser code, screenshots or logs.


Deployment trigger: changes in this directory deploy only the isolated Kite MCP Worker.
