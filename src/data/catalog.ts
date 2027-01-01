import { parseWlonMdx, type WlonMdxRecord } from '../lib/wlon-mdx';
import { ABOUT_PAGE_META, ABOUT_SEO_META, DOUBLE_DIAMOND_PHASES } from './about-double-diamond';
import { ORIGIN_ROOM_SUBPAGES } from './origin-rooms';
import { symbolIndexFromSlug } from './orbital-symbols';
import sipnoSnapshot from './sipno-500px-snapshot.json' with { type: 'json' };

export type Locale = 'el' | 'en';

export const CANONICAL_AUTHOR = {
  el: 'Φώτιος Παστράκης',
  en: 'Fotios Pastrakis',
} as const;

export interface BilingualText {
  el: string;
  en: string;
}

export interface PoemCatalogItem {
  slug: string;
  uri: string;
  year: string;
  symbolIndex: number;
  hasEnglishTranslation?: boolean;
  tags: string[];
  description: BilingualText;
  title: BilingualText;
  epigraph: BilingualText | null;
  compositionNote: BilingualText;
  category: BilingualText;
  categorySlug: string;
  verse: BilingualText;
  externalUrl?: string;
  externalLabel?: BilingualText;
  relatedMusicSlugs: string[];
  relatedPublicationSlugs: string[];
  relatedPhotoSlugs: string[];
}

export interface PublicationCatalogItem {
  slug: string;
  uri: string;
  year: string;
  kind: 'monograph' | 'chapbook' | 'edition';
  kindLabel: BilingualText;
  author: BilingualText;
  edition: BilingualText;
  publisher: BilingualText;
  symbolIndex: number;
  hasEnglishTranslation: boolean;
  tags: string[];
  description: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  synopsis: BilingualText;
  editorialNotes: BilingualText;
  bodyHtml: BilingualText;
  contents: { el: string[]; en: string[] };
  relatedPoemSlugs: string[];
  relatedMusicSlugs: string[];
  relatedPhotoSlugs: string[];
}

export interface MusicWorkItem {
  slug: string;
  uri: string;
  year: string;
  duration: string;
  symbolIndex: number;
  frequenciesHz: number[];
  title: BilingualText;
  instrumentation: BilingualText;
  movements: { el: string[]; en: string[] };
  notes: BilingualText;
  relatedPoemSlugs: string[];
  relatedPublicationSlugs: string[];
  relatedPhotoSlugs: string[];
}

export interface PhotographyWorkItem {
  slug: string;
  uri: string;
  year: string;
  imageUrl: string;
  width: number;
  height: number;
  symbolIndex: number;
  title: BilingualText;
  location: BilingualText;
  medium: BilingualText;
  cameraSpec: string;
  plateNote: BilingualText;
  relatedPoemSlugs: string[];
  relatedMusicSlugs: string[];
  relatedPublicationSlugs: string[];
}

export interface EssayCatalogItem {
  slug: string;
  uri: string;
  year: string;
  readingTimeMins: number;
  symbolIndex: number;
  author: BilingualText;
  title: BilingualText;
  excerpt: BilingualText;
  category: BilingualText;
  body: BilingualText;
  bodyHtml: BilingualText;
}

export type SearchObjectType =
  | 'POEM'
  | 'PUBLICATION'
  | 'MUSIC_WORK'
  | 'PHOTOGRAPHY_WORK'
  | 'OTHER_CRAFT'
  | 'ABOUT';

export interface OtherCraftWorkItem {
  slug: string;
  uri: string;
  year: string;
  symbolIndex: number;
  title: BilingualText;
  medium: BilingualText;
  notes: BilingualText;
  relatedPoemSlugs: string[];
  relatedPublicationSlugs: string[];
}

export interface UnifiedSearchEntry {
  id: string;
  slug: string;
  uri: string;
  objectType: SearchObjectType;
  year: string;
  symbolIndex: number;
  el: {
    title: string;
    subtitle: string;
    body: string;
    tags: string[];
  };
  en: {
    title: string;
    subtitle: string;
    body: string;
    tags: string[];
  };
}

// ============================================================================
// Astro 5 Content Collections Hydration (`src/content/{poems,publications}/*.mdx`)
// Only entries with `status === 'published'` are exposed publicly.
// ============================================================================

const rawPoemFiles = import.meta.glob('../content/poems/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const rawPubFiles = import.meta.glob('../content/publications/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMarkdown(line: string): string {
  let escaped = escapeHtml(line);
  escaped = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  escaped = escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return escaped;
}

function convertPublicationProseToHtml(markdown: string): string {
  const blocks = markdown
    .trim()
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return '';

      // Bold subheading (`**"..."**`)
      if (lines.length === 1 && /^\*\*[^*]+\*\*$/.test(lines[0])) {
        const inner = escapeHtml(lines[0].slice(2, -2));
        return `<h4>${inner}</h4>`;
      }

      // Italicized verse blockquote (`*line*`)
      if (lines.every((l) => /^\*[^*]+\*$/.test(l))) {
        const verseHtml = lines.map((l) => escapeHtml(l.slice(1, -1))).join('<br>');
        return `<blockquote><p><em>${verseHtml}</em></p></blockquote>`;
      }

      // Unordered list (`- item`)
      if (lines.every((l) => l.startsWith('- '))) {
        const liHtml = lines.map((l) => `<li>${formatInlineMarkdown(l.slice(2).trim())}</li>`).join('\n');
        return `<ul>\n${liHtml}\n</ul>`;
      }

      // Intro + bullet list combined
      const firstBulletIdx = lines.findIndex((l) => l.startsWith('- '));
      if (firstBulletIdx > 0 && lines.slice(firstBulletIdx).every((l) => l.startsWith('- '))) {
        const intro = lines.slice(0, firstBulletIdx).map(formatInlineMarkdown).join('<br>');
        const liHtml = lines
          .slice(firstBulletIdx)
          .map((l) => `<li>${formatInlineMarkdown(l.slice(2).trim())}</li>`)
          .join('\n');
        return `<p>${intro}</p>\n<ul>\n${liHtml}\n</ul>`;
      }

      // Postscript (`Υ.Γ.` / `P.S.`)
      if (lines.length === 1 && /^(Υ\.Γ\.|P\.S\.)/.test(lines[0])) {
        return `<p class="postscript">${formatInlineMarkdown(lines[0])}</p>`;
      }

      return `<p>${lines.map(formatInlineMarkdown).join('<br>')}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

const POEM_ORDER: Record<string, number> = {
  'eterofotoi-ilioi': 0,
  ekdidomenos: 1,
  kirozini: 2,
  'neo-kostoumi': 3,
  'ta-prepei-mou-ta-den-sou': 4,
  skylopnichtes: 5,
  'thilia-agapis': 6,
  'proi-on': 7,
};

const POEM_ENRICHMENT: Record<
  string,
  {
    epigraph?: BilingualText;
    compositionNote?: BilingualText;
    externalLabel?: BilingualText;
    relatedMusicSlugs: string[];
    relatedPublicationSlugs: string[];
    relatedPhotoSlugs: string[];
  }
> = {
  'eterofotoi-ilioi': {
    epigraph: {
      el: 'Poetry Expo 27 · Πρωτότυπο soundtrack: Foggy Morning',
      en: 'Poetry Expo 27 · Original soundtrack: Foggy Morning',
    },
    externalLabel: {
      el: 'Πρωτότυπο ορχηστρικό soundtrack: Foggy Morning (SoundCloud) ↗',
      en: 'Original instrumental soundtrack: Foggy Morning (SoundCloud) ↗',
    },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  kirozini: {
    epigraph: { el: '2018 · Αρχείο Φ', en: '2018 · Φ Archive' },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  'neo-kostoumi': {
    epigraph: { el: '2017 · Αρχείο Φ', en: '2017 · Φ Archive' },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
    relatedPhotoSlugs: ['stairwell-room-502'],
  },
  'ta-prepei-mou-ta-den-sou': {
    epigraph: { el: '2017 · Αρχείο Φ', en: '2017 · Φ Archive' },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['borrowed-desk-still-life'],
  },
  skylopnichtes: {
    epigraph: { el: '2017 · Αρχείο Φ', en: '2017 · Φ Archive' },
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
    relatedPhotoSlugs: ['piraeus-chalk-headland'],
  },
  'thilia-agapis': {
    epigraph: { el: '2017 · Αρχείο Φ', en: '2017 · Φ Archive' },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  'proi-on': {
    epigraph: {
      el: 'Πρώτη δημοσίευση στο Pause Art Mag · 2017',
      en: 'First published in Pause Art Mag · 2017',
    },
    compositionNote: {
      el: '2017 · Φώτιος Παστράκης · Pause Art Mag',
      en: '2017 · Fotios Pastrakis · Pause Art Mag',
    },
    externalLabel: {
      el: 'Αρχική δημοσίευση: Pause Art Mag ↗',
      en: 'Original publication: Pause Art Mag ↗',
    },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['fota-kamera-pame', 'gama-to-amvourgo-kai-erotefsou'],
    relatedPhotoSlugs: ['borrowed-desk-still-life', 'stairwell-room-502'],
  },
};

function mapMdxToPoemCatalogItem(rec: WlonMdxRecord): PoemCatalogItem {
  const yearStr = rec.year ? String(rec.year) : '2026';
  const enrich = POEM_ENRICHMENT[rec.slug];
  const openingEl = rec.bodyEl.split('\n').filter(Boolean).slice(0, 2).join(' / ');
  const openingEn = (rec.bodyEn ?? rec.bodyEl).split('\n').filter(Boolean).slice(0, 2).join(' / ');

  return {
    slug: rec.slug,
    uri: `/poems/${rec.slug}`,
    year: yearStr,
    symbolIndex: symbolIndexFromSlug(rec.slug),
    hasEnglishTranslation: rec.hasEnglishTranslation,
    tags: rec.tags,
    description: {
      el: rec.descriptionEl ?? `${rec.titleEl} — Ποίημα του Φωτίου Παστράκη (${yearStr}): ${openingEl}`,
      en:
        rec.descriptionEn ??
        `${rec.titleEn ?? rec.titleEl} — Poem by Fotios Pastrakis (${yearStr}): ${openingEn}`,
    },
    title: {
      el: rec.titleEl,
      en: rec.titleEn ?? rec.titleEl,
    },
    epigraph: enrich?.epigraph ?? {
      el: `${yearStr} · Αρχείο Φ`,
      en: `${yearStr} · Φ Archive`,
    },
    compositionNote: enrich?.compositionNote ?? {
      el: `${yearStr} · ${CANONICAL_AUTHOR.el}`,
      en: `${yearStr} · ${CANONICAL_AUTHOR.en}`,
    },
    category: { el: yearStr, en: yearStr },
    categorySlug: `y${yearStr}`,
    externalUrl: rec.externalUrl ?? undefined,
    externalLabel:
      enrich?.externalLabel ??
      (rec.externalUrlLabel
        ? {
            el: `${rec.externalUrlLabel} ↗`,
            en: `${rec.externalUrlLabel} ↗`,
          }
        : undefined),
    verse: {
      el: rec.bodyEl,
      en: rec.hasEnglishTranslation && rec.bodyEn ? rec.bodyEn : rec.bodyEl,
    },
    relatedMusicSlugs: enrich?.relatedMusicSlugs ?? [],
    relatedPublicationSlugs: enrich?.relatedPublicationSlugs ?? [],
    relatedPhotoSlugs: enrich?.relatedPhotoSlugs ?? [],
  };
}

const PUB_ORDER: Record<string, number> = {
  'o-syllogikos-mas-karkinos': 0,
  'fota-kamera-pame': 1,
  'gama-to-amvourgo-kai-erotefsou': 2,
};

const PUB_ENRICHMENT: Record<
  string,
  {
    kind: 'monograph' | 'chapbook' | 'edition';
    kindLabel: BilingualText;
    subtitle: BilingualText;
    synopsis: BilingualText;
    contents: { el: string[]; en: string[] };
    relatedPoemSlugs: string[];
    relatedMusicSlugs: string[];
    relatedPhotoSlugs: string[];
  }
> = {
  'o-syllogikos-mas-karkinos': {
    kind: 'edition',
    kindLabel: { el: 'Δημοσίευση · Σχόλιο', en: 'Publication · Dispatch' },
    subtitle: {
      el: 'Φώτιος Παστράκης · Κοινωνικός ατομισμός, βάρος συνύπαρξης, pop ψυχοθεραπεία και ντετερμινισμός του AI',
      en: 'Fotios Pastrakis · Social atomism, burden of co-existence, pop psychotherapy, and AI determinism',
    },
    synopsis: {
      el: 'Δημοσίευση του Φωτίου Παστράκη (2027) για τον κοινωνικό ατομισμό, το βάρος της συνύπαρξης, την pop ψυχοθεραπεία και τον ντετερμινισμό του AI.',
      en: 'Publication by Fotios Pastrakis (2027) on social atomism, the burden of co-existence, pop psychotherapy, metacognition, and AI determinism.',
    },
    contents: {
      el: [
        'Ι. Ατομισμός & συλλογικός καρκίνος',
        'ΙΙ. Pop ψυχοθεραπεία & Βαρδάρης',
        'ΙΙΙ. Μεταγνώση, AI & τοξική θετικότητα',
      ],
      en: [
        'I. Atomism & collective cancer',
        'II. Pop psychotherapy & Vardaris',
        'III. Metacognition, AI & toxic positivity',
      ],
    },
    relatedPoemSlugs: ['eterofotoi-ilioi', 'ekdidomenos', 'neo-kostoumi'],
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPhotoSlugs: ['stairwell-room-502', 'athens-sodium-rain'],
  },
  'fota-kamera-pame': {
    kind: 'monograph',
    kindLabel: { el: 'Δημοσίευση', en: 'Publication' },
    subtitle: {
      el: 'Φώτιος Παστράκης · Μονόπλανο ζωής, λυρισμός και το ρεαλιστικό σενάριο',
      en: 'Fotios Pastrakis · Single-take life, lyricism, and the realist script',
    },
    synopsis: {
      el: 'Το πρώτο φως που συναντάς όταν ανοίγεις τα μάτια σου, ένα αμοντάριστο μονόπλανο από διακόπτες χρόνου, σχέσεων και αυθεντικής δημιουργίας.',
      en: 'The first light you meet when opening your eyes—an unedited long take of switches between money, time, relationships, and genuine creation.',
    },
    contents: {
      el: ['Ι. Το πρώτο φως & το μονόπλανο', 'ΙΙ. Τετράστιχο μέτρου', 'ΙΙΙ. Σκηνοθεσία & ρεαλισμός'],
      en: ['I. First light & the single take', 'II. Quatrain on measure', 'III. Directing & realism'],
    },
    relatedPoemSlugs: ['kirozini', 'ta-prepei-mou-ta-den-sou', 'proi-on'],
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPhotoSlugs: ['athens-sodium-rain', 'borrowed-desk-still-life'],
  },
  'gama-to-amvourgo-kai-erotefsou': {
    kind: 'edition',
    kindLabel: { el: 'Δημοσίευση · Σχόλιο', en: 'Publication · Dispatch' },
    subtitle: {
      el: 'Φώτιος Παστράκης · Ειδήσεις των 8, σύνοδος G20 και "Υγεία, καύλα και επανάσταση"',
      en: 'Fotios Pastrakis · The 8 o’clock news, the G20 summit, and "Health, lust, and revolution"',
    },
    synopsis: {
      el: 'Από τα δελτία ειδήσεων των 8 και τη σύνοδο G20 στο Αμβούργο μέχρι την προσωπική αντίσταση και την επιστροφή στην επιθυμία.',
      en: 'From the 8 o’clock news and the G20 summit in Hamburg to personal resistance and returning to desire.',
    },
    contents: {
      el: ['Ι. Ειδήσεις των 8', 'ΙΙ. Συμπεράσματα G20', 'ΙΙΙ. Υγεία, καύλα και επανάσταση'],
      en: ['I. The 8 o’clock news', 'II. G20 conclusions', 'III. Health, lust, and revolution'],
    },
    relatedPoemSlugs: ['neo-kostoumi', 'skylopnichtes', 'proi-on'],
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPhotoSlugs: ['piraeus-chalk-headland', 'stairwell-room-502'],
  },
};

function mapMdxToPublicationCatalogItem(rec: WlonMdxRecord): PublicationCatalogItem {
  const yearStr = rec.year ? String(rec.year) : '2026';
  const enrich = PUB_ENRICHMENT[rec.slug];
  const bodyHtmlEl = convertPublicationProseToHtml(rec.bodyEl);
  const bodyHtmlEn =
    rec.hasEnglishTranslation && rec.bodyEn ? convertPublicationProseToHtml(rec.bodyEn) : bodyHtmlEl;

  const fallbackSynopsisEl =
    rec.descriptionEl ?? `${rec.titleEl} — Δημοσίευση του Φωτίου Παστράκη (${yearStr}).`;
  const fallbackSynopsisEn =
    rec.descriptionEn ??
    `${rec.titleEn ?? rec.titleEl} — Publication by Fotios Pastrakis (${yearStr}).`;

  return {
    slug: rec.slug,
    uri: `/publications/${rec.slug}`,
    year: yearStr,
    kind: enrich?.kind ?? 'monograph',
    kindLabel: enrich?.kindLabel ?? { el: 'Δημοσίευση', en: 'Publication' },
    author: { el: CANONICAL_AUTHOR.el, en: CANONICAL_AUTHOR.en },
    edition: {
      el: `Πλήρες κείμενο · Αρχείο ${yearStr}`,
      en: `Unabridged text · ${yearStr} Archive`,
    },
    publisher: {
      el: `ΩΛΟΝ · ${CANONICAL_AUTHOR.el}`,
      en: `ΩΛΟΝ · ${CANONICAL_AUTHOR.en}`,
    },
    symbolIndex: symbolIndexFromSlug(rec.slug),
    hasEnglishTranslation: rec.hasEnglishTranslation,
    tags: Array.from(new Set([yearStr, CANONICAL_AUTHOR.el, CANONICAL_AUTHOR.en, ...rec.tags])),
    description: {
      el: rec.descriptionEl ?? enrich?.synopsis.el ?? fallbackSynopsisEl,
      en: rec.descriptionEn ?? enrich?.synopsis.en ?? fallbackSynopsisEn,
    },
    title: {
      el: rec.titleEl,
      en: rec.titleEn ?? rec.titleEl,
    },
    subtitle: enrich?.subtitle ?? {
      el: `${CANONICAL_AUTHOR.el} · Δημοσίευση (${yearStr})`,
      en: `${CANONICAL_AUTHOR.en} · Publication (${yearStr})`,
    },
    synopsis: enrich?.synopsis ?? {
      el: fallbackSynopsisEl,
      en: fallbackSynopsisEn,
    },
    editorialNotes: {
      el: `Δημοσιευμένο αυτούσιο από το αρχείο Wlon-Content (${yearStr}) του Φωτίου Παστράκη.`,
      en: `Published unabridged from Fotios Pastrakis’s Wlon-Content archive (${yearStr}).`,
    },
    bodyHtml: {
      el: bodyHtmlEl,
      en: bodyHtmlEn,
    },
    contents: enrich?.contents ?? {
      el: ['Ι. Πλήρες κείμενο'],
      en: ['I. Full text'],
    },
    relatedPoemSlugs: enrich?.relatedPoemSlugs ?? [],
    relatedMusicSlugs: enrich?.relatedMusicSlugs ?? [],
    relatedPhotoSlugs: enrich?.relatedPhotoSlugs ?? [],
  };
}

const parsedPublishedPoems = Object.values(rawPoemFiles)
  .map((raw) => parseWlonMdx(raw))
  .filter((rec) => rec.status === 'published')
  .sort((a, b) => {
    const oa = POEM_ORDER[a.slug] ?? 999;
    const ob = POEM_ORDER[b.slug] ?? 999;
    if (oa !== ob) return oa - ob;
    return (b.year ?? 0) - (a.year ?? 0);
  });

const parsedPublishedPublications = Object.values(rawPubFiles)
  .map((raw) => parseWlonMdx(raw))
  .filter((rec) => rec.status === 'published')
  .sort((a, b) => {
    const oa = PUB_ORDER[a.slug] ?? 999;
    const ob = PUB_ORDER[b.slug] ?? 999;
    if (oa !== ob) return oa - ob;
    return (b.year ?? 0) - (a.year ?? 0);
  });

export const POEM_CATALOG: PoemCatalogItem[] = parsedPublishedPoems.map(mapMdxToPoemCatalogItem);

export const PUBLICATION_CATALOG: PublicationCatalogItem[] = parsedPublishedPublications.map(
  mapMdxToPublicationCatalogItem,
);

export const MUSIC_CATALOG: MusicWorkItem[] = [
  {
    slug: 'nocturne-for-wet-limestone',
    uri: '/other-arts/music/nocturne-for-wet-limestone',
    year: '2026',
    duration: '08:42',
    symbolIndex: symbolIndexFromSlug('nocturne-for-wet-limestone'),
    frequenciesHz: [220, 261.63, 329.63, 392],
    title: {
      el: 'Νυχτερινό για Υγρό Ασβεστόλιθο',
      en: 'Nocturne for Wet Limestone',
    },
    instrumentation: {
      el: 'Προετοιμασμένο πιάνο, μπάσο κλαρινέτο & μαγνητοταινία βροχής',
      en: 'Prepared piano, bass clarinet & rain field tape',
    },
    movements: {
      el: [
        'I. Δύο χτύποι στο θερμαντικό σώμα',
        'II. Αντανάκλαση νατρίου στη λεωφόρο',
        'III. Ησυχία μετά τη νεροποντή',
      ],
      en: [
        'I. Two clicks in the radiator',
        'II. Sodium amber on the avenue',
        'III. Stillness after the downpour',
      ],
    },
    notes: {
      el: 'Ηχητική σπουδή δωματίου σε μπλε αποχρώσεις. Οι χορδές του πιάνου φιμώνονται με λινές λωρίδες ώστε κάθε νότα να σβήνει σαν σταγόνα σε υγρή πέτρα—σε διάλογο με το ποίημα «Κηροζίνη» και το «Θηλιά αγάπης».',
      en: 'Chamber sound study in muted indigo resonance. Piano strings are damped with strips of linen so every attack decays like water striking wet stone—in dialogue with "Kerosene" and "Noose of Love".',
    },
    relatedPoemSlugs: ['kirozini', 'thilia-agapis'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  {
    slug: 'harbor-drone-in-d-minor',
    uri: '/other-arts/music/harbor-drone-in-d-minor',
    year: '2026',
    duration: '12:15',
    symbolIndex: symbolIndexFromSlug('harbor-drone-in-d-minor'),
    frequenciesHz: [146.83, 220, 293.66, 349.23],
    title: {
      el: 'Λιμενικό Drone σε Ρε Ελάσσονα',
      en: 'Harbor Drone in D Minor',
    },
    instrumentation: {
      el: 'Αρμόνιο δωματίου, τσέλο & βόμβος μηχανής πορθμείου',
      en: 'Chamber harmonium, solo cello & ferry engine hum',
    },
    movements: {
      el: ['I. Λύσιμο κάβων (Προβλήτα)', 'II. Σχιστόλιθος στο πέρασμα'],
      en: ['I. Coils paid out (The Pier)', 'II. Slate headland crossing'],
    },
    notes: {
      el: 'Μία αδιάκοπη αρμονική βάση σε Ρε (146.83 Hz) απομονώνει τη δόνηση του καταστρώματος καθώς το πλοίο αφήνει το λιμάνι—συνοδεύοντας τους «Σκυλοπνίχτες» προς τις Κυκλάδες.',
      en: 'A continuous D2 harmonic pedal isolates the hull vibration as the ferry clears the harbor, accompanying "Skylopnichtes" toward the Cyclades.',
    },
    relatedPoemSlugs: ['skylopnichtes'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
    relatedPhotoSlugs: ['piraeus-chalk-headland'],
  },
  {
    slug: 'three-variations-on-erasure',
    uri: '/other-arts/music/three-variations-on-erasure',
    year: '2025',
    duration: '06:54',
    symbolIndex: symbolIndexFromSlug('three-variations-on-erasure'),
    frequenciesHz: [196, 246.94, 293.66, 392],
    title: {
      el: 'Τρεις Παραλλαγές στην Απουσία',
      en: 'Three Variations on Erasure',
    },
    instrumentation: {
      el: 'Σόλο φλάουτο με άλτο επιστόμιο & αναλογικό delay',
      en: 'Solo alto flute & analog tape delay',
    },
    movements: {
      el: ['I. Φινετσάτες χορδές', 'II. Η σιωπή ανάμεσα στις φράσεις', 'III. Πρώτο φως'],
      en: ['I. Refined strings', 'II. Silence between phrases', 'III. First light'],
    },
    notes: {
      el: 'Τρεις σύντομες σπουδές όπου κάθε επόμενη παραλλαγή αφαιρεί νότες από την προηγούμενη, αφήνοντας μόνο την αναπνοή—αφιερωμένο στο ποίημα «Προϊ-ον» και στα «Τα "πρέπει" μου - τα "δεν" σου».',
      en: 'Three concise studies in which each variation removes pitches from the preceding phrase, leaving breath intact—dedicated to "Product / Being" and "My Musts - Your Don’ts".',
    },
    relatedPoemSlugs: ['proi-on', 'ta-prepei-mou-ta-den-sou', 'neo-kostoumi'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['borrowed-desk-still-life'],
  },
];

export const PHOTOGRAPHY_CATALOG: PhotographyWorkItem[] = [
  {
    slug: 'athens-sodium-rain',
    uri: '/other-arts/photography/athens-sodium-rain',
    year: '2026',
    imageUrl: '/media/photography/athens-sodium-rain.svg',
    width: 1200,
    height: 900,
    symbolIndex: symbolIndexFromSlug('athens-sodium-rain'),
    title: {
      el: 'Νάτριο και Βροχή στην Αθήνα',
      en: 'Athens Sodium Rain',
    },
    location: { el: 'Λεωφόρος Αλεξάνδρας, Αθήνα', en: 'Alexandras Avenue, Athens' },
    medium: {
      el: 'Ασημοτυπία ζελατίνης σε βαμβακερό χαρτί 40×30 εκ.',
      en: 'Gelatin silver print on cotton rag, 40×30 cm',
    },
    cameraSpec: '50mm f/2 · ISO 400 · 1/15s',
    plateNote: {
      el: 'Η νυχτερινή βροχή μετατρέπει την άσφαλτο σε κάθετο κάτοπτρο φωτός. Σε διάλογο με την «Κηροζίνη» και το «Θηλιά αγάπης».',
      en: 'Night rainfall turns the avenue asphalt into a quiet vertical mirror. Paired with "Kerosene" and "Noose of Love".',
    },
    relatedPoemSlugs: ['kirozini', 'thilia-agapis'],
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
  },
  {
    slug: 'piraeus-chalk-headland',
    uri: '/other-arts/photography/piraeus-chalk-headland',
    year: '2026',
    imageUrl: '/media/photography/piraeus-chalk-headland.svg',
    width: 1200,
    height: 900,
    symbolIndex: symbolIndexFromSlug('piraeus-chalk-headland'),
    title: {
      el: 'Ακρωτήρι Κιμωλίας στον Πειραιά',
      en: 'Piraeus Chalk Headland',
    },
    location: { el: 'Είσοδος Λιμανιού Πειραιά', en: 'Piraeus Harbor Entrance' },
    medium: {
      el: 'Μονοχρωματική πλάκα αρχείου · 40×30 εκ.',
      en: 'Archival monochrome plate · 40×30 cm',
    },
    cameraSpec: '35mm f/4 · ISO 100 · 1/125s',
    plateNote: {
      el: 'Στις 18:50 το περίγραμμα της ξηράς διπλώνεται σε μία επίπεδη γραμμή σχιστόλιθου πάνω από τα απόνερα των «Σκυλοπνιχτών».',
      en: 'At 18:50 the coastal ridge flattens into a single brushstroke of slate above the ferry wake of "Skylopnichtes".',
    },
    relatedPoemSlugs: ['skylopnichtes'],
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
  },
  {
    slug: 'borrowed-desk-still-life',
    uri: '/other-arts/photography/borrowed-desk-still-life',
    year: '2026',
    imageUrl: '/media/photography/borrowed-desk-still-life.svg',
    width: 1200,
    height: 900,
    symbolIndex: symbolIndexFromSlug('borrowed-desk-still-life'),
    title: {
      el: 'Νεκρή Φύση Δανεικού Γραφείου',
      en: 'Borrowed Desk Still Life',
    },
    location: { el: 'Εξάρχεια, Αθήνα', en: 'Exarcheia, Athens' },
    medium: {
      el: 'Ασημοτυπία επαφής σε ματ χαρτί 40×30 εκ.',
      en: 'Matte fiber contact print, 40×30 cm',
    },
    cameraSpec: '50mm f/2.8 · ISO 200 · 1/4s',
    plateNote: {
      el: 'Λινό αμπαζούρ, ανοιχτό τετράδιο και ο κύκλος που άφησε ένα ποτήρι. Οπτικό ταίρι για το «Προϊ-ον» και τα «"πρέπει" μου».',
      en: 'Linen lamp shade, open notebook, and a glass ring. Visual counterpart to "Product / Being" and "My Musts".',
    },
    relatedPoemSlugs: ['proi-on', 'ta-prepei-mou-ta-den-sou'],
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
  },
  {
    slug: 'stairwell-room-502',
    uri: '/other-arts/photography/stairwell-room-502',
    year: '2025',
    imageUrl: '/media/photography/stairwell-room-502.svg',
    width: 1200,
    height: 900,
    symbolIndex: symbolIndexFromSlug('stairwell-room-502'),
    title: {
      el: 'Κλιμακοστάσιο προς το Δωμάτιο 502',
      en: 'Stairwell to Room 502',
    },
    location: { el: 'Κέντρο Αθήνας', en: 'Central Athens' },
    medium: {
      el: 'Πλάκα μεσαίου φορμά 6×6 σε βαμβακερό χαρτί',
      en: 'Medium-format 6×6 print on cotton rag',
    },
    cameraSpec: '80mm f/5.6 · ISO 400 · 1/8s',
    plateNote: {
      el: 'Κάτοψη σπειροειδούς σκάλας που ενέπνευσε την ομόκεντρη γεωμετρία των δακτυλίων της ΩΛΟΝ.',
      en: 'Plan view of a spiral stairwell whose concentric turn inspired the orbital ring motif of ΩΛΟΝ.',
    },
    relatedPoemSlugs: ['neo-kostoumi', 'proi-on'],
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
  },
];

export const OTHER_CRAFTS_CATALOG: OtherCraftWorkItem[] = [
  {
    slug: 'orbital-sign-system-40',
    uri: '/other-arts#loipa',
    year: '2026',
    symbolIndex: symbolIndexFromSlug('orbital-sign-system-40'),
    title: {
      el: 'Σύστημα 40 Τροχιακών Συμβόλων',
      en: '40-Symbol Orbital Sign System',
    },
    medium: {
      el: 'Διανυσματική χαρακτική · Αμφίδρομος δακτύλιος Φ',
      en: 'Vector engraving · Bidirectional Φ ring notation',
    },
    notes: {
      el: 'Σειρά 40 αρχειακών μοτίβων που αντιστοιχούν σε έργα, ποιήματα και χρονικές φάσεις του δωματίου 502—σχεδιασμένα για τυπογραφία και διαδραστική τροχιά.',
      en: 'Series of 40 archival emblems indexing poems, sound works, and temporal states of Room 502—crafted for print imprints and interactive orbital rotation.',
    },
    relatedPoemSlugs: ['eterofotoi-ilioi', 'proi-on'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
  },
  {
    slug: 'tactile-print-zines',
    uri: '/other-arts#loipa',
    year: '2025',
    symbolIndex: symbolIndexFromSlug('tactile-print-zines'),
    title: {
      el: 'Χειροποίητες Εκδόσεις Τυπογραφίας & Zines',
      en: 'Tactile Letterpress & Folding Zines',
    },
    medium: {
      el: 'Βαμβακερό χαρτί 240gsm · Μονοχρωματική βιβλιοδεσία',
      en: '240gsm cotton stock · Monochrome hand-folded binding',
    },
    notes: {
      el: 'Μικρές περιορισμένες εκδόσεις τσέπης που μεταφέρουν στίχους, φωτογραφικές πλάκες και σημειώματα σε φυσική υφή εκτός οθόνης.',
      en: 'Small-run tactile pocket folios carrying verse fragments, contact plates, and margin notes into physical paper outside the screen.',
    },
    relatedPoemSlugs: ['kirozini', 'neo-kostoumi'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotefsou'],
  },
];

export const ESSAY_CATALOG: EssayCatalogItem[] = PUBLICATION_CATALOG.map((pub) => ({
  slug: pub.slug,
  uri: `/publications/${pub.slug}`,
  year: pub.year,
  readingTimeMins: pub.slug === 'fota-kamera-pame' ? 4 : 5,
  symbolIndex: pub.symbolIndex,
  author: pub.author,
  title: pub.title,
  excerpt: pub.synopsis,
  category: { el: pub.year, en: pub.year },
  body: pub.editorialNotes,
  bodyHtml: pub.bodyHtml,
}));

export const ABOUT_SEARCH_RECORD: UnifiedSearchEntry = {
  id: 'about:phi',
  slug: 'about',
  uri: '/about',
  objectType: 'ABOUT',
  year: '2026',
  symbolIndex: 12,
  el: {
    title: `${ABOUT_PAGE_META.titleEl} — ΩΛΟΝ 502`,
    subtitle: ABOUT_PAGE_META.subtitleEl,
    body: DOUBLE_DIAMOND_PHASES.map((p) => `${p.headingEl} ${p.bodyEl}`).join(' '),
    tags: Array.from(
      new Set([
        'σχετικά',
        'Φ',
        CANONICAL_AUTHOR.el,
        'διπλό διαμάντι',
        'αφετηρίες',
        'μέθοδος',
        'τριβή',
        'σύνθεση',
        'θεσσαλονίκη',
        'καστοριά',
        'ωλον',
        '502',
        ...ABOUT_SEO_META.tags,
      ]),
    ),
  },
  en: {
    title: `${ABOUT_PAGE_META.titleEn} — ΩΛΟΝ 502`,
    subtitle: ABOUT_PAGE_META.subtitleEn,
    body: DOUBLE_DIAMOND_PHASES.map((p) => `${p.headingEn} ${p.bodyEn}`).join(' '),
    tags: Array.from(
      new Set([
        'about',
        CANONICAL_AUTHOR.en,
        'double diamond',
        'origins',
        'method',
        'friction',
        'synthesis',
        'thessaloniki',
        'kastoria',
        '502',
        ...ABOUT_SEO_META.tags,
      ]),
    ),
  },
};

export const CONTACT_SEARCH_RECORD: UnifiedSearchEntry = {
  id: 'contact:502',
  slug: 'about#contact',
  uri: '/about#contact',
  objectType: 'ABOUT',
  year: '2026',
  symbolIndex: 15,
  el: {
    title: 'Επικοινωνήστε — Ήσυχη Αλληλογραφία',
    subtitle: 'Αποστολή μηνύματος στον Φώτιο Παστράκη μέσα από τη σελίδα Σχετικά με εμένα.',
    body: 'Ασφαλής φόρμα επικοινωνίας ΩΛΟΝ 502 για γενικά ερωτήματα, εκθέσεις, αδειοδότηση και συνεργασίες.',
    tags: ['επικοινωνία', 'μήνυμα', 'φόρμα', 'αλληλογραφία', 'συνεργασία', CANONICAL_AUTHOR.el],
  },
  en: {
    title: 'Contact — Quiet Dispatch',
    subtitle: 'Send a direct message to Fotios Pastrakis from the About Me page.',
    body: 'Hardened Olon 502 contact form for general inquiries, exhibitions, licensing, and collaborations.',
    tags: ['contact', 'message', 'form', 'dispatch', 'collaboration', CANONICAL_AUTHOR.en],
  },
};

export const EXCLUDED_SEARCH_URIS = new Set([
  '/privacy',
  '/cookies',
  '/terms',
  '/press',
  '/en/press',
]);

export function buildUnifiedSearchCatalog(): UnifiedSearchEntry[] {
  const poemEntries: UnifiedSearchEntry[] = POEM_CATALOG.map((p) => ({
    id: `poem:${p.slug}`,
    slug: p.slug,
    uri: p.uri,
    objectType: 'POEM',
    year: p.year,
    symbolIndex: p.symbolIndex,
    el: {
      title: p.title.el,
      subtitle: p.epigraph?.el || p.compositionNote.el,
      body: p.verse.el,
      tags: Array.from(new Set([p.year, 'ποίηση', 'ποίημα', CANONICAL_AUTHOR.el, ...p.tags])),
    },
    en: {
      title: p.title.en,
      subtitle: p.epigraph?.en || p.compositionNote.en,
      body: p.verse.en,
      tags: Array.from(new Set([p.year, 'poem', 'verse', CANONICAL_AUTHOR.en, ...p.tags])),
    },
  }));

  const pubEntries: UnifiedSearchEntry[] = PUBLICATION_CATALOG.map((pub) => ({
    id: `publication:${pub.slug}`,
    slug: pub.slug,
    uri: pub.uri,
    objectType: 'PUBLICATION',
    year: pub.year,
    symbolIndex: pub.symbolIndex,
    el: {
      title: pub.title.el,
      subtitle: `${pub.author.el} · ${pub.year} · ${pub.kindLabel.el}`,
      body: `${pub.subtitle.el} ${pub.bodyHtml.el.replace(/<[^>]+>/g, ' ')}`,
      tags: Array.from(new Set([...pub.tags, 'δημοσίευση', 'δημοσιεύσεις'])),
    },
    en: {
      title: pub.title.en,
      subtitle: `${pub.author.en} · ${pub.year} · ${pub.kindLabel.en}`,
      body: `${pub.subtitle.en} ${pub.bodyHtml.en.replace(/<[^>]+>/g, ' ')}`,
      tags: Array.from(new Set([pub.year, pub.author.en, 'publication', 'dispatch', ...pub.tags])),
    },
  }));

  const musicEntries: UnifiedSearchEntry[] = MUSIC_CATALOG.map((m) => ({
    id: `music:${m.slug}`,
    slug: m.slug,
    uri: m.uri,
    objectType: 'MUSIC_WORK',
    year: m.year,
    symbolIndex: m.symbolIndex,
    el: {
      title: m.title.el,
      subtitle: `${m.duration} · ${m.instrumentation.el}`,
      body: `${m.notes.el} ${m.movements.el.join(' ')}`,
      tags: ['μουσική', 'ήχος', 'σύνθεση', 'arts & crafts'],
    },
    en: {
      title: m.title.en,
      subtitle: `${m.duration} · ${m.instrumentation.en}`,
      body: `${m.notes.en} ${m.movements.en.join(' ')}`,
      tags: ['music', 'sound', 'composition', 'arts & crafts'],
    },
  }));

  const photoEntries: UnifiedSearchEntry[] = PHOTOGRAPHY_CATALOG.map((ph) => ({
    id: `photo:${ph.slug}`,
    slug: ph.slug,
    uri: ph.uri,
    objectType: 'PHOTOGRAPHY_WORK',
    year: ph.year,
    symbolIndex: ph.symbolIndex,
    el: {
      title: ph.title.el,
      subtitle: `${ph.location.el} · ${ph.medium.el}`,
      body: `${ph.plateNote.el} ${ph.cameraSpec}`,
      tags: ['φωτογραφία', 'πλάκα', 'αθήνα', 'arts & crafts'],
    },
    en: {
      title: ph.title.en,
      subtitle: `${ph.location.en} · ${ph.medium.en}`,
      body: `${ph.plateNote.en} ${ph.cameraSpec}`,
      tags: ['photography', 'plate', 'monochrome', 'arts & crafts'],
    },
  }));

  const sipnoSearchEntries: UnifiedSearchEntry[] = (sipnoSnapshot.photos || []).map((ph, idx) => {
    const exifParts = [
      ph.exif?.camera,
      ph.exif?.lens,
      ph.exif?.focalLength,
      ph.exif?.aperture,
      ph.exif?.shutterSpeed,
      ph.exif?.iso,
    ]
      .filter(Boolean)
      .join(' · ');
    return {
      id: `photo-500px:${ph.slug}`,
      slug: ph.slug,
      uri: ph.uri,
      objectType: 'PHOTOGRAPHY_WORK',
      year: ph.year || '2026',
      symbolIndex: (idx * 3 + 5) % 20,
      el: {
        title: ph.title,
        subtitle:
          [ph.category, ph.location, exifParts].filter(Boolean).join(' · ') || '500px · @Sipno',
        body: [ph.description, exifParts, '500px', 'Sipno', CANONICAL_AUTHOR.el]
          .filter(Boolean)
          .join(' '),
        tags: [
          'φωτογραφία',
          '500px',
          'sipno',
          ph.category || '',
          ph.exif?.camera || '',
          'arts & crafts',
        ].filter(Boolean),
      },
      en: {
        title: ph.title,
        subtitle:
          [ph.category, ph.location, exifParts].filter(Boolean).join(' · ') || '500px · @Sipno',
        body: [ph.description, exifParts, '500px', 'Sipno', CANONICAL_AUTHOR.en]
          .filter(Boolean)
          .join(' '),
        tags: [
          'photography',
          '500px',
          'sipno',
          ph.category || '',
          ph.exif?.camera || '',
          'arts & crafts',
        ].filter(Boolean),
      },
    };
  });

  const otherCraftEntries: UnifiedSearchEntry[] = OTHER_CRAFTS_CATALOG.map((oc) => ({
    id: `craft:${oc.slug}`,
    slug: oc.slug,
    uri: oc.uri,
    objectType: 'OTHER_CRAFT',
    year: oc.year,
    symbolIndex: oc.symbolIndex,
    el: {
      title: oc.title.el,
      subtitle: oc.medium.el,
      body: oc.notes.el,
      tags: ['λοιπά', 'κατασκευή', 'σύμβολα', 'arts & crafts'],
    },
    en: {
      title: oc.title.en,
      subtitle: oc.medium.en,
      body: oc.notes.en,
      tags: ['other', 'craft', 'symbols', 'arts & crafts'],
    },
  }));

  const roomEntries: UnifiedSearchEntry[] = ORIGIN_ROOM_SUBPAGES.map((room) => ({
    id: `room:${room.slug}`,
    slug: room.slug,
    uri: room.uri,
    objectType: 'ABOUT',
    year: '2026',
    symbolIndex: room.symbolIndex,
    el: {
      title: room.title.el,
      subtitle: room.subtitle.el,
      body: [
        room.summary.el,
        ...room.sections.flatMap((s) => [s.heading.el, ...s.paragraphs.map((p) => p.el)]),
      ].join(' '),
      tags: Array.from(new Set([...room.tags, 'μήτρα δωματίων', 'ωλον', CANONICAL_AUTHOR.el])),
    },
    en: {
      title: room.title.en,
      subtitle: room.subtitle.en,
      body: [
        room.summary.en,
        ...room.sections.flatMap((s) => [s.heading.en, ...s.paragraphs.map((p) => p.en)]),
      ].join(' '),
      tags: Array.from(new Set([...room.tags, 'rooms matrix', 'olon', CANONICAL_AUTHOR.en])),
    },
  }));

  return [
    ...poemEntries,
    ...pubEntries,
    ...musicEntries,
    ...sipnoSearchEntries,
    ...photoEntries,
    ...otherCraftEntries,
    ...roomEntries,
    ABOUT_SEARCH_RECORD,
    CONTACT_SEARCH_RECORD,
  ].filter((entry) => !EXCLUDED_SEARCH_URIS.has(entry.uri.replace(/\/+$/, '') || '/'));
}

export function getPoemFromCatalog(slug: string): PoemCatalogItem | undefined {
  return POEM_CATALOG.find((p) => p.slug === slug);
}

export function getPublicationFromCatalog(slug: string): PublicationCatalogItem | undefined {
  return PUBLICATION_CATALOG.find((p) => p.slug === slug);
}

export function getMusicFromCatalog(slug: string): MusicWorkItem | undefined {
  return MUSIC_CATALOG.find((m) => m.slug === slug);
}

export function getPhotoFromCatalog(slug: string): PhotographyWorkItem | undefined {
  return PHOTOGRAPHY_CATALOG.find((p) => p.slug === slug);
}

export function getEssayFromCatalog(slug: string): EssayCatalogItem | undefined {
  return ESSAY_CATALOG.find((e) => e.slug === slug);
}
