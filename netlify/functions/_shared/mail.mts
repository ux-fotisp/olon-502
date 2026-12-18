import { escapeHtml, stripCrlf } from './security.mts';

export interface EmailDispatchInput {
  recipient: string;
  senderEmail?: string;
  replyToEmail: string;
  replyToName: string;
  subjectLine: string;
  textContent: string;
  htmlContent: string;
  fields: {
    name: string;
    email: string;
    subject: string;
    message: string;
  };
}

export interface EmailDispatchEnv {
  mailApiKey?: string;
  mailProvider?: string;
  mailSenderEmail?: string;
}

export interface EmailDispatchResult {
  delivered: boolean;
  transport: 'resend' | 'brevo' | 'formsubmit';
  needsActivation?: boolean;
  detail?: string;
}

export const LOCKED_RECIPIENT_EMAIL = 'fotispastrakis@gmail.com';

function isOwnedCustomSender(email: string | undefined): email is string {
  if (!email) return false;
  const trimmed = email.trim();
  if (!trimmed.includes('@')) return false;
  return !trimmed.toLowerCase().endsWith('.netlify.app');
}

export async function dispatchTransactionalEmail(
  payload: EmailDispatchInput,
  env: EmailDispatchEnv,
): Promise<EmailDispatchResult> {
  const apiKey = env.mailApiKey?.trim() ?? '';
  const providerHint = env.mailProvider?.trim().toLowerCase() ?? '';
  const recipient = payload.recipient || LOCKED_RECIPIENT_EMAIL;

  // 1. Primary Transactional API Transport (Resend or Brevo)
  if (apiKey) {
    const isResend = providerHint === 'resend' || apiKey.startsWith('re_');
    if (isResend) {
      const resendSender = isOwnedCustomSender(env.mailSenderEmail)
        ? env.mailSenderEmail
        : 'onboarding@resend.dev';

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `ΩΛΟΝ 502 <${resendSender}>`,
          to: [recipient],
          reply_to: payload.replyToEmail,
          subject: payload.subjectLine,
          text: payload.textContent,
          html: payload.htmlContent,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`Resend API error HTTP ${res.status}: ${errBody.slice(0, 240)}`);
      }
      return { delivered: true, transport: 'resend' };
    }

    const brevoSender = isOwnedCustomSender(env.mailSenderEmail)
      ? env.mailSenderEmail
      : LOCKED_RECIPIENT_EMAIL;

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { email: brevoSender, name: 'ΩΛΟΝ 502 Contact' },
        to: [{ email: recipient, name: 'Fotis Pastrakis' }],
        replyTo: { email: payload.replyToEmail, name: payload.replyToName },
        subject: payload.subjectLine,
        textContent: payload.textContent,
        htmlContent: payload.htmlContent,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Brevo API error HTTP ${res.status}: ${errBody.slice(0, 240)}`);
    }
    return { delivered: true, transport: 'brevo' };
  }

  // 2. Zero-API-Key Free Email Relay Fallback (FormSubmit.co -> fotispastrakis@gmail.com)
  const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: 'https://wlon.netlify.app',
      Referer: 'https://wlon.netlify.app/about',
    },
    body: JSON.stringify({
      _subject: payload.subjectLine,
      name: payload.fields.name,
      email: payload.replyToEmail,
      _replyto: payload.replyToEmail,
      subject: payload.fields.subject,
      message: payload.fields.message,
      _template: 'table',
      _captcha: 'false',
    }),
  });

  const fsText = await fsRes.text().catch(() => '');
  let fsJson: { success?: boolean | string; message?: string } = {};
  try {
    fsJson = JSON.parse(fsText) as { success?: boolean | string; message?: string };
  } catch {
    fsJson = {};
  }

  const msg = String(fsJson.message || fsText || '');
  if (fsRes.ok && (fsJson.success === true || fsJson.success === 'true')) {
    return { delivered: true, transport: 'formsubmit' };
  }

  if (/needs?\s+activation|activate/i.test(msg)) {
    return {
      delivered: false,
      transport: 'formsubmit',
      needsActivation: true,
      detail: msg.slice(0, 240),
    };
  }

  throw new Error(`FormSubmit relay error HTTP ${fsRes.status}: ${msg.slice(0, 240)}`);
}

export function buildFormattedEmailPayload(args: {
  recipient: string;
  senderEmail?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): EmailDispatchInput {
  const cleanName = stripCrlf(args.name);
  const cleanEmail = stripCrlf(args.email);
  const cleanSubject = stripCrlf(args.subject || 'General');
  const escapedName = escapeHtml(cleanName);
  const escapedEmail = escapeHtml(cleanEmail);
  const escapedSubject = escapeHtml(cleanSubject);
  const escapedMessageHtml = escapeHtml(args.message).replaceAll('\n', '<br />');
  const subjectLine = stripCrlf(`[ΩΛΟΝ 502 · ${cleanSubject}] ${cleanName}`).slice(0, 180);

  return {
    recipient: args.recipient || LOCKED_RECIPIENT_EMAIL,
    senderEmail: args.senderEmail,
    replyToEmail: cleanEmail,
    replyToName: cleanName,
    subjectLine,
    textContent: [
      `ΩΛΟΝ 502 — Contact Dispatch`,
      `Name: ${escapedName}`,
      `Email: ${escapedEmail}`,
      `Subject: ${escapedSubject}`,
      ``,
      escapeHtml(args.message),
    ].join('\n'),
    htmlContent: [
      `<div style="font-family:sans-serif;line-height:1.6;color:#141414;">`,
      `<h2 style="margin:0 0 12px;">ΩΛΟΝ 502 — New Contact Dispatch</h2>`,
      `<p><strong>Name:</strong> ${escapedName}<br/>`,
      `<strong>Reply-To:</strong> ${escapedEmail}<br/>`,
      `<strong>Subject:</strong> ${escapedSubject}</p>`,
      `<hr style="border:none;border-top:1px solid #d4d3ce;margin:16px 0;" />`,
      `<p>${escapedMessageHtml}</p>`,
      `</div>`,
    ].join(''),
    fields: {
      name: escapedName,
      email: escapedEmail,
      subject: cleanSubject,
      message: escapedMessageHtml,
    },
  };
}
