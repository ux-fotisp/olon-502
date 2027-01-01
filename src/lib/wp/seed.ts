import { POEM_CATALOG, PUBLICATION_CATALOG } from '../../data/catalog';
import type {
  AboutPageData,
  CategoryDetail,
  EntrySummary,
  HomePageData,
  PoemDetail,
  PostDetail,
  SiteOverview,
} from './types';

/**
 * Seed Studio Fallback Dataset
 *
 * Mirrors the authentic Greek & English works imported from `Wlon-Content`
 * whenever local WordPress WPGraphQL (`http://localhost:8080/graphql`) is offline.
 */

export const SEED_CATEGORIES: CategoryDetail[] = [
  {
    databaseId: 99,
    name: '2027',
    slug: 'y2027',
    description: 'Δημοσιεύσεις και κείμενα της περιόδου 2027.',
    accentToken: 'sage',
    totalEntriesCount:
      POEM_CATALOG.filter((p) => p.categorySlug === 'y2027').length +
      PUBLICATION_CATALOG.filter((pub) => pub.year === '2027').length,
  },
  {
    databaseId: 100,
    name: '2026',
    slug: 'y2026',
    description: 'Ποιήματα της περιόδου 2026.',
    accentToken: 'ink',
    totalEntriesCount:
      POEM_CATALOG.filter((p) => p.categorySlug === 'y2026').length +
      PUBLICATION_CATALOG.filter((pub) => pub.year === '2026').length,
  },
  {
    databaseId: 101,
    name: '2018',
    slug: 'y2018',
    description: 'Κείμενα και ποιήματα της περιόδου 2018.',
    accentToken: 'terracotta',
    totalEntriesCount:
      POEM_CATALOG.filter((p) => p.categorySlug === 'y2018').length +
      PUBLICATION_CATALOG.filter((pub) => pub.year === '2018').length,
  },
  {
    databaseId: 102,
    name: '2017',
    slug: 'y2017',
    description: 'Ποιήματα και δημοσιεύσεις της περιόδου 2017.',
    accentToken: 'slate',
    totalEntriesCount:
      POEM_CATALOG.filter((p) => p.categorySlug === 'y2017').length +
      PUBLICATION_CATALOG.filter((pub) => pub.year === '2017').length,
  },
];

export const SEED_POSTS: PostDetail[] = PUBLICATION_CATALOG.map((pub, idx) => {
  const pubDate =
    pub.year === '2027'
      ? '2027-01-01T12:00:00Z'
      : pub.slug === 'fota-kamera-pame'
        ? '2017-09-14T19:30:00Z'
        : '2017-07-14T18:00:00Z';
  const cat =
    pub.year === '2027'
      ? { name: '2027', slug: 'y2027', accentToken: 'sage' as const }
      : { name: pub.year, slug: `y${pub.year}`, accentToken: 'slate' as const };
  return {
    databaseId: 201 + idx,
    slug: pub.slug,
    title: pub.title.el,
    date: pubDate,
    modified: pubDate,
    excerpt: pub.synopsis.el,
    readingTimeMins: pub.slug === 'fota-kamera-pame' ? 4 : 5,
    isFeatured: true,
    authorName: pub.author.el,
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [cat],
    content: pub.bodyHtml.el,
  };
});

export const SEED_POEMS: PoemDetail[] = POEM_CATALOG.map((poem, idx) => ({
  databaseId: 301 + idx,
  slug: poem.slug,
  title: poem.title.el,
  date:
    poem.year === '2026'
      ? '2026-03-01T19:00:00Z'
      : poem.year === '2018'
        ? '2018-04-12T22:45:00Z'
        : `2017-${String(Math.max(1, 13 - idx * 2)).padStart(2, '0')}-15T20:10:00Z`,
  modified:
    poem.year === '2026'
      ? '2026-03-01T19:00:00Z'
      : poem.year === '2018'
        ? '2018-04-12T22:45:00Z'
        : `2017-${String(Math.max(1, 13 - idx * 2)).padStart(2, '0')}-15T20:10:00Z`,
  epigraph: poem.epigraph?.el ?? null,
  compositionNote: poem.compositionNote.el,
  audioUrl: null,
  preserveWhitespace: true,
  isFeatured: idx < 3,
  authorName: 'Φώτιος Παστράκης',
  featuredImageUrl: null,
  featuredImageAlt: null,
  featuredImageCaption: null,
  categories: [
    {
      name: poem.category.el,
      slug: poem.categorySlug,
      accentToken: poem.year === '2026' ? 'ink' : poem.year === '2018' ? 'terracotta' : 'slate',
    },
  ],
  content: `<pre class="wp-block-verse">${poem.verse.el}</pre>`,
}));

function stripTagsToSummary(html: string, maxWords: number): string {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = text.split(' ');
  if (words.length <= maxWords) {
    return text;
  }
  return `${words.slice(0, maxWords).join(' ')}…`;
}

export function buildSeedEntries(): EntrySummary[] {
  const postSummaries: EntrySummary[] = SEED_POSTS.map((p) => ({
    databaseId: p.databaseId,
    slug: p.slug,
    title: p.title,
    uri: `/publications/${p.slug}`,
    entityType: 'post',
    date: p.date,
    summary: p.excerpt ?? stripTagsToSummary(p.content, 28),
    epigraph: null,
    compositionNote: null,
    audioUrl: null,
    readingTimeMins: p.readingTimeMins,
    isFeatured: p.isFeatured,
    featuredImageUrl: p.featuredImageUrl,
    featuredImageAlt: p.featuredImageAlt,
    categories: p.categories,
  }));

  const poemSummaries: EntrySummary[] = SEED_POEMS.map((poem) => ({
    databaseId: poem.databaseId,
    slug: poem.slug,
    title: poem.title,
    uri: `/poems/${poem.slug}`,
    entityType: 'poem',
    date: poem.date,
    summary: stripTagsToSummary(poem.content, 22),
    epigraph: poem.epigraph,
    compositionNote: poem.compositionNote,
    audioUrl: poem.audioUrl,
    readingTimeMins: null,
    isFeatured: poem.isFeatured,
    featuredImageUrl: poem.featuredImageUrl,
    featuredImageAlt: poem.featuredImageAlt,
    categories: poem.categories,
  }));

  return [...postSummaries, ...poemSummaries].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export const SEED_HOME_COPY = {
  heroHeadline: {
    el: '502 — Ποίηση, Δημοσιεύσεις & Arts & Crafts.',
    en: '502 — Poetry, Publications & Arts & Crafts.',
  },
  heroSubheadline: {
    el: 'Το αρχείο του Φ (Φώτιος Παστράκης) για στίχους, δημοσιεύσεις και ηχητικές/εικαστικές σπουδές.',
    en: 'Modular archive of Fotios Pastrakis for bilingual poetry, unabridged publications, chamber sound, and monochrome photography.',
  },
} as const;

export const SEED_HOME_PAGE: HomePageData = {
  pageId: 1,
  title: 'Αρχική',
  heroHeadline: SEED_HOME_COPY.heroHeadline.el,
  heroSubheadline: SEED_HOME_COPY.heroSubheadline.el,
  whatThisIs:
    '<p>502 is the modular archive of Φ (Fotios Pastrakis): raw Greek verse, unabridged publications, and acoustic/visual Arts & Crafts studies.</p>',
  howItStarted:
    '<p>Started in notebooks and dispatches from 2017–2018—bringing poems like Kerosene and Skylopnichtes alongside essays into one permanent orbital house.</p>',
  primaryCtaLabel: 'Είσοδος στα Ποιήματα',
  primaryCtaPath: '/poems',
  extraContent: null,
  curatedEntries: buildSeedEntries().filter((e) => e.isFeatured),
};

export const SEED_ABOUT_PAGE: AboutPageData = {
  pageId: 2,
  title: 'About Φ',
  leadStatement: 'The archive of Φ (Fotios Pastrakis)—dedicated to raw verse, unabridged publications, and Arts & Crafts.',
  content:
    '<p>Olon 502 preserves Fotios Pastrakis’s 2017–2027 poems and publications alongside chamber sound works and monochrome photography plates.</p><p>Designed as a quiet, enduring Jamstack publication powered by GFS Neohellenic typography and orbital geometry.</p>',
  colophonNote: 'Set in GFS Neohellenic. Published headlessly via Astro, WordPress & Cloudflare Workers.',
  featuredImageUrl: null,
  featuredImageAlt: null,
};

export const SEED_HOME_EN = {
  heroHeadline: SEED_HOME_COPY.heroHeadline.en,
  heroSubheadline: SEED_HOME_COPY.heroSubheadline.en,
} as const;

export const SEED_SITE_OVERVIEW: SiteOverview = {
  siteTitle: '502',
  siteTagline: 'Ποιήματα, Δημοσιεύσεις & Arts & Crafts',
  frontendUrl: 'http://localhost:4321',
  publishedPostsCount: SEED_POSTS.length,
  publishedPoemsCount: SEED_POEMS.length,
  source: 'seed',
};
