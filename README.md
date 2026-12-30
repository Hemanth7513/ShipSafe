<p align="center">
  <img src="public/branding/banner.svg" alt="ShipSafe Banner" width="100%" />
</p>

# ShipSafe — Passive Security Hygiene Auditor

> **Passive security sanity check for modern & AI-built web apps.**  
> Inspects public HTTP responses for leaked client secrets, exposed build artifacts, and missing security headers, outputting letter grades (A–F) and copy-paste AI remediation prompts.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![OWASP](https://img.shields.io/badge/OWASP-Top%2010%20Mapped-orange?style=flat-square)](https://owasp.org/)
[![Tests](https://img.shields.io/badge/Tests-98%20Passing-brightgreen?style=flat-square)]()

---

## What is ShipSafe?

ShipSafe is a read-only, in-memory security auditor built for apps shipped quickly with modern frameworks and AI coding tools (Cursor, v0, Bolt, Lovable). It checks public HTTP responses and outputs **copy-paste AI prompts** alongside a weighted score and letter grade.

### Core Capabilities
* **BaaS Disambiguation:** In-memory JWT decoder distinguishing critical Supabase `service_role` leaks (-40 pts) from intended public `anon` keys (0 pts, with RLS reminder).
* **Secret Detection:** Shannon Entropy ($H \ge 3.6$) pre-filtering + regex rules for OpenAI Project keys (`sk-proj-`), Stripe secrets (`sk_live_`), Anthropic keys, GitHub PATs, and AWS keys.
* **Headers & Cookies:** Audits CSP, HSTS, anti-clickjacking, `nosniff`, CORS, and cookie flags (`HttpOnly`, `Secure`, `SameSite`).
* **SPA-Safe Artifacts:** Eliminates SPA 200 catch-all false positives on `/.env`, `/.git/config`, `/swagger.json`, and `.js.map` via structural signature verification.
* **SSRF Guard:** RFC 6890/1918 CIDR blocklist with DNS resolution and IP verification on every redirect hop.

---

## Quickstart

```bash
# 1. Clone & Install
git clone https://github.com/Hemanth7513/ShipSafe.git
cd shipsafe
npm install

# 2. Run All 98 Tests
npm test

# 3. Start Local Dev Server
npm run dev
# Open http://localhost:3000
```

---

## License

MIT © [Hemanth7513](https://github.com/Hemanth7513)
