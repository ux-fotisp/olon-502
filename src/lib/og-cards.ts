import { ABOUT_PAGE_META, ABOUT_SEO_META } from '../data/about-double-diamond';
import { PRESS_PAGE_META, PRESS_SEO_META } from '../data/press-kit';
import {
  CANONICAL_AUTHOR,
  MUSIC_CATALOG,
  PHOTOGRAPHY_CATALOG,
  POEM_CATALOG,
  PUBLICATION_CATALOG,
} from '../data/catalog';
import { ORIGIN_ROOM_SUBPAGES } from '../data/origin-rooms';

export interface OgCardSpec {
  slug: string;
  routePath: string;
  locale: 'el' | 'en';
  eyebrow: string;
  title: string;
  description: string;
  footer: string;
  symbolIndex: number | null;
}

function nfcClamp(raw: string, maxLen = 152): string {
  const clean = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}…`;
}

function makeCard(spec: OgCardSpec): OgCardSpec {
  return {
    ...spec,
    eyebrow: spec.eyebrow.normalize('NFC').trim(),
    title: spec.title.normalize('NFC').trim(),
    description: nfcClamp(spec.description, 152),
    footer: spec.footer.normalize('NFC').trim(),
  };
}

let cachedSpecs: OgCardSpec[] | null = null;
let cachedRouteMap: Map<string, string> | null = null;

export function getAllOgCardSpecs(): OgCardSpec[] {
  if (cachedSpecs) return cachedSpecs;

  const specs: OgCardSpec[] = [
    makeCard({
      slug: 'default',
      routePath: '/__default__',
      locale: 'el',
      eyebrow: 'ΩΛΟΝ 502 · ΑΡΧΕΙΟ',
      title: 'Το Ώλον και το τίποτα',
      description: 'Σπονδυλωτό αρχείο ποίησης, δημοσιεύσεων, ήχου και μονοχρωματικής φωτογραφίας.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: null,
    }),
    makeCard({
      slug: 'index',
      routePath: '/',
      locale: 'el',
      eyebrow: '01 / ΑΡΧΙΚΗ · ΩΛΟΝ 502',
      title: 'Το Ώλον και το τίποτα',
      description: 'Ποιήματα, δημοσιεύσεις, ήχος και μονοχρωματική φωτογραφία από το Δωμάτιο 502.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: null,
    }),
    makeCard({
      slug: 'en',
      routePath: '/en',
      locale: 'en',
      eyebrow: '01 / HOME · ΩΛΟΝ 502',
      title: 'The Whole and the Nothing',
      description:
        'Modular archive of bilingual poetry, unabridged publications, chamber sound, and monochrome photography.',
      footer: `${CANONICAL_AUTHOR.en} · olon502.com`,
      symbolIndex: null,
    }),
    makeCard({
      slug: 'about',
      routePath: '/about',
      locale: 'el',
      eyebrow: '03 / ΣΧΕΤΙΚΑ · ΔΩΜΑΤΙΟ 502',
      title: ABOUT_PAGE_META.titleEl,
      description: ABOUT_SEO_META.descriptionEl,
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 12,
    }),
    makeCard({
      slug: 'en/about',
      routePath: '/en/about',
      locale: 'en',
      eyebrow: '03 / ABOUT · ROOM 502',
      title: ABOUT_PAGE_META.titleEn,
      description: ABOUT_SEO_META.descriptionEn,
      footer: `${CANONICAL_AUTHOR.en} · olon502.com`,
      symbolIndex: 12,
    }),
    makeCard({
      slug: 'press',
      routePath: '/press',
      locale: 'el',
      eyebrow: 'ΦΑΚΕΛΟΣ ΤΥΠΟΥ · ΩΛΟΝ 502',
      title: PRESS_PAGE_META.titleEl,
      description: PRESS_SEO_META.descriptionEl,
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 14,
    }),
    makeCard({
      slug: 'en/press',
      routePath: '/en/press',
      locale: 'en',
      eyebrow: 'PRESS & CURATORIAL KIT · ΩΛΟΝ 502',
      title: PRESS_PAGE_META.titleEn,
      description: PRESS_SEO_META.descriptionEn,
      footer: `${CANONICAL_AUTHOR.en} · olon502.com`,
      symbolIndex: 14,
    }),
    ...ORIGIN_ROOM_SUBPAGES.map((room) =>
      makeCard({
        slug: `about/${room.slug}`,
        routePath: room.uri,
        locale: 'el',
        eyebrow: `${room.indexLabel} / ΜΗΤΡΑ ΔΩΜΑΤΙΩΝ`,
        title: room.title.el,
        description: room.summary.el,
        footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
        symbolIndex: room.symbolIndex,
      }),
    ),
    makeCard({
      slug: 'poems',
      routePath: '/poems',
      locale: 'el',
      eyebrow: '02 / ΠΟΙΗΤΙΚΟ ΔΩΜΑΤΙΟ',
      title: 'Ποιήματα',
      description: 'Δίγλωσσο αρχείο ποιημάτων (2017–2026) με αυστηρή διατήρηση στίχων και ρυθμού.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 11,
    }),
    ...POEM_CATALOG.map((poem) =>
      makeCard({
        slug: `poems/${poem.slug}`,
        routePath: poem.uri,
        locale: 'el',
        eyebrow: `ΠΟΙΗΜΑ · ${poem.year}`,
        title: poem.title.el,
        description: poem.description.el,
        footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
        symbolIndex: poem.symbolIndex,
      }),
    ),
    makeCard({
      slug: 'publications',
      routePath: '/publications',
      locale: 'el',
      eyebrow: '02 / ΔΗΜΟΣΙΕΥΣΕΙΣ',
      title: 'Δημοσιεύσεις',
      description: 'Δίγλωσσο αρχείο δημοσιεύσεων και κειμένων του Φωτίου Παστράκη.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 8,
    }),
    ...PUBLICATION_CATALOG.map((pub) =>
      makeCard({
        slug: `publications/${pub.slug}`,
        routePath: pub.uri,
        locale: 'el',
        eyebrow: `ΔΗΜΟΣΙΕΥΣΗ · ${pub.year}`,
        title: pub.title.el,
        description: pub.description.el,
        footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
        symbolIndex: pub.symbolIndex,
      }),
    ),
    makeCard({
      slug: 'other-arts',
      routePath: '/other-arts',
      locale: 'el',
      eyebrow: '02 / ΑΛΛΕΣ ΤΕΧΝΕΣ',
      title: 'Ήχος, Εικόνα & Λοιπά',
      description: 'Ηχητικές σπουδές δωματίου, φωτογραφικό αρχείο 500px και διανυσματικά συστήματα συμβόλων.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 10,
    }),
    ...MUSIC_CATALOG.map((work) =>
      makeCard({
        slug: `other-arts/music/${work.slug}`,
        routePath: work.uri,
        locale: 'el',
        eyebrow: `ΗΧΟΣ · ${work.year} · ${work.duration}`,
        title: work.title.el,
        description: work.instrumentation.el,
        footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
        symbolIndex: work.symbolIndex,
      }),
    ),
    makeCard({
      slug: 'other-arts/photography',
      routePath: '/other-arts/photography',
      locale: 'el',
      eyebrow: 'ΕΙΚΟΝΑ · @SIPNO',
      title: 'Φωτογραφία',
      description: 'Μονοχρωματικές πλάκες αρχείου και συλλογή φωτογραφιών @Sipno με τεχνικά στοιχεία EXIF.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 5,
    }),
    ...PHOTOGRAPHY_CATALOG.map((plate) =>
      makeCard({
        slug: `other-arts/photography/${plate.slug}`,
        routePath: plate.uri,
        locale: 'el',
        eyebrow: `ΦΩΤΟΓΡΑΦΙΑ · ${plate.year}`,
        title: plate.title.el,
        description: plate.plateNote.el,
        footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
        symbolIndex: plate.symbolIndex,
      }),
    ),
    makeCard({
      slug: 'search',
      routePath: '/search',
      locale: 'el',
      eyebrow: '06 / ΤΡΟΧΙΑΚΗ ΑΝΑΖΗΤΗΣΗ',
      title: 'Αναζήτηση',
      description: 'Ενοποιημένη δίγλωσση αναζήτηση με αναγνώριση ελληνικών χωρίς τόνους.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 0,
    }),
    makeCard({
      slug: 'categories',
      routePath: '/categories',
      locale: 'el',
      eyebrow: '01 / ΧΡΟΝΟΛΟΓΙΕΣ',
      title: 'Χρονολογίες & Θέματα',
      description: 'Χρονική και θεματική ταξινόμηση ποιημάτων και δημοσιεύσεων του αρχείου.',
      footer: `${CANONICAL_AUTHOR.el} · olon502.com`,
      symbolIndex: 7,
    }),
  ];

  cachedSpecs = specs;
  cachedRouteMap = new Map(specs.map((s) => [s.routePath, `/og/${s.slug}.png`]));
  return specs;
}

export function resolveOgImagePathForRoute(pathname: string): string {
  if (!cachedRouteMap) {
    getAllOgCardSpecs();
  }
  const stripped = pathname.replace(/(\/index)?\.html$/i, '');
  const clean = stripped === '/' ? '/' : stripped.replace(/\/+$/, '') || '/';
  return cachedRouteMap?.get(clean) ?? '/og/default.png';
}
