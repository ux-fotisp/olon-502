/**
 * Zero-dependency MDX frontmatter & bilingual body parser for `src/content/{about,poems,publications}/*.mdx`.
 * Works identically in Node scripts, Astro 5 Content Collections (`src/content.config.ts`),
 * and Vite/SSR bundles (`import.meta.glob(..., { query: '?raw' })`).
 */

export interface WlonMdxRecord {
  type: 'about' | 'poem' | 'publication';
  slug: string;
  status: 'published' | 'unpublished';
  year: number | null;
  authorEl: 'Φώτιος Παστράκης';
  authorEn: 'Fotios Pastrakis';
  externalUrlLabel: string | null;
  externalUrl: string | null;
  tags: string[];
  hasEnglishTranslation: boolean;
  titleEl: string;
  titleEn: string | null;
  descriptionEl: string | null;
  descriptionEn: string | null;
  bodyEl: string;
  bodyEn: string | null;
}

function parseYamlScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === 'null' || trimmed === '~' || trimmed === '') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    try {
      return trimmed.startsWith('"') ? JSON.parse(trimmed) : trimmed.slice(1, -1);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

export function parseWlonMdx(rawMdx: string): WlonMdxRecord {
  const normalized = rawMdx.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!fmMatch) {
    throw new Error('Invalid WLON .mdx file: missing YAML frontmatter block.');
  }

  const [, yamlBlock, bodyBlock] = fmMatch;
  const meta: Record<string, unknown> = {};
  let currentListKey: string | null = null;

  for (const line of yamlBlock.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const listItemMatch = line.match(/^\s*-\s+(.*)$/);
    if (listItemMatch && currentListKey) {
      const arr = meta[currentListKey] as unknown[];
      const parsedItem = parseYamlScalar(listItemMatch[1]);
      if (parsedItem !== null) arr.push(String(parsedItem));
      continue;
    }

    currentListKey = null;
    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kvMatch) continue;
    const [, key, rest] = kvMatch;
    if (rest.trim() === '') {
      meta[key] = [];
      currentListKey = key;
    } else if (rest.trim() === '[]') {
      meta[key] = [];
    } else {
      meta[key] = parseYamlScalar(rest);
    }
  }

  const elMatch = bodyBlock.match(/<!--\s*\[el\]\s*-->\n([\s\S]*?)\n<!--\s*\[\/el\]\s*-->/);
  const enMatch = bodyBlock.match(/<!--\s*\[en\]\s*-->\n([\s\S]*?)\n<!--\s*\[\/en\]\s*-->/);

  const bodyEl = elMatch ? elMatch[1] : bodyBlock.trim();
  const bodyEn = enMatch ? enMatch[1] : null;

  return {
    type: meta.type as WlonMdxRecord['type'],
    slug: String(meta.slug ?? ''),
    status: meta.status as WlonMdxRecord['status'],
    year: typeof meta.year === 'number' ? meta.year : null,
    authorEl: (meta.authorEl as 'Φώτιος Παστράκης') ?? 'Φώτιος Παστράκης',
    authorEn: (meta.authorEn as 'Fotios Pastrakis') ?? 'Fotios Pastrakis',
    externalUrlLabel: meta.externalUrlLabel ? String(meta.externalUrlLabel) : null,
    externalUrl: meta.externalUrl ? String(meta.externalUrl) : null,
    tags: Array.isArray(meta.tags) ? (meta.tags as string[]) : [],
    hasEnglishTranslation: Boolean(meta.hasEnglishTranslation),
    titleEl: String(meta.titleEl ?? ''),
    titleEn: meta.titleEn ? String(meta.titleEn) : null,
    descriptionEl: meta.descriptionEl ? String(meta.descriptionEl) : null,
    descriptionEn: meta.descriptionEn ? String(meta.descriptionEn) : null,
    bodyEl,
    bodyEn,
  };
}
