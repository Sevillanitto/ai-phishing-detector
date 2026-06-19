// ============================================================
//  Configuration
// ============================================================
//  1) WORKER_URL — your own Cloudflare Worker endpoint.
//     The Worker must accept a POST request with a JSON body shaped like:
//       { "max_tokens": 350, "messages": [{ "role": "user", "content": "..." }] }
//     and proxy it to the Claude API, returning the Claude API response
//     (i.e. an object with a `content[0].text` field). See worker.js.
//
//  2) PRO_URL — optional link shown in the footer pointing to the
//     paid "Pro" version. Leave it as-is to hide nothing; set it to
//     your sales page (e.g. Gumroad) if you publish a Pro build.
//
//  This file is loaded in the browser before app.js, exposing both
//  constants as globals the app reads at runtime.
// ============================================================

const WORKER_URL = "https://your-worker-name.your-subdomain.workers.dev";

const PRO_URL = "https://carlosdevlop.gumroad.com/l/ai-phishing-detector-webapp";
