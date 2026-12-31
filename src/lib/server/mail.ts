import { escapeHtml, sanitizeHeaderValue } from './security.ts';

export const DEFAULT_SENDER_EMAIL = 'noreply@olon502.com';

export interface StructuredEmailMessage {
  from: { name: string; email: string };
  to: string;
  replyTo: { name: string; email: string };
  subject: string;
  headers: Record<string, string>;
  text: string;
  html: string;
}

export interface EmailBindingLike {
  send: (message: StructuredEmailMessage) => Promise<{ messageId?: string } | void>;
}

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

export class MailUnavailableError extends Error {
  readonly code = 'MAIL_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'MailUnavailableError';
  }
}

function isValidSenderEmail(email: string | undefined): email is string {
  if (!email) return false;
  const clean = sanitizeHeaderValue(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return false;
  return !clean.toLowerCase().endsWith('.netlify.app');
}

/**
 * Sends a transactional contact email via Cloudflare Workers' structured
 * `env.EMAIL.send(EmailMessageBuilder)` API. Fails closed when the binding
 * or recipient env var is missing.
 */
export async function dispatchCloudflareEmail(
  emailBinding: EmailBindingLike | undefined,
  payload: EmailDispatchInput,
  options: { senderEmail?: string } = {},
): Promise<{ delivered: true; transport: 'cloudflare'; messageId?: string }> {
  const recipient = sanitizeHeaderValue(payload.recipient || '');
  if (!emailBinding || typeof emailBinding.send !== 'function') {
    throw new MailUnavailableError('Cloudflare EMAIL send_email binding is not configured.');
  }
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new MailUnavailableError('CONTACT_RECIPIENT_EMAIL is not configured.');
  }

  const rawSender = options.senderEmail || payload.senderEmail;
  const sender = isValidSenderEmail(rawSender) ? sanitizeHeaderValue(rawSender) : DEFAULT_SENDER_EMAIL;
  const replyToEmail = sanitizeHeaderValue(payload.replyToEmail);
  const replyToName = sanitizeHeaderValue(payload.replyToName).slice(0, 120);
  const subject = sanitizeHeaderValue(payload.subjectLine).slice(0, 180);

  const result = await emailBinding.send({
    from: { name: 'ΩΛΟΝ 502', email: sender },
    to: recipient,
    replyTo: { name: replyToName, email: replyToEmail },
    subject,
    headers: {
      'X-Olon-Origin': 'contact-form',
    },
    text: payload.textContent,
    html: payload.htmlContent,
  });

  return {
    delivered: true,
    transport: 'cloudflare',
    messageId: result && typeof result === 'object' ? result.messageId : undefined,
  };
}

export function buildFormattedEmailPayload(args: {
  recipient: string;
  senderEmail?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): EmailDispatchInput {
  const cleanName = sanitizeHeaderValue(args.name);
  const cleanEmail = sanitizeHeaderValue(args.email);
  const cleanSubject = sanitizeHeaderValue(args.subject || 'General');
  const cleanMessage = args.message.replace(/\0/g, '').trim();

  const escapedName = escapeHtml(cleanName);
  const escapedEmail = escapeHtml(cleanEmail);
  const escapedSubject = escapeHtml(cleanSubject);
  const escapedMessageHtml = escapeHtml(cleanMessage).replaceAll('\n', '<br />');
  const subjectLine = sanitizeHeaderValue(`[ΩΛΟΝ 502 · ${cleanSubject}] ${cleanName}`).slice(0, 180);

  return {
    recipient: sanitizeHeaderValue(args.recipient || ''),
    senderEmail: args.senderEmail ? sanitizeHeaderValue(args.senderEmail) : undefined,
    replyToEmail: cleanEmail,
    replyToName: cleanName,
    subjectLine,
    textContent: [
      'ΩΛΟΝ 502 — Contact Dispatch',
      `Name: ${cleanName}`,
      `Email: ${cleanEmail}`,
      `Subject: ${cleanSubject}`,
      '',
      cleanMessage,
    ].join('\n'),
    htmlContent: [
      '<div style="font-family:sans-serif;line-height:1.6;color:#141414;">',
      '<h2 style="margin:0 0 12px;">ΩΛΟΝ 502 — New Contact Dispatch</h2>',
      `<p><strong>Name:</strong> ${escapedName}<br/>`,
      `<strong>Reply-To:</strong> ${escapedEmail}<br/>`,
      `<strong>Subject:</strong> ${escapedSubject}</p>`,
      '<hr style="border:none;border-top:1px solid #d4d3ce;margin:16px 0;" />',
      `<p>${escapedMessageHtml}</p>`,
      '</div>',
    ].join(''),
    fields: {
      name: escapedName,
      email: escapedEmail,
      subject: cleanSubject,
      message: escapedMessageHtml,
    },
  };
}
