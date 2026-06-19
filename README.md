# AI Phishing Detector (Lite)

A small static web app that classifies a pasted SMS or email as **PHISHING**,
**SUSPICIOUS**, or **LEGITIMATE** using an LLM, and returns a confidence level.

It's a single HTML page plus a little vanilla JavaScript. There's no build step,
no framework, and no tracking. The browser talks to a Cloudflare Worker you
deploy yourself; the Worker holds your Anthropic API key and proxies the request
to the Claude API, so the key never ships in the front-end.

## How it works

```
index.html / app.js  ──▶  Cloudflare Worker  ──▶  Claude API
   (browser page)          (your endpoint)         (LLM)
```

1. Paste a message and click **Analyze message**.
2. `app.js` POSTs the text to `WORKER_URL` (from `config.js`).
3. The Worker forwards it to the Claude API and returns the model output.
4. The app shows the `VERDICT` and `CONFIDENCE` lines.

The model is prompted for four fields (verdict, confidence, signals, advice);
this Lite build displays only the first two. See [Want more?](#want-more) below.

## Files

| File         | Purpose                                                     |
| ------------ | ----------------------------------------------------------- |
| `index.html` | Page markup (textarea, buttons, result)                     |
| `app.js`     | Front-end logic: calls the Worker, shows verdict/confidence |
| `styles.css` | Dark, responsive styling                                    |
| `config.js`  | `WORKER_URL` and the optional `PRO_URL` footer link         |
| `worker.js`  | Cloudflare Worker that proxies requests to the Claude API   |
| `LICENSE`    | MIT                                                         |

## Setup

You need a (free) [Cloudflare](https://dash.cloudflare.com/sign-up) account and
an [Anthropic API key](https://console.anthropic.com/).

### 1. Deploy the Worker

**Dashboard:** Workers & Pages → Create → Create Worker → Deploy. Then *Edit
code*, paste the contents of `worker.js`, and Deploy again. Add your key under
*Settings → Variables and Secrets*:

- Type: **Secret**
- Name: **`ANTHROPIC_API_KEY`**
- Value: your key (`sk-ant-...`)

**Or with Wrangler:**

```bash
npm install -g wrangler
wrangler login
wrangler deploy worker.js --name my-phishing-api
wrangler secret put ANTHROPIC_API_KEY   # paste your sk-ant-... key when prompted
```

The key is read at runtime as `env.ANTHROPIC_API_KEY`; it is never stored in the
front-end. The Worker already returns permissive CORS headers.

### 2. Configure the app

Edit `config.js`:

```js
const WORKER_URL = "https://my-phishing-api.your-subdomain.workers.dev";
const PRO_URL    = "https://your-account.gumroad.com/l/your-product"; // optional
```

### 3. Deploy the page

It's plain static files — host them anywhere:

- **GitHub Pages:** push the repo, enable Pages on the branch.
- **Netlify / Vercel / Cloudflare Pages:** drag-and-drop the folder, or point the
  service at the repo. No build command, output directory is the project root.
- **Local test:** `python -m http.server 8080` and open `http://localhost:8080`.

`worker.js` and `README.md` don't need to be served publicly; you can exclude
them from the deployed site.

## Notes & limitations

- Classification quality depends on the LLM; treat the verdict as a signal, not
  proof. When in doubt, don't click links or share data.
- Each analysis is one API call to your Worker, billed to your Anthropic account.
- The message is sent only to the endpoint you configure in `config.js`.

## Want more?

This is the free Lite build. A **Pro** version adds:

- **Detected signals** — the specific red flags found in the message
  (spoofed domain, urgency, credential request, etc.).
- **Actionable advice** — a clear recommended next step for each message.
- **Color-coded verdict** — red / amber / green result banner.
- **Chrome extension** — analyze messages and pages in-browser, alongside a
  wider shopping-safety toolkit (dark-pattern detection, checkout checks,
  contract analysis, and more).

If that's useful to you: **<https://carlosdevlop.gumroad.com/l/ai-phishing-detector-webapp>**

## License

[MIT](LICENSE) — use, modify, and redistribute freely.
