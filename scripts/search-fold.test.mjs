import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildEntryFoldedHaystack,
  buildSnippetHtml,
  escapeSearchHtml,
  foldSearchChar,
  foldSearchText,
  highlightPreservingAccents,
  tokenizeSearchQuery,
} from '../src/lib/search-fold.ts';

test('folds monotonic Greek accents and case consistently', () => {
  assert.equal(foldSearchText('Ετερόφωτοι ήλιοι'), 'ετεροφωτοι ηλιοι');
  assert.equal(foldSearchText('Κηροζίνη'), 'κηροζινη');
  assert.equal(foldSearchText('Αμβούργο'), 'αμβουργο');
  assert.equal(foldSearchText('Θηλιά αγάπης'), 'θηλια αγαπησ');
  assert.equal(foldSearchText('ΆΈΉΊΌΎΏ άέήίόύώ'), 'αεηιουω αεηιουω');
});

test('folds dialytika and combined dialytika-tonos characters', () => {
  assert.equal(foldSearchText('Προϊ-ον'), 'προι-ον');
  assert.equal(foldSearchText('πρωΐ'), 'πρωι');
  assert.equal(foldSearchText('αϋπνία'), 'αυπνια');
  assert.equal(foldSearchText('ΰ Ϊ Ϋ'), 'υ ι υ');
});

test('folds polytonic Greek Extended characters and iota subscript', () => {
  assert.equal(foldSearchText('Ώλον Ὧλον'), 'ωλον ωλον');
  assert.equal(foldSearchText('ῷ ᾳ ῃ ῥ'), 'ω α η ρ');
  assert.equal(foldSearchChar('ᾮ'), 'ω');
});

test('folds final sigma, uppercase sigma, and lunate sigma deterministically to σ', () => {
  const canonical = foldSearchText('Φώτιος Παστράκης');
  assert.equal(canonical, 'φωτιοσ παστρακησ');
  assert.equal(foldSearchText('φωτιοσ παστρακησ'), canonical);
  assert.equal(foldSearchText('ΦΩΤΙΟΣ ΠΑΣΤΡΑΚΗΣ'), canonical);
  assert.equal(foldSearchText('ήλιος'), foldSearchText('ηλιοσ'));
  assert.equal(foldSearchText('Σκυλοπνίχτες'), foldSearchText('σκυλοπνιχτεσ'));
  assert.equal(foldSearchText('ϲύϲτημα Ϲ'), 'συστημα σ');
});

test('tokenizeSearchQuery collapses whitespace and returns empty array for blank input', () => {
  assert.deepEqual(tokenizeSearchQuery('   '), []);
  assert.deepEqual(tokenizeSearchQuery('  Φώτιος   Παστράκης  '), ['φωτιοσ', 'παστρακησ']);
});

test('buildEntryFoldedHaystack supports bilingual matching in a single unified index record', () => {
  const sampleEntry = {
    id: 'poem:skylopnichtes',
    slug: 'skylopnichtes',
    uri: '/poems/skylopnichtes',
    objectType: 'POEM',
    year: '2017',
    symbolIndex: 5,
    el: {
      title: 'Σκυλοπνίχτες',
      subtitle: 'Φώτιος Παστράκης',
      body: 'Κύματα και αλμύρα στο λιμάνι.',
      tags: ['ποίηση', '2017'],
    },
    en: {
      title: 'Dog-Drowners',
      subtitle: 'Fotios Pastrakis · twenty-one grams',
      body: 'Waves and brine at the harbor.',
      tags: ['poem', 'harbor'],
    },
  };

  const haystack = buildEntryFoldedHaystack(sampleEntry);
  assert.ok(tokenizeSearchQuery('σκυλοπνιχτεσ').every((t) => haystack.includes(t)));
  assert.ok(tokenizeSearchQuery('φωτιοσ').every((t) => haystack.includes(t)));
  assert.ok(tokenizeSearchQuery('twenty-one grams').every((t) => haystack.includes(t)));
  assert.ok(tokenizeSearchQuery('Dog-Drowners').every((t) => haystack.includes(t)));
  assert.ok(tokenizeSearchQuery('2017').every((t) => haystack.includes(t)));
});

test('highlightPreservingAccents keeps original Greek accents/final sigma and escapes HTML', () => {
  const res = highlightPreservingAccents('Ετερόφωτοι ήλιοι <script>alert(1)</script>', [
    'ηλιοι',
    'script',
  ]);
  assert.equal(
    res.html,
    'Ετερόφωτοι <mark class="olon-mark">ήλιοι</mark> &lt;<mark class="olon-mark">script</mark>&gt;alert(1)&lt;/<mark class="olon-mark">script</mark>&gt;',
  );
  assert.equal(res.firstMatchIdx, 11);

  const sigmaMatch = highlightPreservingAccents('Φώτιος Παστράκης', ['φωτιοσ']);
  assert.equal(sigmaMatch.html, '<mark class="olon-mark">Φώτιος</mark> Παστράκης');
  assert.equal(escapeSearchHtml(`"a" & 'b'`), '&quot;a&quot; &amp; &#39;b&#39;');
});

test('buildSnippetHtml extracts safe excerpts without splitting UTF-16 surrogate pairs', () => {
  const padding = '😀'.repeat(65);
  const body = `${padding} Ο Φώτιος Παστράκης γράφει ποιήματα ${padding}`;
  const snippet = buildSnippetHtml(body, tokenizeSearchQuery('φωτιοσ'));
  assert.ok(snippet.startsWith('…'));
  assert.ok(snippet.endsWith('…'));
  assert.match(snippet, /<mark class="olon-mark">Φώτιος<\/mark>/);
  // Ensure no lone surrogates exist in the output string
  assert.equal(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(snippet), false);
});
