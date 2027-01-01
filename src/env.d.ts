/// <reference types="astro/client" />

interface OlonWorkerEnv {
  ASSETS?: { fetch: typeof fetch };
  WP_GRAPHQL_URL?: string;
  CMS_502_PREVIEW_SECRET?: string;
  PUBLIC_SITE_URL?: string;
  WP_FORCE_SEED?: string;
}

declare namespace App {
  interface Locals {
    runtime?: {
      env: OlonWorkerEnv;
    };
  }
}
