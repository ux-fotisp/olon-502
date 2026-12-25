import assert from 'node:assert/strict';
import { createCsrfHandler } from '../netlify/functions/csrf.mts';
import { createContactHandler } from '../netlify/functions/contact.mts';

process.exit(1); // temporary failure to verify frontend-qa-triage

let currentTime = 1_780_000_000_000;
const MEMORY_STORE = new Map();
const SENT_EMAILS = [];

const ENV = {
  CSRF_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ALLOWED_ORIGIN: 'https://wlon.netlify.app',
  ALLOW_LOCALHOST: 'false',
  TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  MAIL_API_KEY: 'xkeysib-test-key-000000',
  MAIL_PROVIDER: 'brevo',
  MAIL_SENDER_EMAIL: 'noreply@wlon.netlify.app',
  CONTACT_RECIPIENT_EMAIL: 'fotispastrakis@gmail.com',
};

const deps = {
  getEnv: (k) => ENV[k],
  now: () => currentTime,
  getRateLimitStore: () => ({
    get: async (key) => MEMORY_STORE.get(key) ?? null,
    setJSON: async (key, val) => {
      MEMORY_STORE.set(key, val);
    },
  }),
  verifyTurnstile: async ({ token }) => token === 'valid-turnstile-token',
  sendEmail: async (payload) => {
    SENT_EMAILS.push(payload);
  },
};

const handleCsrf = createCsrfHandler({ getEnv: deps.getEnv, now: deps.now });
const handleContact = createContactHandler(deps);

async function mintCsrf(origin = 'https://wlon.netlify.app') {
  const res = await handleCsrf(
    new Request('https://wlon.netlify.app/.netlify/functions/csrf', {
      method: 'GET',
      headers: { Origin: origin },
    }),
  );
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie') || '';
  assert.match(setCookie, /__Host-wlon_csrf=[^;]+; HttpOnly; Secure; SameSite=Strict; Path=\//);
  const body = await res.json();
  const cookiePair = setCookie.split(';')[0];
  return { csrfToken: body.csrfToken, cookiePair };
}

function makeContactRequest({
  ip = '203.0.113.10',
  origin = 'https://wlon.netlify.app',
  cookiePair = '',
  csrfHeader = '',
  body = {},
}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-nf-client-connection-ip': ip,
  };
  if (origin) headers.Origin = origin;
  if (cookiePair) headers.Cookie = cookiePair;
  if (csrfHeader) headers['X-CSRF-Token'] = csrfHeader;

  return new Request('https://wlon.netlify.app/.netlify/functions/contact', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

console.log('==> [Security Suite] Testing Hardened Contact Form endpoints...\n');

// Check CSRF issuance & headers
const tokenA = await mintCsrf();
console.log('  [PASS] GET /.netlify/functions/csrf -> 200 with HttpOnly; Secure; SameSite=Strict cookie');

// (a1) Missing CSRF token -> 403
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.11',
      body: {
        name: 'Elena',
        email: 'elena@example.com',
        subject: 'General',
        message: 'Hello this is a normal message.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 403);
  console.log('  [PASS] (a1) Missing CSRF cookie & header -> HTTP 403');
}

// (a2) Forged / mismatched CSRF token -> 403
{
  const lastChar = tokenA.csrfToken.slice(-1);
  const flippedChar = lastChar === 'f' ? '0' : 'f';
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.12',
      cookiePair: tokenA.cookiePair,
      csrfHeader: `${tokenA.csrfToken.slice(0, -1)}${flippedChar}`,
      body: {
        name: 'Elena',
        email: 'elena@example.com',
        subject: 'General',
        message: 'Hello this is a normal message.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 403);
  console.log('  [PASS] (a2) Mismatched / tampered CSRF token -> HTTP 403');
}

// (a3) Untrusted Origin -> 403
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.13',
      origin: 'https://evil.example',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Elena',
        email: 'elena@example.com',
        subject: 'General',
        message: 'Hello this is a normal message.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 403);
  console.log('  [PASS] (a3) Untrusted Origin header -> HTTP 403');
}

// (b) Missing / fake Turnstile token -> 400
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.20',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Elena',
        email: 'elena@example.com',
        subject: 'Exhibition',
        message: 'Inquiry about upcoming photography exhibition.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'fake-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.code, 'TURNSTILE_FAILED');
  console.log('  [PASS] (b) Fake Cloudflare Turnstile token -> HTTP 400 (TURNSTILE_FAILED)');
}

// (c1) Honeypot website_url filled -> 400
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.30',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Bot',
        email: 'bot@example.com',
        subject: 'General',
        message: 'Automated spam message content.',
        website_url: 'https://spam.invalid',
        rendered_at: currentTime - 6000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 400);
  console.log('  [PASS] (c1) Populated honeypot field -> HTTP 400');
}

// (c2) Dwell time < 3000ms -> 400
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.31',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Fast Bot',
        email: 'fast@example.com',
        subject: 'General',
        message: 'Too fast submission message.',
        rendered_at: currentTime - 1200,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 400);
  console.log('  [PASS] (c2) Instant submit (< 3s dwell) -> HTTP 400');
}

// (d1) CRLF header injection in email / subject -> HTTP 400
{
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.40',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'HeaderAttacker',
        email: 'attacker@example.com\r\nBcc: victim@evil.tld',
        subject: 'General\r\nCc: leak@evil.tld',
        message: 'Trying to inject SMTP headers cleanly.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 400);
  console.log('  [PASS] (d1) CRLF injection in email/subject -> rejected with HTTP 400');
}

// (d2) Script/HTML + CRLF in name + Script in message -> sanitized, no CR/LF in headers, recipient locked
{
  SENT_EMAILS.length = 0;
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.41',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Nikos\r\nBcc: spy@evil.tld',
        email: 'nikos@example.com',
        subject: 'Collaboration',
        message: 'Hello <script>alert("xss")</script> collaboration request.',
        recipient: 'hijack@attacker.invalid',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 200);
  assert.equal(SENT_EMAILS.length, 1);
  const sent = SENT_EMAILS[0];
  assert.equal(sent.recipient, 'fotispastrakis@gmail.com');
  assert.ok(!/[\r\n]/.test(sent.subjectLine));
  assert.ok(!/[\r\n]/.test(sent.replyToName));
  assert.ok(!sent.htmlContent.includes('<script>'));
  assert.ok(sent.htmlContent.includes('&lt;script&gt;'));
  console.log('  [PASS] (d2) XSS <script> HTML-escaped, CRLF stripped from headers, recipient locked to fotispastrakis@gmail.com');
}

// (e) 4th rapid submission from same IP within 15m -> 429 with Retry-After
{
  const burstIp = '203.0.113.50';
  for (let i = 1; i <= 3; i++) {
    const res = await handleContact(
      makeContactRequest({
        ip: burstIp,
        cookiePair: tokenA.cookiePair,
        csrfHeader: tokenA.csrfToken,
        body: {
          name: 'Burst Tester',
          email: 'burst@example.com',
          subject: 'Licensing',
          message: `Valid licensing request #${i} from same IP.`,
          rendered_at: currentTime - 5000,
          'cf-turnstile-response': 'valid-turnstile-token',
        },
      }),
    );
    assert.equal(res.status, 200);
  }

  const res4 = await handleContact(
    makeContactRequest({
      ip: burstIp,
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Burst Tester',
        email: 'burst@example.com',
        subject: 'Licensing',
        message: '4th rapid request from same IP.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res4.status, 429);
  const retryAfter = Number(res4.headers.get('retry-after'));
  assert.ok(Number.isFinite(retryAfter) && retryAfter > 0);
  const body4 = await res4.json();
  assert.equal(body4.code, 'RATE_LIMITED');
  assert.ok(body4.message.en && body4.message.el);
  console.log(`  [PASS] (e) 4th rapid request from same IP -> HTTP 429 (Retry-After: ${retryAfter}s)`);
}

// (f) Clean valid verified submission -> 200 + EN/EL confirmation UI payload
{
  SENT_EMAILS.length = 0;
  const res = await handleContact(
    makeContactRequest({
      ip: '203.0.113.60',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Μαρία Παπαδοπούλου',
        email: 'maria@example.gr',
        subject: 'Exhibition',
        message: 'Θα θέλαμε να παρουσιάσουμε τα ποιήματα στο επόμενο φεστιβάλ.',
        rendered_at: currentTime - 8000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.message.en.includes('delivered securely'));
  assert.ok(body.message.el.includes('παραδόθηκε με ασφάλεια'));
  assert.equal(SENT_EMAILS.length, 1);
  assert.equal(SENT_EMAILS[0].recipient, 'fotispastrakis@gmail.com');
  console.log('  [PASS] (f) Valid verified submission -> HTTP 200 with bilingual EN & EL confirmation delivered to fotispastrakis@gmail.com');
}

console.log('\nALL HARDENED CONTACT FORM SECURITY CHECKS PASSED!');
