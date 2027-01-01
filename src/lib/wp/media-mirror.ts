import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Build-Time WordPress Media Asset Mirror
 *
 * Downloads WordPress `/wp-content/uploads/...` images AND Poem spoken-word
 * audio files (`.mp3`, `.m4a`, `.wav`, `.ogg`) during static builds into
 * `public/_wp-media/` so Cloudflare Static Assets serves 100% of media directly from the edge.
 *
 * Result: Even if WordPress runs locally ($0 Docker/LocalWP) or on a slow ~$2
 * shared host, readers never hotlink `wp-content/uploads/`.
 */

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.svg',
  '.mp3',
  '.m4a',
  '.wav',
  '.ogg',
  '.aac',
  '.mp4',
  '.pdf',
]);

const inFlightDownloads = new Map<string, Promise<string>>();

function isWordPressUploadUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.startsWith('/') || rawUrl.startsWith('data:')) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.pathname.includes('/wp-content/uploads/')
    );
  } catch {
    return false;
  }
}

function buildDeterministicFilename(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  const ext = path.posix.extname(parsed.pathname).toLowerCase();
  const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
  const rawBase = path.posix.basename(parsed.pathname, ext);
  const cleanBase = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'asset';

  const shortHash = createHash('sha256')
    .update(`${parsed.origin}${parsed.pathname}`)
    .digest('hex')
    .slice(0, 10);

  return `${shortHash}-${cleanBase}${safeExt}`;
}

/**
 * Mirror a single WordPress media URL to `public/_wp-media/<hash>-<name>.<ext>`.
 * Safe no-op for relative paths, non-WP URLs, or during serverless runtime where disk is read-only.
 */
export async function mirrorMediaUrl(rawUrl: string | null | undefined): Promise<string | null> {
  if (!rawUrl) {
    return null;
  }
  if (!isWordPressUploadUrl(rawUrl)) {
    return rawUrl;
  }

  // On edge/serverless runtime (e.g. live `/preview` on Cloudflare Workers), skip disk writes.
  if (typeof process === 'undefined' || !process.cwd || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return rawUrl;
  }

  const existingPromise = inFlightDownloads.get(rawUrl);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<string> => {
    try {
      const filename = buildDeterministicFilename(rawUrl);
      const publicMediaDir = path.resolve(process.cwd(), 'public', '_wp-media');
      const destFile = path.join(publicMediaDir, filename);
      const publicPath = `/_wp-media/${filename}`;

      if (existsSync(destFile)) {
        return publicPath;
      }

      const response = await fetch(rawUrl, {
        signal: AbortSignal.timeout(12_000),
      });

      if (!response.ok) {
        console.warn(`[cms-502 media-mirror] HTTP ${response.status} fetching ${rawUrl}; keeping original URL.`);
        return rawUrl;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      await mkdir(publicMediaDir, { recursive: true });
      await writeFile(destFile, buffer);
      return publicPath;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[cms-502 media-mirror] Could not mirror ${rawUrl} (${message}); keeping original URL.`);
      return rawUrl;
    }
  })();

  inFlightDownloads.set(rawUrl, task);
  return task;
}

/**
 * Scan rendered Gutenberg HTML (`content`) and mirror any `src` or `srcset` URLs
 * pointing to `/wp-content/uploads/` (covering `<img>`, `<audio>`, `<source>`, `<video>`).
 */
export async function mirrorMediaInHtml(html: string | null | undefined): Promise<string> {
  if (!html || !html.includes('/wp-content/uploads/')) {
    return html ?? '';
  }

  let output = html;

  // 1. Mirror `src="..."` attributes on media tags.
  const srcRegex = /\bsrc=(["'])(https?:\/\/[^"']*?\/wp-content\/uploads\/[^"']+)\1/gi;
  const srcMatches = [...output.matchAll(srcRegex)];
  for (const match of srcMatches) {
    const fullMatch = match[0];
    const quote = match[1];
    const originalUrl = match[2];
    const mirrored = await mirrorMediaUrl(originalUrl);
    if (mirrored && mirrored !== originalUrl) {
      output = output.replace(fullMatch, `src=${quote}${mirrored}${quote}`);
    }
  }

  // 2. Mirror `srcset="..."` candidates on responsive WordPress `<img>` tags.
  const srcsetRegex = /\bsrcset=(["'])([^"']*?\/wp-content\/uploads\/[^"']+)\1/gi;
  const srcsetMatches = [...output.matchAll(srcsetRegex)];
  for (const match of srcsetMatches) {
    const fullMatch = match[0];
    const quote = match[1];
    const srcsetValue = match[2];
    const candidates = srcsetValue.split(',').map((part) => part.trim()).filter(Boolean);

    const rewrittenCandidates = await Promise.all(
      candidates.map(async (candidate) => {
        const [urlPart, descriptor] = candidate.split(/\s+/, 2);
        const mirrored = await mirrorMediaUrl(urlPart);
        return descriptor ? `${mirrored ?? urlPart} ${descriptor}` : (mirrored ?? urlPart);
      }),
    );

    output = output.replace(fullMatch, `srcset=${quote}${rewrittenCandidates.join(', ')}${quote}`);
  }

  return output;
}
