import assert from 'node:assert/strict';
import {
  createContactHandler,
  createCsrfHandler,
  createNewsletterHandler,
} from '../src/lib/server/contact-handler.ts';

let currentTime = 1_780_000_000_000;
const MEMORY_STORE = new Map();
const SENT_EMAILS = [];
let SHOULD_THROW_SEND = false;
let EMAIL_BINDING_ENABLED = true;

const ENV = {
  CSRF_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ALLOWED_ORIGIN: 'https://olon502.com',
  ALLOW_LOCALHOST: 'false',
  TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  CONTACT_SENDER_EMAIL: 'noreply@olon502.com',
  CONTACT_RECIPIENT_EMAIL: 'owner@example.com',
};

const mockEmailBinding = {
  send: async (message) => {
    if (SHOULD_THROW_SEND) {
      throw new Error('E_SENDER_NOT_VERIFIED');
    }
    SENT_EMAILS.push(message);
    return { messageId: 'msg_test_123' };
  },
};

const deps = {
  getEnv: (k) => ENV[k],
  getEmailBinding: () => (EMAIL_BINDING_ENABLED ? mockEmailBinding : undefined),
  now: () => currentTime,
  getRateLimitStore: () => ({
    get: async (key) => MEMORY_STORE.get(key) ?? null,
    set: async (key, val) => {
      MEMORY_STORE.set(key, val);
    },
  }),
  verifyTurnstile: async ({ token }) => token === 'valid-turnstile-token',
};

const handleCsrf = createCsrfHandler({ getEnv: deps.getEnv, now: deps.now });
const handleContact = createContactHandler(deps);
const handleNewsletter = createNewsletterHandler({ getEnv: deps.getEnv, now: deps.now });

async function mintCsrf(origin = 'https://olon502.com') {
  const res = await handleCsrf(
    new Request('https://olon502.com/api/csrf', {
      method: 'GET',
      headers: { Origin: origin },
    }),
  );
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie') || '';
  assert.match(setCookie, /__Host-olon_csrf=[^;]+; HttpOnly; Secure; SameSite=Strict; Path=\//);
  const body = await res.json();
  const cookiePair = setCookie.split(';')[0];
  return { csrfToken: body.csrfToken, cookiePair };
}

function makeRequest(path, {
  ip = '203.0.113.10',
  origin = 'https://olon502.com',
  cookiePair = '',
  csrfHeader = '',
  body = {},
}) {
  const headers = {
    'Content-Type': 'application/json',
    'cf-connecting-ip': ip,
  };
  if (origin) headers.Origin = origin;
  if (cookiePair) headers.Cookie = cookiePair;
  if (csrfHeader) headers['X-CSRF-Token'] = csrfHeader;

  return new Request(`https://olon502.com${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

console.log('==> [Security Suite] Testing Cloudflare Workers Contact & Newsletter endpoints...\n');

// CSRF issuance
const tokenA = await mintCsrf();
console.log('  [PASS] GET /api/csrf -> 200 with __Host-olon_csrf HttpOnly; Secure; SameSite=Strict');

// (a1) Missing CSRF token -> 403
{
  const res = await handleContact(
    makeRequest('/api/contact', {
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
    makeRequest('/api/contact', {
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
    makeRequest('/api/contact', {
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

// (b) Fake Turnstile token -> 400
{
  const res = await handleContact(
    makeRequest('/api/contact', {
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

// (c1) Honeypot filled -> 400
{
  const res = await handleContact(
    makeRequest('/api/contact', {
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
    makeRequest('/api/contact', {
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

// (d1) CRLF / NUL / control-char injection in email / subject -> HTTP 400
{
  const res = await handleContact(
    makeRequest('/api/contact', {
      ip: '203.0.113.40',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'HeaderAttacker',
        email: 'attacker@example.com\r\nBcc: victim@evil.tld',
        subject: 'General\x00\nCc: leak@evil.tld',
        message: 'Trying to inject SMTP headers cleanly.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  assert.equal(res.status, 400);
  console.log('  [PASS] (d1) CRLF/NUL control-char injection in email/subject -> rejected HTTP 400');
}

// (d2) Script/HTML + CRLF/control chars in name -> sanitized, structured env.EMAIL.send(), recipient from env
{
  SENT_EMAILS.length = 0;
  const res = await handleContact(
    makeRequest('/api/contact', {
      ip: '203.0.113.41',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Nikos\r\n\x07Bcc: spy@evil.tld',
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
  assert.equal(sent.to, 'owner@example.com');
  assert.equal(sent.from.email, 'noreply@olon502.com');
  assert.equal(sent.replyTo.email, 'nikos@example.com');
  assert.ok(!/[\x00-\x1F\x7F]/.test(sent.subject));
  assert.ok(!/[\x00-\x1F\x7F]/.test(sent.replyTo.name));
  assert.ok(!sent.html.includes('<script>'));
  assert.ok(sent.html.includes('&lt;script&gt;'));
  console.log('  [PASS] (d2) XSS HTML-escaped, control chars stripped, structured env.EMAIL.send() recipient locked to env');
}

// (e) Rate limit 4th rapid submission from same IP -> 429
{
  const burstIp = '203.0.113.50';
  for (let i = 1; i <= 3; i++) {
    const res = await handleContact(
      makeRequest('/api/contact', {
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
    makeRequest('/api/contact', {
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
  assert.ok(Number(res4.headers.get('retry-after')) > 0);
  console.log('  [PASS] (e) 4th rapid request from same IP -> HTTP 429 (RATE_LIMITED)');
}

// (f) Greek (EL) & English (EN) valid payloads via mocked env.EMAIL.send()
{
  SENT_EMAILS.length = 0;
  const resEl = await handleContact(
    makeRequest('/api/contact', {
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
  assert.equal(resEl.status, 200);
  const bodyEl = await resEl.json();
  assert.equal(bodyEl.ok, true);
  assert.ok(bodyEl.message.en.includes('delivered securely'));
  assert.ok(bodyEl.message.el.includes('παραδόθηκε με ασφάλεια'));
  assert.equal(SENT_EMAILS.length, 1);
  assert.ok(SENT_EMAILS[0].subject.includes('Μαρία Παπαδοπούλου'));
  assert.ok(SENT_EMAILS[0].text.includes('ποιήματα'));
  console.log('  [PASS] (f) Valid Greek/bilingual payload delivered via structured env.EMAIL.send()');
}

// (g) Mocked env.EMAIL.send() throw -> HTTP 502 MAIL_FAILED
{
  SHOULD_THROW_SEND = true;
  const res = await handleContact(
    makeRequest('/api/contact', {
      ip: '203.0.113.70',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Error Case',
        email: 'err@example.com',
        subject: 'General',
        message: 'This send should simulate an upstream throw.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  SHOULD_THROW_SEND = false;
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.code, 'MAIL_FAILED');
  console.log('  [PASS] (g) Mocked env.EMAIL.send() error -> HTTP 502 (MAIL_FAILED)');
}

// (h) Missing EMAIL binding -> fail-closed HTTP 503 MAIL_UNAVAILABLE
{
  EMAIL_BINDING_ENABLED = false;
  const res = await handleContact(
    makeRequest('/api/contact', {
      ip: '203.0.113.71',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'No Binding',
        email: 'nobind@example.com',
        subject: 'General',
        message: 'This should fail closed with HTTP 503.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  EMAIL_BINDING_ENABLED = true;
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'MAIL_UNAVAILABLE');
  console.log('  [PASS] (h) Missing EMAIL binding -> fail-closed HTTP 503 (MAIL_UNAVAILABLE)');
}

// (i) Missing CONTACT_RECIPIENT_EMAIL -> fail-closed HTTP 503 MAIL_UNAVAILABLE
{
  const savedRecipient = ENV.CONTACT_RECIPIENT_EMAIL;
  ENV.CONTACT_RECIPIENT_EMAIL = '';
  const res = await handleContact(
    makeRequest('/api/contact', {
      ip: '203.0.113.72',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'No Recipient',
        email: 'norecip@example.com',
        subject: 'General',
        message: 'This should also fail closed with HTTP 503.',
        rendered_at: currentTime - 5000,
        'cf-turnstile-response': 'valid-turnstile-token',
      },
    }),
  );
  ENV.CONTACT_RECIPIENT_EMAIL = savedRecipient;
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'MAIL_UNAVAILABLE');
  console.log('  [PASS] (i) Missing CONTACT_RECIPIENT_EMAIL -> fail-closed HTTP 503 (MAIL_UNAVAILABLE)');
}

// (j) /api/newsletter fail-closed disposition -> HTTP 503 NEWSLETTER_DISABLED, zero EMAIL.send() calls
{
  SENT_EMAILS.length = 0;
  const res = await handleNewsletter(
    makeRequest('/api/newsletter', {
      ip: '203.0.113.80',
      cookiePair: tokenA.cookiePair,
      csrfHeader: tokenA.csrfToken,
      body: {
        name: 'Reader',
        email: 'reader@example.com',
        note: 'Please notify me on new poems.',
        bot_field: '',
      },
    }),
  );
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'NEWSLETTER_DISABLED');
  assert.equal(SENT_EMAILS.length, 0);
  console.log('  [PASS] (j) /api/newsletter fail-closed -> HTTP 503 (NEWSLETTER_DISABLED), 0 EMAIL.send() calls');
}

console.log('\nALL CLOUDFLARE CONTACT & MAIL SECURITY CHECKS PASSED!');
