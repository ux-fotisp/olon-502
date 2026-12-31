# Hardened Contact Form Setup — Cloudflare Workers `send_email` (`olon502.com`)

> **Current Runtime (`feat/cloudflare-olon502-migration`):** `/api/contact` sends transactional mail via Cloudflare's native structured `env.EMAIL.send({ from, to, replyTo, subject, headers, text, html })` binding (`wrangler.jsonc`: `"send_email": [{ "name": "EMAIL" }]`, no hardcoded `destination_address`). Configure Worker vars/secrets: `ALLOWED_ORIGIN=https://olon502.com`, `CONTACT_RECIPIENT_EMAIL` (private verified inbox destination, never committed to Git), `CONTACT_SENDER_EMAIL` (`noreply@olon502.com`, domain onboarded under **Compute → Email Service → Email Sending**), `MAIL_PROVIDER=cloudflare`, `CSRF_SECRET`, `TURNSTILE_SECRET_KEY`, and `PUBLIC_TURNSTILE_SITE_KEY`. `/api/newsletter` fails closed (`503 NEWSLETTER_DISABLED`) per Cloudflare Free transactional-only limits. Historical Netlify setup notes follow below.

The `/about#contact` & `/contact` forms (`ContactDispatchForm.astro`) are protected by stateless signed double-submit CSRF cookies, Cloudflare Turnstile server-side `siteverify`, honeypot + minimum form dwell (`>= 3s`) gating, strict `zod` validation with control-char/HTML neutralization, and isolate-scoped sliding-window IP rate limiting (`3 / 15 min` and `10 / 24h`).

## 1. Required Netlify Environment Variables

Configure these in **Netlify Site Settings -> Environment variables**:

| Variable | Scope | Example / Value | Notes |
| --- | --- | --- | --- |
| `CONTACT_RECIPIENT_EMAIL` | Functions | `fotispastrakis@gmail.com` | Fixed server-side recipient; clients cannot override this address. |
| `CSRF_SECRET` | Functions (Secret) | `<64+ char random hex>` | Recommended (`openssl rand -hex 32`). `resolveCsrfSecret` provides a deterministic runtime fallback if unset so Netlify never returns `500`. |
| `ALLOWED_ORIGIN` | Functions | `https://wlon.netlify.app` | Optional override; `wlon.netlify.app`, `olon-502.netlify.app`, and `*.netlify.app` deploy previews are trusted. Other origins return `403`. |
| `PUBLIC_TURNSTILE_SITE_KEY` | Builds | `0x4AAAAAAA...` | Public Cloudflare Turnstile Site Key (Managed, `light` theme). |
| `TURNSTILE_SECRET_KEY` | Functions (Secret) | `0x4AAAAAAA...` | Private Turnstile Secret Key used by `siteverify`. |
| `MAIL_PROVIDER` | Functions | `brevo` or `resend` | Optional (auto-detected from `MAIL_API_KEY` prefix). |
| `MAIL_API_KEY` | Functions (Secret) | `xkeysib-...` or `re_...` | Optional free-tier transactional API key (Brevo 300/day or Resend 3,000/month). If omitted, `_shared/mail.mts` uses FormSubmit relay. |
| `MAIL_SENDER_EMAIL` | Functions | Verified custom sender | Custom sender email; Resend automatically falls back to `onboarding@resend.dev` when unset or ending in `.netlify.app`. |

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
1. Create a free Resend account and optionally verify your sending domain (unverified `.netlify.app` senders fall back to `onboarding@resend.dev`).
2. Create a sending API key and set `MAIL_PROVIDER=resend` and `MAIL_API_KEY=re_...`.

### Option C: Zero-API-Key Fallback (FormSubmit Relay)
1. If `MAIL_API_KEY` is not set on Netlify, `netlify/functions/_shared/mail.mts` automatically relays verified submissions to `https://formsubmit.co/ajax/fotispastrakis@gmail.com`.
2. On the very first live submission, FormSubmit returns HTTP `202` until the recipient clicks the one-time activation link sent to `fotispastrakis@gmail.com`.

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


## 5. Netlify Forms (native capture)

The contact form is registered as the Netlify form `olon-contact` and the home dispatch as `quiet-dispatch` (both declared in `public/__forms.html`). Every valid submission is also stored by Netlify, independent of whether mail delivery is configured yet.

1. Netlify UI → **Forms** → **Enable form detection** (once), then redeploy so `dist/__forms.html` is parsed.
2. Confirm both forms appear under **Forms**; entries from `/about#contact` show as `olon-contact`.
3. Optional: add a Netlify **form notification** (Forms → Settings & usage → Form notifications → email to the inbox) as an extra delivery path. The `submission-created` function already forwards entries through the same mail transport as the contact function.
4. Behavior in the browser: the form posts to `/__forms.html` and to `/.netlify/functions/contact`. If the function rejects the request for security reasons (`400`/`403`/`429`) the reader sees the error and the direct-correspondence fallback; otherwise a stored Netlify entry counts as success.
5. Local check: `npm run verify` asserts both forms are registered; `node ./scripts/preview-dist.mjs --port 4323` emulates both endpoints.

## 6. Troubleshooting

| Symptom | Likely cause | Fix |
| :--- | :--- | :--- |
| Function returns `500` | `CSRF_SECRET` unset on an older build | Set it (a runtime fallback exists, but a fixed secret is recommended) |
| Entries in Netlify but no email | `MAIL_API_KEY` unset and FormSubmit not activated | Set a Resend/Brevo key, or click the one-time FormSubmit activation email |
| Resend rejects the sender | `*.netlify.app` or unverified domain | Leave `MAIL_SENDER_EMAIL` unset (falls back to `onboarding@resend.dev`) or verify your domain |
| Form never unlocks | Dwell time (≈ 3s) or invalid email | Wait; check the checklist hint under the button |
| No Turnstile widget | External media not consented or site key missing | Enable consent in Cookie Settings; set `PUBLIC_TURNSTILE_SITE_KEY` |
| `403` on submit | Origin or CSRF mismatch | Use a trusted origin (`wlon.netlify.app`, `olon-502.netlify.app`, deploy previews) and reload the page |
