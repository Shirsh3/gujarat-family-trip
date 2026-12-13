# Zerodha Kite MCP — Authentication callback

This is an isolated Cloudflare Worker for the Zerodha Kite Connect login callback. It does not modify the existing Gujarat trip Worker.

## Callback URL

After deployment, register:

`https://kite-mcp.<your-workers-subdomain>.workers.dev/zerodha/callback`

The exact hostname is assigned by your Cloudflare account and must be confirmed after the first deployment.

## What the callback does

1. Receives Zerodha's `request_token` after the user signs in at Kite.
2. Exchanges it server-to-server using the Kite Connect checksum flow.
3. Stores the resulting daily access token in the `KITE_TOKENS` KV namespace.
4. Never returns the API secret or access token to the browser.

The login initiation endpoint, CSRF state validation, MCP endpoints and portfolio tools are intentionally not implemented in this callback starter.

## Cloudflare setup

From this directory:

```bash
npx wrangler kv namespace create KITE_TOKENS
```

Copy the returned namespace ID into `wrangler.jsonc`, replacing `REPLACE_WITH_KV_NAMESPACE_ID`.

Add the credentials as Worker secrets (never commit them):

```bash
npx wrangler secret put KITE_API_KEY
npx wrangler secret put KITE_API_SECRET
```

Deploy:

```bash
npx wrangler deploy
```

Check:

```text
GET https://kite-mcp.<your-workers-subdomain>.workers.dev/health
```

## Zerodha Developer Portal

Set the Redirect URL to the deployed callback URL above. Keep Postback URL blank for the read-only analyst.

Do not share the API secret or access token in chat, source control, browser code, screenshots or logs.
