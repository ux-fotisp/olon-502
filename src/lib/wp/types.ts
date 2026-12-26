import { z } from 'zod';
import { ACCENT_TOKENS, type AccentToken } from '../../types/design-tokens';

export type { AccentToken };

export const AccentTokenSchema = z
  .enum(ACCENT_TOKENS)
  .catch('neutral');

export const CategorySummarySchema = z.object({
  name: z.string(),
  slug: z.string(),
  accentToken: AccentTokenSchema.default('neutral'),
});

export type CategorySummary = z.infer<typeof CategorySummarySchema>;

export const CategoryDetailSchema = z.object({
  databaseId: z.number(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().default(null),
  accentToken: AccentTokenSchema.default('neutral'),
  totalEntriesCount: z.number().default(0),
});

export type CategoryDetail = z.infer<typeof CategoryDetailSchema>;

export const EntrySummarySchema = z.object({
  databaseId: z.number(),
  slug: z.string(),
  title: z.string(),
  uri: z.string(),
  entityType: z.enum(['post', 'poem']),
  date: z.string(),
  summary: z.string().nullable().default(null),
  epigraph: z.string().nullable().default(null),
  compositionNote: z.string().nullable().default(null),
  audioUrl: z.string().nullable().default(null),
  readingTimeMins: z.number().nullable().default(null),
  isFeatured: z.boolean().default(false),
  featuredImageUrl: z.string().nullable().default(null),
  featuredImageAlt: z.string().nullable().default(null),
  categories: z.array(CategorySummarySchema).default([]),
});

export type EntrySummary = z.infer<typeof EntrySummarySchema>;

export const PostDetailSchema = z.object({
  databaseId: z.number(),
  slug: z.string(),
  title: z.string(),
  date: z.string(),
  modified: z.string().nullable().default(null),
  excerpt: z.string().nullable().default(null),
  content: z.string(),
  readingTimeMins: z.number().default(1),
  isFeatured: z.boolean().default(false),
  authorName: z.string().nullable().default(null),
  featuredImageUrl: z.string().nullable().default(null),
  featuredImageAlt: z.string().nullable().default(null),
  featuredImageCaption: z.string().nullable().default(null),
  categories: z.array(CategorySummarySchema).default([]),
});

export type PostDetail = z.infer<typeof PostDetailSchema>;

export const PoemDetailSchema = z.object({
  databaseId: z.number(),
  slug: z.string(),
  title: z.string(),
  date: z.string(),
  modified: z.string().nullable().default(null),
  content: z.string(),
  epigraph: z.string().nullable().default(null),
  compositionNote: z.string().nullable().default(null),
  audioUrl: z.string().nullable().default(null),
  preserveWhitespace: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  authorName: z.string().nullable().default(null),
  featuredImageUrl: z.string().nullable().default(null),
  featuredImageAlt: z.string().nullable().default(null),
  featuredImageCaption: z.string().nullable().default(null),
  categories: z.array(CategorySummarySchema).default([]),
});

export type PoemDetail = z.infer<typeof PoemDetailSchema>;

export const HomePageSchema = z.object({
  pageId: z.number(),
  title: z.string(),
  heroHeadline: z.string(),
  heroSubheadline: z.string().nullable().default(null),
  whatThisIs: z.string().nullable().default(null),
  howItStarted: z.string().nullable().default(null),
  primaryCtaLabel: z.string().nullable().default(null),
  primaryCtaPath: z.string().nullable().default(null),
  extraContent: z.string().nullable().default(null),
  curatedEntries: z.array(EntrySummarySchema).default([]),
});

export type HomePageData = z.infer<typeof HomePageSchema>;

export const AboutPageSchema = z.object({
  pageId: z.number(),
  title: z.string(),
  leadStatement: z.string().nullable().default(null),
  content: z.string(),
  colophonNote: z.string().nullable().default(null),
  featuredImageUrl: z.string().nullable().default(null),
  featuredImageAlt: z.string().nullable().default(null),
});

export type AboutPageData = z.infer<typeof AboutPageSchema>;

export const SiteOverviewSchema = z.object({
  siteTitle: z.string(),
  siteTagline: z.string(),
  frontendUrl: z.string().nullable().default(null),
  publishedPostsCount: z.number(),
  publishedPoemsCount: z.number(),
  source: z.enum(['wordpress', 'seed']),
});

export type SiteOverview = z.infer<typeof SiteOverviewSchema>;

export const DraftPreviewSchema = z.object({
  databaseId: z.number(),
  entityType: z.enum(['post', 'poem', 'home', 'about', 'page']),
  status: z.string(),
  hasAutosaveOverlay: z.boolean().default(false),
  slug: z.string().nullable().default(null),
  title: z.string().nullable().default(null),
  date: z.string().nullable().default(null),
  modified: z.string().nullable().default(null),
  excerpt: z.string().nullable().default(null),
  content: z.string().nullable().default(null),
  featuredImageUrl: z.string().nullable().default(null),
  featuredImageAlt: z.string().nullable().default(null),
  readingTimeMins: z.number().nullable().default(null),
  epigraph: z.string().nullable().default(null),
  compositionNote: z.string().nullable().default(null),
  audioUrl: z.string().nullable().default(null),
  preserveWhitespace: z.boolean().nullable().default(true),
  heroHeadline: z.string().nullable().default(null),
  heroSubheadline: z.string().nullable().default(null),
  whatThisIs: z.string().nullable().default(null),
  howItStarted: z.string().nullable().default(null),
  primaryCtaLabel: z.string().nullable().default(null),
  primaryCtaPath: z.string().nullable().default(null),
  leadStatement: z.string().nullable().default(null),
  colophonNote: z.string().nullable().default(null),
  categories: z.array(CategorySummarySchema).default([]),
});

export type DraftPreviewData = z.infer<typeof DraftPreviewSchema>;
