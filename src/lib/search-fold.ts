import type { UnifiedSearchEntry } from '../data/catalog';

/**
 * Deterministic Greek diacritic & final/lunate-sigma folder.
 * Handles monotonic tonos, dialytika/dialytika-tonos, polytonic Greek Extended
 * (U+1F00–U+1FFF, breathings, oxia/varia/perispomeni, iota subscript U+0345),
 * and folds Σ / σ / ς / ϲ / Ϲ deterministically to lowercase σ.
 */
export function foldSearchChar(ch: string): string {
  return ch
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[ςϲ]/g, 'σ');
}

export function foldSearchText(input: string): string {
  let out = '';
  for (const ch of input) {
    out += foldSearchChar(ch);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function tokenizeSearchQuery(query: string): string[] {
  const folded = foldSearchText(query);
  return folded ? folded.split(' ') : [];
}

export function escapeSearchHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function highlightPreservingAccents(
  source: string,
  tokens: string[],
): { html: string; firstMatchIdx: number } {
  const activeTokens = tokens.filter(Boolean);
  if (!activeTokens.length || !source) {
    return { html: escapeSearchHtml(source), firstMatchIdx: -1 };
  }

  const normChars: string[] = [];
  const indexMapStart: number[] = [];
  const indexMapEnd: number[] = [];

  for (let i = 0; i < source.length; ) {
    const cp = source.codePointAt(i);
    if (cp === undefined) break;
    const ch = String.fromCodePoint(cp);
    const step = ch.length;
    const folded = foldSearchChar(ch);
    for (let k = 0; k < folded.length; k++) {
      normChars.push(folded[k]);
      indexMapStart.push(i);
      indexMapEnd.push(i + step);
    }
    i += step;
  }

  const normStr = normChars.join('');
  const ranges: Array<[number, number]> = [];

  for (const tok of activeTokens) {
    let pos = 0;
    while (pos < normStr.length) {
      const found = normStr.indexOf(tok, pos);
      if (found === -1) break;
      const origStart = indexMapStart[found];
      const origEnd = indexMapEnd[found + tok.length - 1];
      ranges.push([origStart, origEnd]);
      pos = found + tok.length;
    }
  }

  if (ranges.length === 0) {
    return { html: escapeSearchHtml(source), firstMatchIdx: -1 };
  }

  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: Array<[number, number]> = [[ranges[0][0], ranges[0][1]]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    if (ranges[i][0] <= prev[1]) {
      prev[1] = Math.max(prev[1], ranges[i][1]);
    } else {
      merged.push([ranges[i][0], ranges[i][1]]);
    }
  }

  let html = '';
  let cursor = 0;
  for (const [start, end] of merged) {
    html += escapeSearchHtml(source.slice(cursor, start));
    html += `<mark class="olon-mark">${escapeSearchHtml(source.slice(start, end))}</mark>`;
    cursor = end;
  }
  html += escapeSearchHtml(source.slice(cursor));
  return { html, firstMatchIdx: merged[0][0] };
}

function isLowSurrogate(codeUnit: number): boolean {
  return codeUnit >= 0xdc00 && codeUnit <= 0xdfff;
}

export function buildSnippetHtml(body: string, tokens: string[]): string {
  const activeTokens = tokens.filter(Boolean);
  if (!activeTokens.length || !body) return '';
  const { firstMatchIdx } = highlightPreservingAccents(body, activeTokens);
  if (firstMatchIdx === -1) return '';

  let start = Math.max(0, firstMatchIdx - 48);
  let end = Math.min(body.length, firstMatchIdx + 115);

  if (start > 0 && isLowSurrogate(body.charCodeAt(start))) {
    start -= 1;
  }
  if (end < body.length && isLowSurrogate(body.charCodeAt(end))) {
    end += 1;
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < body.length ? '…' : '';
  const slice = body.slice(start, end).replace(/\s+/g, ' ').trim();
  return `${prefix}${highlightPreservingAccents(slice, activeTokens).html}${suffix}`;
}

export function buildEntryFoldedHaystack(entry: UnifiedSearchEntry): string {
  return foldSearchText(
    [
      entry.el.title,
      entry.el.subtitle,
      entry.el.body,
      ...entry.el.tags,
      entry.en.title,
      entry.en.subtitle,
      entry.en.body,
      ...entry.en.tags,
      entry.year,
    ].join(' '),
  );
}
