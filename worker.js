// ============================================================
//  AI Phishing Detector — Cloudflare Worker
// ============================================================
//  Deploy this file to Cloudflare Workers. It receives a POST
//  request from the extension, forwards it to the Anthropic
//  (Claude) API using your secret API key, and returns the
//  model's response. The API key never lives in the extension —
//  only here, as an encrypted environment variable.
//
//  ───────────────────────────────────────────────────────────
//  WHERE TO PUT YOUR API KEY
//  ───────────────────────────────────────────────────────────
//  Do NOT hard-code your key in this file. Instead, store it as
//  a Worker "Secret" named ANTHROPIC_API_KEY:
//
//   • Dashboard: Cloudflare Dashboard → Workers & Pages →
//     (your Worker) → Settings → Variables and Secrets →
//     "Add" → Type: Secret → Name: ANTHROPIC_API_KEY →
//     Value: your Anthropic API key (starts with "sk-ant-...")
//     → Save and deploy.
//
//   • CLI (Wrangler):  wrangler secret put ANTHROPIC_API_KEY
//
//  The key is then available at runtime as `env.ANTHROPIC_API_KEY`.
// ============================================================

// Model used for the analysis. claude-haiku-4-5 is the fastest and
// most cost-effective model — a great fit for this short
// classification task.
const MODEL = "claude-haiku-4-5-20251001";
// Alternative: swap in Anthropic's most capable Opus-tier model if
// you want higher accuracy on tricky/ambiguous messages (higher
// cost and latency):
// const MODEL = "claude-opus-4-8";

// CORS headers so the extension (and any browser client) can
// call this Worker from a different origin.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

export default {
  async fetch(request, env) {
    // Handle the CORS preflight request.
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "POST") {
      return json({ error: { message: "Method not allowed" } }, 405);
    }

    if (!env.ANTHROPIC_API_KEY) {
      return json({ error: { message: "ANTHROPIC_API_KEY is not configured on the Worker." } }, 500);
    }

    // Parse the request body sent by the extension:
    //   { max_tokens: 350, messages: [{ role: "user", content: "..." }] }
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: { message: "Invalid JSON body." } }, 400);
    }

    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages) {
      return json({ error: { message: "Request must include a 'messages' array." } }, 400);
    }
    const maxTokens = Number.isInteger(body.max_tokens) ? body.max_tokens : 350;

    // Forward the request to the Anthropic Messages API.
    let apiResponse;
    try {
      apiResponse = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: maxTokens,
          messages: messages
        })
      });
    } catch (err) {
      return json({ error: { message: "Failed to reach the Anthropic API: " + err.message } }, 502);
    }

    // Pass the Anthropic response (e.g. { content: [{ text: "..." }] })
    // straight back to the extension, preserving the status code.
    const data = await apiResponse.json();
    return json(data, apiResponse.status);
  }
};

// Helper: JSON response with CORS headers attached.
function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS }
  });
}
