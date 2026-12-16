# Hardened Contact Form Setup (`fotispastrakis@gmail.com`)

The `/about#contact` form is protected by stateless signed double-submit CSRF cookies, Cloudflare Turnstile server-side `siteverify`, honeypot + minimum form dwell (`>= 3s`) gating, strict `zod` validation with CRLF/HTML neutralization, and sliding-window IP rate limiting (`3 / 15 min` and `10 / 24h`) backed by Netlify Blobs.

## 1. Required Netlify Environment Variables

Configure these in **Netlify Site Settings -> Environment variables**:

| Variable | Scope | Example / Value | Notes |
| --- | --- | --- | --- |
| `CONTACT_RECIPIENT_EMAIL` | Functions | `fotispastrakis@gmail.com` | Fixed server-side recipient; clients cannot override this address. |
| `CSRF_SECRET` | Functions (Secret) | `<64+ char random hex>` | Generate with `openssl rand -hex 32`. Used for `HMAC-SHA256` token signing. |
| `ALLOWED_ORIGIN` | Functions | `https://wlon.netlify.app` | Rejects `POST` requests from any other `Origin` with HTTP `403`. |
| `PUBLIC_TURNSTILE_SITE_KEY` | Builds | `0x4AAAAAAA...` | Public Cloudflare Turnstile Site Key (Managed, `light` theme). |
| `TURNSTILE_SECRET_KEY` | Functions (Secret) | `0x4AAAAAAA...` | Private Turnstile Secret Key used by `siteverify`. |
| `MAIL_PROVIDER` | Functions | `brevo` or `resend` | Optional (auto-detected from `MAIL_API_KEY` prefix). |
| `MAIL_API_KEY` | Functions (Secret) | `xkeysib-...` or `re_...` | Free-tier transactional API key (Brevo 300/day or Resend 3,000/month). |
| `MAIL_SENDER_EMAIL` | Functions | `noreply@wlon.netlify.app` (or verified sender) | Verified sender address in your Brevo or Resend account. |

## 2. Cloudflare Turnstile Setup (100% Free Tier)

1. Sign in to Cloudflare Dashboard -> **Turnstile** -> **Add Widget**.
2. Name: `Olon 502 Contact`.
3. Hostnames: add `wlon.netlify.app`.
4. Widget Mode: **Managed** (`theme="light"` is already configured on the component).
5. Copy the **Site Key** into `PUBLIC_TURNSTILE_SITE_KEY` and **Secret Key** into `TURNSTILE_SECRET_KEY`.

## 3. Transactional Email Provider (100% Free Tier)

### Option A: Brevo (Recommended — 300 emails/day free, single-sender friendly)
1. Create a free Brevo account and verify your sender email address (`MAIL_SENDER_EMAIL`).
2. Create an SMTP/Transactional API v3 key (`SMTP & API -> API Keys`).
3. Set `MAIL_PROVIDER=brevo` and `MAIL_API_KEY=xkeysib-...`.

### Option B: Resend (3,000 emails/month free)
1. Create a free Resend account and verify your sending domain.
2. Create a sending API key and set `MAIL_PROVIDER=resend` and `MAIL_API_KEY=re_...`.

## 4. Security Verification Test Suite

Run the deterministic serverless security test suite locally anytime:

```bash
node ./scripts/verify-contact-security.mjs
```

Verified controls:
- Missing / forged / mismatched CSRF cookie or `X-CSRF-Token` -> `HTTP 403`
- Missing / invalid Turnstile token -> `HTTP 400`
- Populated `website_url` honeypot or `< 3000ms` form dwell -> `HTTP 400`
- `<script>` HTML & `\r\nBcc:` CRLF header injection -> sanitized / rejected safely
- 4th rapid submission from same IP within 15 minutes -> `HTTP 429` + `Retry-After`
- Valid verified submission -> `HTTP 200` routed strictly to `fotispastrakis@gmail.com`
