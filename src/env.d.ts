/// <reference types="astro/client" />

interface OlonWorkerEnv {
  EMAIL?: {
    send: (message: {
      from: string | { name: string; email: string };
      to: string | { name: string; email: string } | Array<string | { name: string; email: string }>;
      subject: string;
      replyTo?: string | { name: string; email: string };
      headers?: Record<string, string>;
      text?: string;
      html?: string;
    }) => Promise<{ messageId?: string } | void>;
  };
  ASSETS?: { fetch: typeof fetch };
  ALLOWED_ORIGIN?: string;
  ALLOW_LOCALHOST?: string;
  ALLOW_WORKERS_PREVIEW?: string;
  MAIL_PROVIDER?: string;
  CONTACT_RECIPIENT_EMAIL?: string;
  CONTACT_SENDER_EMAIL?: string;
  CSRF_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  WP_GRAPHQL_URL?: string;
  CMS_502_PREVIEW_SECRET?: string;
  PUBLIC_SITE_URL?: string;
  PUBLIC_TURNSTILE_SITE_KEY?: string;
  PUBLIC_CONTACT_FALLBACK_EMAIL?: string;
  WP_FORCE_SEED?: string;
}

declare namespace App {
  interface Locals {
    runtime?: {
      env: OlonWorkerEnv;
    };
  }
}
