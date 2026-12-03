# Lumo key proxy

Lets the live site call Claude without anyone entering a key. The key is stored as a secret in
Cloudflare. It is never in this repo or sent to the browser.

## Set it up once (about 10 minutes, free plan)

1. Sign in at dash.cloudflare.com (create a free account if needed).
2. **Workers & Pages › Create › Create Worker**. Name it `lumo-proxy`, then **Deploy**.
3. **Edit code**. Replace everything with the contents of `proxy/worker.js`, then **Deploy**.
4. Go back to the Worker. **Settings › Variables and Secrets › Add**.
   - Type: **Secret**
   - Name: `ANTHROPIC_KEY`
   - Value: your Anthropic key

   Then **Deploy**.
5. Copy the Worker's URL (like `https://lumo-proxy.<you>.workers.dev`) into `PROXY` at the top of
   `js/api.js`. Commit and push.

## What it allows

- Requests only from the Lumo site (`swarsahgal.github.io`) and from `localhost:8000`.
- Only Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5.
- At most 16,000 output tokens per call.

The origin check stops other websites from using the proxy, but a script outside a browser can
fake its origin. Your limits are a monthly spend cap on the key in the Anthropic Console, and the
key's expiry date. To shut the proxy off, delete the Worker or its secret.

Anyone who enters their own key in Lumo's Settings still calls Anthropic directly. The proxy is
used only when the key field is empty.
