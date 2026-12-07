import { mirrorMediaInHtml, mirrorMediaUrl } from './media-mirror';
import {
  buildSeedEntries,
  SEED_ABOUT_PAGE,
  SEED_CATEGORIES,
  SEED_HOME_PAGE,
  SEED_POEMS,
  SEED_POSTS,
  SEED_SITE_OVERVIEW,
} from './seed';
import {
  AboutPageSchema,
  AccentTokenSchema,
  CategoryDetailSchema,
  DraftPreviewSchema,
  EntrySummarySchema,
  HomePageSchema,
  PoemDetailSchema,
  PostDetailSchema,
  SiteOverviewSchema,
  type AboutPageData,
  type CategoryDetail,
  type CategorySummary,
  type DraftPreviewData,
  type EntrySummary,
  type HomePageData,
  type PoemDetail,
  type PostDetail,
  type SiteOverview,
} from './types';

function readEnv(key: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (process.env[key] ?? metaEnv?.[key] ?? '').trim();
}

function getGraphQLEndpoint(): string {
  return readEnv('WP_GRAPHQL_URL') || 'http://localhost:8080/graphql';
}

function isSeedForced(): boolean {
  return readEnv('WP_FORCE_SEED').toLowerCase() === 'true';
}

let wpReachabilityPromise: Promise<boolean> | null = null;
let loggedFallbackNotice = false;

async function isWordPressReachable(): Promise<boolean> {
  if (isSeedForced()) {
    return false;
  }
  if (wpReachabilityPromise) {
    return wpReachabilityPromise;
  }

  const endpoint = getGraphQLEndpoint();
  const isLocal = endpoint.includes('localhost') || endpoint.includes('127.0.0.1');
  const timeoutMs = isLocal ? 2_200 : 8_000;

  wpReachabilityPromise = (async (): Promise<boolean> => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '{ __typename }' }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data?: { __typename?: string } };
      return Boolean(json?.data?.__typename);
    } catch {
      if (!loggedFallbackNotice) {
        loggedFallbackNotice = true;
        console.info(
          `[cms-502] WPGraphQL unavailable at ${endpoint} — building with local Seed Studio dataset.`,
        );
      }
      return false;
    }
  })();

  return wpReachabilityPromise;
}

async function fetchGraphQL<TData>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<TData> {
  const endpoint = getGraphQLEndpoint();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    throw new Error(`WPGraphQL HTTP ${res.status} from ${endpoint}`);
  }

  const payload = (await res.json()) as {
    data?: TData;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors.map((e) => e.message).join('; '));
  }

  if (!payload.data) {
    throw new Error('WPGraphQL returned empty data payload.');
  }

  return payload.data;
}

function mapRawCategories(
  nodes: Array<{
    name?: string | null;
    slug?: string | null;
    accentToken?: string | null;
    categoryFields?: { accentToken?: string | null } | null;
  }> | null | undefined,
): CategorySummary[] {
  if (!Array.isArray(nodes)) {
    return [];
  }
  return nodes
    .filter((n) => Boolean(n?.name && n?.slug))
    .map((n) => ({
      name: String(n.name),
      slug: String(n.slug),
      accentToken: AccentTokenSchema.parse(n.accentToken ?? n.categoryFields?.accentToken ?? 'neutral'),
    }));
}

function cleanExcerptHtml(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return text || null;
}

async function mirrorEntrySummary(entry: EntrySummary): Promise<EntrySummary> {
  const [featuredImageUrl, audioUrl] = await Promise.all([
    mirrorMediaUrl(entry.featuredImageUrl),
    mirrorMediaUrl(entry.audioUrl),
  ]);
  return EntrySummarySchema.parse({
    ...entry,
    featuredImageUrl,
    audioUrl,
  });
}

// ============================================================================
// Public Data Loaders (Auto-switching between Live WPGraphQL & Seed Fallback)
// ============================================================================

export async function getSiteOverview(): Promise<SiteOverview> {
  if (!(await isWordPressReachable())) {
    return SEED_SITE_OVERVIEW;
  }

  const data = await fetchGraphQL<{
    cms502SiteOverview: {
      siteTitle: string | null;
      siteTagline: string | null;
      frontendUrl: string | null;
      publishedPostsCount: number;
      publishedPoemsCount: number;
    } | null;
  }>(`
    query GetSiteOverview {
      cms502SiteOverview {
        siteTitle
        siteTagline
        frontendUrl
        publishedPostsCount
        publishedPoemsCount
      }
    }
  `);

  if (!data.cms502SiteOverview) {
    return SEED_SITE_OVERVIEW;
  }

  return SiteOverviewSchema.parse({
    siteTitle: data.cms502SiteOverview.siteTitle || '502',
    siteTagline: data.cms502SiteOverview.siteTagline || 'Posts & Poems',
    frontendUrl: data.cms502SiteOverview.frontendUrl,
    publishedPostsCount: data.cms502SiteOverview.publishedPostsCount ?? 0,
    publishedPoemsCount: data.cms502SiteOverview.publishedPoemsCount ?? 0,
    source: 'wordpress',
  });
}

export async function getAllPosts(): Promise<PostDetail[]> {
  if (!(await isWordPressReachable())) {
    return SEED_POSTS;
  }

  type RawPostNode = {
    databaseId: number;
    slug: string;
    title: string | null;
    date: string;
    modified: string | null;
    excerpt: string | null;
    content: string | null;
    postFields?: { readingTimeMins?: number | null; isFeatured?: boolean | null } | null;
    author?: { node?: { name?: string | null } | null } | null;
    featuredImage?: {
      node?: { sourceUrl?: string | null; altText?: string | null; caption?: string | null } | null;
    } | null;
    categories?: {
      nodes?: Array<{ name?: string | null; slug?: string | null; categoryFields?: { accentToken?: string | null } | null }>;
    } | null;
  };

  const data = await fetchGraphQL<{ posts: { nodes: RawPostNode[] } }>(`
    query GetAllPostsFull {
      posts(first: 100, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
        nodes {
          databaseId
          slug
          title
          date
          modified
          excerpt
          content
          postFields {
            readingTimeMins
            isFeatured
          }
          author {
            node {
              name
            }
          }
          featuredImage {
            node {
              sourceUrl
              altText
              caption
            }
          }
          categories {
            nodes {
              name
              slug
              categoryFields {
                accentToken
              }
            }
          }
        }
      }
    }
  `);

  const nodes = data.posts?.nodes ?? [];
  return Promise.all(
    nodes.map(async (node) => {
      const [featuredImageUrl, mirroredContent] = await Promise.all([
        mirrorMediaUrl(node.featuredImage?.node?.sourceUrl ?? null),
        mirrorMediaInHtml(node.content ?? ''),
      ]);

      return PostDetailSchema.parse({
        databaseId: node.databaseId,
        slug: node.slug,
        title: node.title || 'Untitled Post',
        date: node.date,
        modified: node.modified,
        excerpt: cleanExcerptHtml(node.excerpt),
        content: mirroredContent,
        readingTimeMins: Math.max(1, node.postFields?.readingTimeMins ?? 1),
        isFeatured: Boolean(node.postFields?.isFeatured),
        authorName: node.author?.node?.name ?? null,
        featuredImageUrl,
        featuredImageAlt: node.featuredImage?.node?.altText ?? null,
        featuredImageCaption: cleanExcerptHtml(node.featuredImage?.node?.caption),
        categories: mapRawCategories(node.categories?.nodes),
      });
    }),
  );
}

export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  const all = await getAllPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getAllPoems(): Promise<PoemDetail[]> {
  if (!(await isWordPressReachable())) {
    return SEED_POEMS;
  }

  type RawPoemNode = {
    databaseId: number;
    slug: string;
    title: string | null;
    date: string;
    modified: string | null;
    content: string | null;
    poemFields?: {
      epigraph?: string | null;
      compositionNote?: string | null;
      audioUrl?: string | null;
      preserveWhitespace?: boolean | null;
      isFeatured?: boolean | null;
    } | null;
    author?: { node?: { name?: string | null } | null } | null;
    featuredImage?: {
      node?: { sourceUrl?: string | null; altText?: string | null; caption?: string | null } | null;
    } | null;
    categories?: {
      nodes?: Array<{ name?: string | null; slug?: string | null; categoryFields?: { accentToken?: string | null } | null }>;
    } | null;
  };

  const data = await fetchGraphQL<{ poems: { nodes: RawPoemNode[] } }>(`
    query GetAllPoemsFull {
      poems(first: 100, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
        nodes {
          databaseId
          slug
          title
          date
          modified
          content
          poemFields {
            epigraph
            compositionNote
            audioUrl
            preserveWhitespace
            isFeatured
          }
          author {
            node {
              name
            }
          }
          featuredImage {
            node {
              sourceUrl
              altText
              caption
            }
          }
          categories {
            nodes {
              name
              slug
              categoryFields {
                accentToken
              }
            }
          }
        }
      }
    }
  `);

  const nodes = data.poems?.nodes ?? [];
  return Promise.all(
    nodes.map(async (node) => {
      const [featuredImageUrl, audioUrl, mirroredContent] = await Promise.all([
        mirrorMediaUrl(node.featuredImage?.node?.sourceUrl ?? null),
        mirrorMediaUrl(node.poemFields?.audioUrl ?? null),
        mirrorMediaInHtml(node.content ?? ''),
      ]);

      return PoemDetailSchema.parse({
        databaseId: node.databaseId,
        slug: node.slug,
        title: node.title || 'Untitled Poem',
        date: node.date,
        modified: node.modified,
        content: mirroredContent,
        epigraph: node.poemFields?.epigraph || null,
        compositionNote: node.poemFields?.compositionNote || null,
        audioUrl,
        preserveWhitespace: node.poemFields?.preserveWhitespace ?? true,
        isFeatured: Boolean(node.poemFields?.isFeatured),
        authorName: node.author?.node?.name ?? null,
        featuredImageUrl,
        featuredImageAlt: node.featuredImage?.node?.altText ?? null,
        featuredImageCaption: cleanExcerptHtml(node.featuredImage?.node?.caption),
        categories: mapRawCategories(node.categories?.nodes),
      });
    }),
  );
}

export async function getPoemBySlug(slug: string): Promise<PoemDetail | null> {
  const all = await getAllPoems();
  return all.find((poem) => poem.slug === slug) ?? null;
}

export async function getAllCategories(): Promise<CategoryDetail[]> {
  if (!(await isWordPressReachable())) {
    return SEED_CATEGORIES;
  }

  const data = await fetchGraphQL<{
    categories: {
      nodes: Array<{
        databaseId: number;
        name: string;
        slug: string;
        description: string | null;
        categoryFields?: { accentToken?: string | null; totalEntriesCount?: number | null } | null;
      }>;
    };
  }>(`
    query GetCategories {
      categories(first: 50, where: { hideEmpty: false }) {
        nodes {
          databaseId
          name
          slug
          description
          categoryFields {
            accentToken
            totalEntriesCount
          }
        }
      }
    }
  `);

  const nodes = data.categories?.nodes ?? [];
  return nodes
    .filter((cat) => cat.slug !== 'uncategorized' || (cat.categoryFields?.totalEntriesCount ?? 0) > 0)
    .map((cat) =>
      CategoryDetailSchema.parse({
        databaseId: cat.databaseId,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || null,
        accentToken: cat.categoryFields?.accentToken ?? 'neutral',
        totalEntriesCount: cat.categoryFields?.totalEntriesCount ?? 0,
      }),
    );
}

export async function getCategoryBySlug(slug: string): Promise<CategoryDetail | null> {
  const categories = await getAllCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function getUnifiedEntries(options?: {
  entityType?: 'post' | 'poem' | 'all';
  categorySlug?: string;
  limit?: number;
}): Promise<EntrySummary[]> {
  const limit = options?.limit ?? 50;
  const entityType = options?.entityType ?? 'all';
  const categorySlug = options?.categorySlug;

  if (!(await isWordPressReachable())) {
    return buildSeedEntries()
      .filter((e) => (entityType === 'all' ? true : e.entityType === entityType))
      .filter((e) => (categorySlug ? e.categories.some((c) => c.slug === categorySlug) : true))
      .slice(0, limit);
  }

  const data = await fetchGraphQL<{ cms502Entries: EntrySummary[] }>(
    `
      query GetUnifiedEntries($first: Int, $entityType: String, $categorySlug: String) {
        cms502Entries(first: $first, entityType: $entityType, categorySlug: $categorySlug) {
          databaseId
          slug
          title
          uri
          entityType
          date
          summary
          epigraph
          compositionNote
          audioUrl
          readingTimeMins
          isFeatured
          featuredImageUrl
          featuredImageAlt
          categories {
            name
            slug
            accentToken
          }
        }
      }
    `,
    {
      first: limit,
      entityType: entityType === 'all' ? null : entityType,
      categorySlug: categorySlug ?? null,
    },
  );

  const rawEntries = data.cms502Entries ?? [];
  return Promise.all(rawEntries.map(mirrorEntrySummary));
}

export async function getHomePage(): Promise<HomePageData> {
  if (!(await isWordPressReachable())) {
    return SEED_HOME_PAGE;
  }

  const data = await fetchGraphQL<{ cms502HomePage: HomePageData | null }>(`
    query GetHomePage {
      cms502HomePage {
        pageId
        title
        heroHeadline
        heroSubheadline
        whatThisIs
        howItStarted
        primaryCtaLabel
        primaryCtaPath
        extraContent
        curatedEntries {
          databaseId
          slug
          title
          uri
          entityType
          date
          summary
          epigraph
          compositionNote
          audioUrl
          readingTimeMins
          isFeatured
          featuredImageUrl
          featuredImageAlt
          categories {
            name
            slug
            accentToken
          }
        }
      }
    }
  `);

  if (!data.cms502HomePage) {
    return SEED_HOME_PAGE;
  }

  const [whatThisIs, howItStarted, extraContent, curatedEntries] = await Promise.all([
    mirrorMediaInHtml(data.cms502HomePage.whatThisIs),
    mirrorMediaInHtml(data.cms502HomePage.howItStarted),
    mirrorMediaInHtml(data.cms502HomePage.extraContent),
    Promise.all((data.cms502HomePage.curatedEntries ?? []).map(mirrorEntrySummary)),
  ]);

  return HomePageSchema.parse({
    ...data.cms502HomePage,
    whatThisIs: whatThisIs || null,
    howItStarted: howItStarted || null,
    extraContent: extraContent || null,
    curatedEntries,
  });
}

export async function getAboutPage(): Promise<AboutPageData> {
  if (!(await isWordPressReachable())) {
    return SEED_ABOUT_PAGE;
  }

  const data = await fetchGraphQL<{ cms502AboutPage: AboutPageData | null }>(`
    query GetAboutPage {
      cms502AboutPage {
        pageId
        title
        leadStatement
        content
        colophonNote
        featuredImageUrl
        featuredImageAlt
      }
    }
  `);

  if (!data.cms502AboutPage) {
    return SEED_ABOUT_PAGE;
  }

  const [featuredImageUrl, mirroredContent] = await Promise.all([
    mirrorMediaUrl(data.cms502AboutPage.featuredImageUrl),
    mirrorMediaInHtml(data.cms502AboutPage.content),
  ]);

  return AboutPageSchema.parse({
    ...data.cms502AboutPage,
    featuredImageUrl,
    content: mirroredContent,
  });
}

export async function getDraftPreview(id: number, token: string): Promise<DraftPreviewData | null> {
  const data = await fetchGraphQL<{ cms502DraftPreview: DraftPreviewData | null }>(
    `
      query GetDraftPreview($id: Int!, $token: String!) {
        cms502DraftPreview(id: $id, token: $token) {
          databaseId
          entityType
          status
          hasAutosaveOverlay
          slug
          title
          date
          modified
          excerpt
          content
          featuredImageUrl
          featuredImageAlt
          readingTimeMins
          epigraph
          compositionNote
          audioUrl
          preserveWhitespace
          heroHeadline
          heroSubheadline
          whatThisIs
          howItStarted
          primaryCtaLabel
          primaryCtaPath
          leadStatement
          colophonNote
          categories {
            name
            slug
            accentToken
          }
        }
      }
    `,
    { id, token },
  );

  return data.cms502DraftPreview ? DraftPreviewSchema.parse(data.cms502DraftPreview) : null;
}
