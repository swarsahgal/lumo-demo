// Lumo's key proxy: a Cloudflare Worker that holds the Anthropic API key, so the site runs live
// for everyone without the key ever reaching the browser or this repo.
// Setup steps are in proxy/README.md. The key lives only in the Worker's ANTHROPIC_KEY secret.

const ALLOWED_ORIGINS = ['https://swarsahgal.github.io', 'http://localhost:8000', 'http://127.0.0.1:8000'];
const ALLOWED_MODELS = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
const MAX_TOKENS = 16000; // the largest any Lumo step asks for
const MAX_BODY = 2_000_000; // bytes; a lesson build sends lecture text, well under this

function cors(origin) {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

function fail(status, message, origin) {
  return new Response(JSON.stringify({ type: 'error', error: { type: 'proxy_error', message } }),
    { status, headers: { 'content-type': 'application/json', ...(origin ? cors(origin) : {}) } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    if (!ALLOWED_ORIGINS.includes(origin)) return fail(403, 'This proxy only serves the Lumo site.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return fail(405, 'POST only.', origin);
    if (!env.ANTHROPIC_KEY) return fail(500, 'The proxy has no ANTHROPIC_KEY secret yet.', origin);

    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail(413, 'Request too large.', origin);
    let body;
    try { body = JSON.parse(raw); } catch { return fail(400, 'Body must be JSON.', origin); }
    if (!ALLOWED_MODELS.includes(body.model)) return fail(400, `Model ${body.model} is not allowed here.`, origin);
    body.max_tokens = Math.min(Number(body.max_tokens) || 1024, MAX_TOKENS);
    delete body.stream;

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') || 'application/json', ...cors(origin) },
    });
  },
};
