// ============================================================
//  AI Phishing Detector (Lite) — web app logic
// ============================================================
//  Pure browser JavaScript — no extension/Chrome APIs.
//  Sends the message to your Cloudflare Worker (WORKER_URL from
//  config.js), which proxies it to the Claude API. The Lite build
//  shows only the VERDICT and CONFIDENCE lines; the detailed
//  SIGNALS and ADVICE are part of the Pro version.
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("analyzeBtn");
  const inp = document.getElementById("input");
  const res = document.getElementById("result");
  const clr = document.getElementById("clearBtn");
  if (!btn || !inp || !res) return;

  // Point the footer link at the configured Pro URL, if any.
  const proLink = document.getElementById("proLink");
  if (proLink && typeof PRO_URL === "string" && PRO_URL) proLink.href = PRO_URL;

  clr.addEventListener("click", () => {
    inp.value = "";
    res.style.display = "none";
    inp.focus();
  });

  btn.addEventListener("click", analyze);

  async function analyze() {
    const text = inp.value.trim();
    if (!text) { render("Paste a message to analyze first."); return; }

    if (typeof WORKER_URL !== "string" || WORKER_URL.includes("your-worker-name")) {
      render("WORKER_URL is not configured. Set it in config.js before using the app.");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Analyzing...";
    render("Analyzing with AI...");

    try {
      const response = await fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          max_tokens: 350,
          messages: [{ role: "user", content: buildPrompt(text) }]
        })
      });

      const data = await response.json();
      // The Worker returns the raw Claude response: { content: [{ text }] }
      const txt = data?.content?.[0]?.text
        || data?.error?.message
        || "No response from the analyzer.";

      // Lite build: show only the VERDICT and CONFIDENCE lines.
      // SIGNALS and ADVICE are intentionally omitted (Pro features).
      const lines = txt.split("\n");
      const verdict = lines.find(l => l.startsWith("VERDICT:")) || "";
      const confidence = lines.find(l => l.startsWith("CONFIDENCE:")) || "";

      const out = [verdict, confidence].filter(Boolean).join("\n")
        || "Could not read a verdict from the response.";

      render(escapeHtml(out).split("\n").join("<br>"));
    } catch (e) {
      render("Error: " + escapeHtml(e.message));
    } finally {
      btn.disabled = false;
      btn.textContent = "Analyze message";
    }
  }

  function buildPrompt(text) {
    return (
      "You are an expert cybersecurity analyst specializing in phishing\n" +
      "and social engineering detection.\n\n" +
      "Analyze the following message and determine if it is PHISHING,\n" +
      "SUSPICIOUS, or LEGITIMATE.\n\n" +
      "Pay special attention to impersonation of:\n" +
      "- Financial: PayPal, Chase, Bank of America, Wells Fargo, Citibank,\n" +
      "  Barclays, HSBC, Lloyds, NatWest, Halifax, Capital One\n" +
      "- Government: IRS, HMRC, DVLA, SSA, Medicare, DWP, ATO\n" +
      "- Delivery: UPS, FedEx, DHL, USPS, Royal Mail, Australia Post\n" +
      "- Tech & retail: Amazon, Apple, Microsoft, Google, Netflix,\n" +
      "  eBay, Spotify, Meta, Instagram\n" +
      "- Telecoms: AT&T, Verizon, Comcast, BT, EE, Vodafone\n\n" +
      "Key signals to detect:\n" +
      "- Artificial urgency (act now, within 24 hours, immediate action)\n" +
      "- Suspicious or misspelled domains (amaz0n.com, paypa1.com,\n" +
      "  hmrc-refund.co, irs-payment.net)\n" +
      "- Requests for personal data, passwords or payment details\n" +
      "- Unexpected delivery fees or customs charges\n" +
      "- Prize or lottery notifications\n" +
      "- Account suspension or unauthorized access alerts\n" +
      "- Requests to call a number or click a shortened link\n" +
      "- Grammar or spelling inconsistent with the claimed sender\n\n" +
      "Respond ONLY in this exact format, nothing else:\n" +
      "VERDICT: [PHISHING / SUSPICIOUS / LEGITIMATE]\n" +
      "CONFIDENCE: [High / Medium / Low]\n" +
      "SIGNALS: [comma-separated list of detected signals, max 4]\n" +
      "ADVICE: [one clear action sentence for the user]\n\n" +
      "Message to analyze:\n" + text
    );
  }

  function render(html) {
    res.style.display = "block";
    res.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
});
