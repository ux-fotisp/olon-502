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
 * Used automatically during local UX design & static builds whenever the local
 * WordPress container (`http://localhost:8080/graphql`) is not running.
 * Mirrors the exact WPGraphQL shapes of `cms-502-core`.
 */

export const SEED_CATEGORIES: CategoryDetail[] = [
  {
    databaseId: 101,
    name: 'Origins',
    slug: 'origins',
    description: 'Beginnings, early drafts, and the quiet places where projects take shape.',
    accentToken: 'terracotta',
    totalEntriesCount: 2,
  },
  {
    databaseId: 102,
    name: 'Reflections',
    slug: 'reflections',
    description: 'Short essays and unhurried observations on craft, memory, and attention.',
    accentToken: 'sage',
    totalEntriesCount: 2,
  },
  {
    databaseId: 103,
    name: 'Night Notes',
    slug: 'night-notes',
    description: 'Late-hour stanzas, city rain, and rooms after midnight.',
    accentToken: 'slate',
    totalEntriesCount: 2,
  },
  {
    databaseId: 104,
    name: 'Fragments',
    slug: 'fragments',
    description: 'Brief lines kept whole rather than stretched into arguments.',
    accentToken: 'ink',
    totalEntriesCount: 1,
  },
];

export const SEED_POSTS: PostDetail[] = [
  {
    databaseId: 201,
    slug: 'on-keeping-a-small-notebook',
    title: 'On Keeping a Small Notebook',
    date: '2026-12-04T19:30:00Z',
    modified: '2026-12-04T19:30:00Z',
    excerpt: 'Why the smallest pages often rescue the thoughts we would otherwise edit away before they breathe.',
    readingTimeMins: 3,
    isFeatured: true,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Reflections', slug: 'reflections', accentToken: 'sage' },
    ],
    content: `
      <p>A large blank page asks for a thesis. A pocket notebook asks only for three honest sentences while waiting on a cold platform for the last train home.</p>
      <p>Most of what eventually becomes an essay or a poem begins as something embarrassingly small: an overheard remark outside a bakery, the specific amber of sodium lamps against wet limestone, or a question you are not yet ready to answer in public.</p>
      <blockquote><p>Keeping the container modest lowers the threshold to begin. You are not writing a book; you are only saving a Tuesday from disappearing.</p></blockquote>
      <h2>The Discipline of Leaving Margins</h2>
      <p>When we moved these pages onto the web as 502, the goal was to preserve that same margin. Prose belongs in one room, given a steady measure and unhurried paragraphs; poetry belongs in another, where a line break is treated as structure rather than an accident of screen width.</p>
      <p>Read slowly, or skip ahead to <a href="/poems/room-502-after-rain">Room 502, After Rain</a>—both rooms share the same roof.</p>
    `,
  },
  {
    databaseId: 202,
    slug: 'architecture-of-quiet-websites',
    title: 'The Architecture of Quiet Websites',
    date: '2026-11-26T17:15:00Z',
    modified: '2026-11-26T17:15:00Z',
    excerpt: 'Notes on stripping a publication down to static HTML, enduring typography, and words that load before a breath finishes.',
    readingTimeMins: 4,
    isFeatured: true,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Origins', slug: 'origins', accentToken: 'terracotta' },
    ],
    content: `
      <p>Most websites announce their machinery before they offer you a sentence. Popovers rise from the floor, analytics beacons negotiate in the background, and layout shifts nudge the paragraph out from under your thumb.</p>
      <p>A literary publication needs very little machinery at the moment of reading. The editing desk can stay private—tucked away behind a headless writing studio—while the published page arrives as pure, pre-rendered paper.</p>
      <hr class="wp-block-separator" />
      <p>When a page costs almost nothing to keep online, it gains patience. It does not need to chase traffic to pay its rent; it can simply wait十年—ten years or ten months—for the reader who was looking for that exact paragraph.</p>
    `,
  },
  {
    databaseId: 203,
    slug: 'letters-never-mailed-in-november',
    title: 'Letters Never Mailed in November',
    date: '2026-11-14T21:00:00Z',
    modified: '2026-11-14T21:00:00Z',
    excerpt: 'On the difference between writing to persuade and writing to remember how a season actually felt.',
    readingTimeMins: 2,
    isFeatured: false,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Reflections', slug: 'reflections', accentToken: 'sage' },
    ],
    content: `
      <p>Every autumn leaves behind two or three unsent drafts folded inside coat pockets or buried in plain-text folders. Rereading them in December reveals something curious: the parts meant to sound clever age fastest, while the plain descriptions of weather hold their warmth.</p>
      <p>Perhaps that is all an archive needs to be—a place where plain descriptions are allowed to stay.</p>
    `,
  },
];

export const SEED_POEMS: PoemDetail[] = [
  {
    databaseId: 301,
    slug: 'room-502-after-rain',
    title: 'Room 502, After Rain',
    date: '2026-12-06T22:45:00Z',
    modified: '2026-12-06T22:45:00Z',
    epigraph: 'For the quiet hour before midnight',
    compositionNote: 'Winter 2026',
    audioUrl: null,
    preserveWhitespace: true,
    isFeatured: true,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Night Notes', slug: 'night-notes', accentToken: 'slate' },
    ],
    content: `<pre class="wp-block-verse">The radiator clicks twice before speaking.
Outside, streetlamps rinse their amber
in the shallow mirror of the avenue.

We left the window cracked an inch
for the smell of wet limestone
and a train too distant to name.

Nothing urgent survived the downpour—
only two cups cooling on the sill
and a pencil resting in the crease of page five.</pre>`,
  },
  {
    databaseId: 302,
    slug: 'inventory-of-a-borrowed-desk',
    title: 'Inventory of a Borrowed Desk',
    date: '2026-11-29T20:10:00Z',
    modified: '2026-11-29T20:10:00Z',
    epigraph: null,
    compositionNote: 'Athens, November 2026',
    audioUrl: null,
    preserveWhitespace: true,
    isFeatured: true,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Origins', slug: 'origins', accentToken: 'terracotta' },
    ],
    content: `<pre class="wp-block-verse">One brass lamp with a linen shade,
a ring of cedar where a glass once stood,
three keys that open no door in this city.

    Learn the grain of the wood first;
    the nouns will arrive when they trust the room.

By dusk the harbor wind turns the calendar
back to a month nobody underlined.</pre>`,
  },
  {
    databaseId: 303,
    slug: 'short-psalm-for-slow-mornings',
    title: 'Short Psalm for Slow Mornings',
    date: '2026-11-19T08:20:00Z',
    modified: '2026-11-19T08:20:00Z',
    epigraph: 'After first light',
    compositionNote: 'Autumn 2026',
    audioUrl: null,
    preserveWhitespace: true,
    isFeatured: false,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Fragments', slug: 'fragments', accentToken: 'ink' },
    ],
    content: `<pre class="wp-block-verse">Let the kettle take its full four minutes.
Let the sparrows finish their argument in the fig tree
before you ask the day what it intends to cost.</pre>`,
  },
  {
    databaseId: 304,
    slug: 'harbor-ferry-at-dusk',
    title: 'Harbor Ferry at Dusk',
    date: '2026-11-08T18:50:00Z',
    modified: '2026-11-08T18:50:00Z',
    epigraph: null,
    compositionNote: 'Piraeus, 2026',
    audioUrl: null,
    preserveWhitespace: true,
    isFeatured: false,
    authorName: '502 Editorial',
    featuredImageUrl: null,
    featuredImageAlt: null,
    featuredImageCaption: null,
    categories: [
      { name: 'Night Notes', slug: 'night-notes', accentToken: 'slate' },
    ],
    content: `<pre class="wp-block-verse">Rope paid out in heavy coils,
diesel hum beneath our heels,
and the headland folding its chalk cliffs
into a single brushstroke of slate.

Every departure looks dramatic from the pier;
on deck, people only button their coats
and face the wind they paid to meet.</pre>`,
  },
];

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
    uri: `/posts/${p.slug}`,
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

export const SEED_HOME_PAGE: HomePageData = {
  pageId: 1,
  title: 'Home',
  heroHeadline: '502 — Words kept quiet until they are ready.',
  heroSubheadline: 'An intimate journal of short essays, reflections, and poetry.',
  whatThisIs:
    '<p>502 is a minimalist publication stripped down to two essentials: prose posts and poems. No noisy feeds, no popovers—just deliberate writing given steady typography and room to breathe.</p>',
  howItStarted:
    '<p>It started with scattered notes, margins in pocket notebooks, and late-evening lines that needed an unhurried, permanent home on the web.</p>',
  primaryCtaLabel: 'Enter the Poetry Room',
  primaryCtaPath: '/poems',
  extraContent: null,
  curatedEntries: buildSeedEntries().filter((e) => e.isFeatured),
};

export const SEED_ABOUT_PAGE: AboutPageData = {
  pageId: 2,
  title: 'About',
  leadStatement: 'A small room on the internet dedicated to honest prose and unhurried verse.',
  content:
    '<p>502 was built as a calm alternative to ephemeral timelines—pairing a distraction-free WordPress writing studio with pre-rendered Jamstack pages that cost virtually nothing to preserve.</p><p>This About page is wired to structured backend slots and ready for its custom visual layout in our upcoming design pass.</p>',
  colophonNote: 'Set in editorial serif & clean sans. Published headlessly via WordPress & Netlify.',
  featuredImageUrl: null,
  featuredImageAlt: null,
};

export const SEED_SITE_OVERVIEW: SiteOverview = {
  siteTitle: '502',
  siteTagline: 'Posts & Poems',
  frontendUrl: 'http://localhost:4321',
  publishedPostsCount: SEED_POSTS.length,
  publishedPoemsCount: SEED_POEMS.length,
  source: 'seed',
};
