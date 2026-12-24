import { defineCollection, z } from 'astro:content';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWlonMdx } from './lib/wlon-mdx';

const baseSchema = z
  .object({
    type: z.enum(['about', 'poem', 'publication']),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    status: z.enum(['published', 'unpublished']),
    year: z.number().int().min(1900).max(2100).nullable(),
    authorEl: z.literal('Φώτιος Παστράκης'),
    authorEn: z.literal('Fotios Pastrakis'),
    externalUrlLabel: z.string().min(1).nullable(),
    externalUrl: z.string().url().nullable(),
    tags: z.array(z.string()),
    hasEnglishTranslation: z.boolean(),
    titleEl: z.string().min(1),
    titleEn: z.string().min(1).nullable(),
    descriptionEl: z.string().min(1).nullable(),
    descriptionEn: z.string().min(1).nullable(),
    bodyEl: z.string().min(1),
    bodyEn: z.string().min(1).nullable(),
  })
  .superRefine((val, ctx) => {
    if (Boolean(val.externalUrl) !== Boolean(val.externalUrlLabel)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'externalUrl and externalUrlLabel must either both be set or both be null.',
      });
    }
    if (val.hasEnglishTranslation && !val.bodyEn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'hasEnglishTranslation is true but bodyEn is empty.',
      });
    }
  });

function createWlonMdxLoader(collectionDir: 'about' | 'poems' | 'publications') {
  return {
    name: `wlon-${collectionDir}-mdx-loader`,
    load: async ({ store, parseData }: { store: any; parseData: any }) => {
      const rootDir = fileURLToPath(new URL('.', import.meta.url));
      const absDir = path.join(rootDir, 'content', collectionDir);
      store.clear();
      let entries: string[] = [];
      try {
        entries = await fs.readdir(absDir);
      } catch {
        return;
      }
      for (const fileName of entries.sort()) {
        if (!fileName.endsWith('.mdx')) continue;
        const absFile = path.join(absDir, fileName);
        const raw = await fs.readFile(absFile, 'utf8');
        const parsed = parseWlonMdx(raw);
        const data = await parseData({
          id: parsed.slug,
          data: parsed,
          filePath: path.posix.join('src/content', collectionDir, fileName),
        });
        store.set({
          id: parsed.slug,
          data,
          body: parsed.bodyEl,
          filePath: path.posix.join('src/content', collectionDir, fileName),
        });
      }
    },
  };
}

export const collections = {
  about: defineCollection({
    loader: createWlonMdxLoader('about'),
    schema: baseSchema,
  }),
  poems: defineCollection({
    loader: createWlonMdxLoader('poems'),
    schema: baseSchema,
  }),
  publications: defineCollection({
    loader: createWlonMdxLoader('publications'),
    schema: baseSchema,
  }),
};
