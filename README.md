<p align="center">
  <img src="public/branding/banner.svg" alt="ShipSafe Banner" width="100%" />
</p>

# ShipSafe — Passive Security Hygiene Auditor

> **Passive security sanity check for modern & AI-built web apps.**  
> Inspects public HTTP responses for leaked client secrets, exposed build artifacts, and missing security headers, outputting letter grades (A–F) and finding-specific AI remediation prompts.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![OWASP](https://img.shields.io/badge/OWASP-Top%2010%20%26%20ASVS%20v4.0-orange?style=flat-square)](https://owasp.org/)
[![Tests](https://img.shields.io/badge/Tests-130%20Passing-brightgreen?style=flat-square)]()

---

## What is ShipSafe?

ShipSafe is a read-only, in-memory security auditor built for apps shipped quickly with modern frameworks and AI coding tools (Cursor, v0, Bolt, Lovable). It streams passive audit progress over SSE and outputs **copy-paste AI fix prompts** alongside a weighted score and letter grade.

### Core Capabilities
* **BaaS Disambiguation:** In-memory JWT decoder distinguishing critical Supabase `service_role` leaks (-40 pts) from intended public `anon` keys (0 pts, with RLS reminder).
* **Secret Detection:** Shannon Entropy ($H \ge 3.6$) pre-filtering + non-overlapping regex rules for OpenAI Project keys (`sk-proj-`), Stripe secrets (`sk_live_`), Anthropic keys, GitHub PATs, Slack webhooks, and AWS keys.
* **Headers, CORS & Cookies:** Audits CSP (`script-src` nonces/hashes, `'unsafe-inline'`, `'unsafe-eval'`, `*`, `data:`), HSTS (`max-age` & `includeSubDomains`), anti-clickjacking, `nosniff`, `Referrer-Policy`, CORS (`*`/`null`), and `Set-Cookie` flags (`HttpOnly`, `Secure`, `SameSite`).
* **SPA-Safe Artifacts:** Eliminates SPA 200 catch-all false positives on `/.env`, `/.env.local`, `/.git/config`, `/swagger.json`, `/openapi.json`, and `.js.map` via structural signature verification.
* **DNS-Pinned SSRF Guard:** RFC 6890/1918 IPv4/IPv6 CIDR blocklist with pre-flight DNS checks, socket-level IP pinning on every redirect hop, and a 2 MB streaming response cap.

---

## Quickstart

```bash
# 1. Clone & Install
git clone https://github.com/Hemanth7513/ShipSafe.git
cd shipsafe
npm install

# 2. Run All 130 Tests
npm test

# 3. Start Local Dev Server
npm run dev
# Open http://localhost:3000
```

---

## License

MIT © [Hemanth7513](https://github.com/Hemanth7513)
