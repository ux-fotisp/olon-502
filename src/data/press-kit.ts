import { CANONICAL_AUTHOR, PHOTOGRAPHY_CATALOG, getPoemFromCatalog, type PoemCatalogItem } from './catalog';

export const PRESS_PAGE_META = {
  titleEl: 'Φάκελος Τύπου',
  titleEn: 'Press & Curatorial Kit',
  subtitleEl:
    'Ενιαίος δίγλωσσος φάκελος τεκμηρίωσης για επιμελητές, λογοτεχνικά περιοδικά, πολιτιστικούς συντάκτες και φεστιβάλ οπτικοακουστικής ποίησης.',
  subtitleEn:
    'Unified bilingual press and curatorial dossier for literary editors, cultural journalists, exhibition curators, and audiovisual poetry festivals.',
} as const;

export const PRESS_SEO_META = {
  descriptionEl:
    'Δίγλωσσος φάκελος τύπου ΩΛΟΝ 502 του Φωτίου Παστράκη: Κύρια Δήλωση Ύπαρξης, βιογραφικό 100 λέξεων, Poetry Expo 27, Pause Art Mag, πλάκες, ποιήματα και ήχος.',
  descriptionEn:
    'Official press and curatorial kit for Fotios Pastrakis (Olon 502): Master Existence Statement, 100-word bio, credits, monochrome stills, poems, and SoundCloud.',
  keywords: [
    'Fotios Pastrakis',
    'Φώτιος Παστράκης',
    'ΩΛΟΝ 502',
    'press kit',
    'Poetry Expo 27',
    'Pause Art Mag',
    'bilingual poetry',
    'Sipno',
    'meizonlogos',
  ],
};

export const MASTER_EXISTENCE_STATEMENT = {
  el: {
    heading: 'Κύρια Δήλωση Ύπαρξης — Το Μοντέλο της Μεμβράνης',
    thesis:
      'Το όλον και το τίποτα δεν κατοικούν στο ίδιο δωμάτιο. Το βαθύτερο νόημα της ύπαρξης συμβαίνει προς τα μέσα — στη σιωπή, την τριβή, την αργή ανάγνωση και την ανυπότακτη, μη εμπορευματοποιημένη δημιουργία μέσα στο αρχείο. Η συνύπαρξη συμβαίνει στην επιφάνεια — στην αναγκαία ελαφρότητα του ρυθμού, του καρέ, της κουβέντας και της πολιτισμικής ανταλλαγής.',
    body:
      'Το ΩΛΟΝ 502 συγκροτείται ως πορώδης μεμβράνη ανάμεσα στον δρόμο και τη μοναξιά. Κάθε έργο στέκεται συνειδητά στην κόψη ανάμεσα στο αυστηρά σχεδιασμένο τεχνικό προϊόν και στο ζωντανό ον που αρνείται τις εμπορικές παρτιτούρες και μένει σε κάποιο συρτάρι χωρίς ημερομηνία λήξης (Προϊ-ον). Στον κάθετο άξονα της Ύπαρξης κατοικούν το ψυχικό βάρος, τα είκοσι ένα γραμμάρια και το ερώτημα του τι παραμένει αυτόφωτο όταν οι αλγοριθμικές μηχανές καθρεφτίζουν τη φωνή μας (Ετερόφωτοι ήλιοι). Στον οριζόντιο άξονα της Συνύπαρξης κινούνται οι 90s boom-bap λούπες, οι μονοχρωματικές φωτογραφικές πλάκες και η κοινή αστική αναπνοή. Χωρίς τη ρηχή επιφάνεια δεν συναντιόμαστε ποτέ· χωρίς το βάθος από κάτω δεν έχουμε τίποτα άξιο να φέρουμε στη συνάντηση.',
  },
  en: {
    heading: 'Master Existence Statement — The Membrane Model',
    thesis:
      'The whole and the nothing do not inhabit the same room. The deeper meaning of existence happens inward—in silence, friction, slow reading, and uncommodified creation inside the archive. Co-existence happens on the surface—in the necessary lightness of rhythm, street frames, conversation, and cultural exchange.',
    body:
      'ΩΛΟΝ 502 operates as a deliberate membrane between the street and solitude. Every work stands on the razor edge between an engineered product built with strict technical discipline and a living being that refuses commercial sheet music and endures in a drawer with no expiration date (Product / Being). Along the vertical axis of Existence live psychic weight, our twenty-one grams, and the question of what remains self-lit once algorithmic machines begin mirroring our voice (Suns of Borrowed Light). Along the horizontal axis of Co-Existence move dusty 90s boom-bap loops, monochrome photographic plates, and shared urban breath. Without the porous surface we never meet; without the depth beneath it we have nothing worth bringing to the encounter.',
  },
} as const;

export const PRESS_BIO_100_WORDS = {
  el: 'Ο Φώτιος Παστράκης είναι Έλληνας δίγλωσσος ποιητής, συνθέτης οπτικοακουστικών λουπών, φωτογράφος, UX designer και ερευνητής αλληλεπίδρασης ανθρώπου-υπολογιστή (HCI), μεγαλωμένος στη Θεσσαλονίκη. Δρώντας κάτω από τα δημιουργικά ψευδώνυμα Sipno και meizonlogos, συνθέτει ήσυχες, ρυθμικές αρχιτεκτονικές από μονοχρωματικό φως, λόγο και boom-bap τύμπανα των 90s. Το δίγλωσσο αρχείο του, ΩΛΟΝ 502, διερευνά την τριβή ανάμεσα στο μοναχικό βάθος της ανθρώπινης ύπαρξης, την αλγοριθμική αντανάκλαση και την επιφάνεια της πολιτισμικής συνύπαρξης. Έργα του έχουν παρουσιαστεί στην Poetry Expo 27 (2026) και δημοσιευτεί στο Pause Art Mag (2017), αφαιρώντας καθετί διακοσμητικό από τον στίχο, το καρέ και τον ήχο ώσπου να επιβιώσει η ένταση.',
  en: 'Fotios Pastrakis is a Greek bilingual poet, audiovisual composer, monochrome photographer, UX systems architect, and human-computer interaction (HCI) researcher raised in Thessaloniki. Working across the creative aliases Sipno and meizonlogos, he builds quiet, rhythmic architectures out of light, verse, and dusty 90s boom-bap loops. His bilingual archive, ΩΛΟΝ 502, explores the tension between solitary human existence, algorithmic reflection, and porous cultural co-existence. His poetry and audiovisual works have been featured at Poetry Expo 27 (2026) and published in Pause Art Mag (2017). Across poetry, chamber sound, street photography, and systems design, his work strips away decorative noise until tension survives.',
} as const;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export interface PressCreditItem {
  id: string;
  year: string;
  venue: string;
  workTitleEl: string;
  workTitleEn: string;
  summaryEl: string;
  summaryEn: string;
  internalHref: string;
  internalLabelEl: string;
  internalLabelEn: string;
  externalHref?: string;
  externalLabelEl?: string;
  externalLabelEn?: string;
  secondaryHref?: string;
  secondaryLabelEl?: string;
  secondaryLabelEn?: string;
}

export const PRESS_CREDITS: PressCreditItem[] = [
  {
    id: 'poetry-expo-27',
    year: '2026',
    venue: 'Poetry Expo 27',
    workTitleEl: 'Ετερόφωτοι ήλιοι × Foggy Morning',
    workTitleEn: 'Suns of Borrowed Light × Foggy Morning',
    summaryEl:
      'Δίγλωσση ποιητική παρουσίαση σε συνδυασμό με την πρωτότυπη ορχηστρική σύνθεση Foggy Morning (meizonlogos) πάνω στην τεχνητή νοημοσύνη, την αντανάκλαση και τα είκοσι ένα γραμμάρια.',
    summaryEn:
      'Bilingual showcase poem paired with the original instrumental composition Foggy Morning (meizonlogos) exploring synthetic suns, algorithmic reflection, and our twenty-one grams.',
    internalHref: '/poems/eterofotoi-ilioi',
    internalLabelEl: 'Ανάγνωση ποιήματος',
    internalLabelEn: 'Read bilingual poem',
    externalHref: 'https://soundcloud.com/meizonlogos/foggy-morning',
    externalLabelEl: 'Ακρόαση Foggy Morning (SoundCloud) ↗',
    externalLabelEn: 'Listen: Foggy Morning (SoundCloud) ↗',
  },
  {
    id: 'pause-art-mag',
    year: '2017',
    venue: 'Pause Art Mag',
    workTitleEl: 'Προϊ-ον',
    workTitleEn: 'Product / Being',
    summaryEl:
      'Πρώτη δημοσίευση (Ιούνιος 2017) του ιδρυτικού ποιητικού μανιφέστου για τη διττή φύση της τέχνης ως αυστηρά σχεδιασμένου προϊόντος και ζωντανού όντος χωρίς ημερομηνία λήξης.',
    summaryEn:
      'First publication (June 2017) of the foundational ars poetica examining art’s dual nature as an engineered product and a living being with no expiration date.',
    internalHref: '/poems/proi-on',
    internalLabelEl: 'Ανάγνωση ποιήματος',
    internalLabelEn: 'Read bilingual poem',
    externalHref: 'http://www.pause-artmag.gr/2017/06/blog-post_23.html',
    externalLabelEl: 'Αρχική δημοσίευση: Pause Art Mag ↗',
    externalLabelEn: 'Original publication: Pause Art Mag ↗',
  },
  {
    id: 'olon-502-archive',
    year: '2017–2027',
    venue: 'ΩΛΟΝ 502',
    workTitleEl: 'Ανεξάρτητο δίγλωσσο αρχείο',
    workTitleEn: 'Independent bilingual literary & audiovisual archive',
    summaryEl:
      '8 δημοσιευμένα ποιήματα, 3 πλήρεις δημοσιεύσεις, 3 ηχητικές σπουδές δωματίου, 4 αρχειακές μονοχρωματικές πλάκες & 55 φωτογραφίες EXIF (@Sipno) και σύστημα 40 τροχιακών συμβόλων.',
    summaryEn:
      '8 published poems, 3 unabridged prose publications, 3 chamber sound studies, 4 archival monochrome plates & 55 EXIF photographs (@Sipno), and a 40-symbol orbital system.',
    internalHref: '/poems',
    internalLabelEl: 'Ποιήματα',
    internalLabelEn: 'Poems',
    secondaryHref: '/other-arts',
    secondaryLabelEl: 'Άλλες Τέχνες',
    secondaryLabelEn: 'Other Arts',
  },
];

export const PRESS_SAMPLE_POEM_SLUGS = ['eterofotoi-ilioi', 'proi-on'] as const;

export function getPressSamplePoems(): PoemCatalogItem[] {
  return PRESS_SAMPLE_POEM_SLUGS.map((slug) => getPoemFromCatalog(slug)).filter(
    (item): item is PoemCatalogItem => Boolean(item),
  );
}

export interface PressSoundCloudLink {
  id: string;
  titleEl: string;
  titleEn: string;
  kindEl: string;
  kindEn: string;
  noteEl: string;
  noteEn: string;
  url: string;
}

export const PRESS_SOUNDCLOUD_LINKS: PressSoundCloudLink[] = [
  {
    id: 'foggy-morning',
    titleEl: 'Foggy Morning',
    titleEn: 'Foggy Morning',
    kindEl: 'Πρωτότυπο soundtrack · Poetry Expo 27',
    kindEn: 'Original soundtrack · Poetry Expo 27',
    noteEl:
      'Ορχηστρική boom-bap λούπα του meizonlogos που συνοδεύει το ποίημα «Ετερόφωτοι ήλιοι».',
    noteEn:
      'Instrumental boom-bap loop by meizonlogos paired with the poem “Suns of Borrowed Light”.',
    url: 'https://soundcloud.com/meizonlogos/foggy-morning',
  },
  {
    id: 'sounds-of-mine',
    titleEl: 'Sounds of mine',
    titleEn: 'Sounds of mine',
    kindEl: 'Επιμελημένη λίστα αναπαραγωγής',
    kindEn: 'Curated playlist',
    noteEl:
      'Επιλογή από boom-bap παραγωγές και σπουδές δωματίου από το αρχείο Sipno / meizonlogos.',
    noteEn:
      'Selected boom-bap productions and chamber loop studies from the Sipno / meizonlogos archive.',
    url: 'https://soundcloud.com/meizonlogos/sets/sounds-of-mine',
  },
  {
    id: 'meizonlogos-profile',
    titleEl: 'Sipno / meizonlogos',
    titleEn: 'Sipno / meizonlogos',
    kindEl: 'Επίσημο προφίλ SoundCloud',
    kindEn: 'Official SoundCloud artist archive',
    noteEl: 'Πλήρης κατάλογος ηχητικών κομματιών και σκίτσων.',
    noteEn: 'Complete catalog of audio loops, instrumentals, and sketches.',
    url: 'https://soundcloud.com/meizonlogos',
  },
];

export const PRESS_STILLS = {
  portrait: {
    src: '/media/about/fotis-portrait.png',
    width: 328,
    height: 328,
    downloadName: 'fotios-pastrakis-portrait.png',
    titleEl: 'Πορτρέτο δημιουργού — Φώτιος Παστράκης',
    titleEn: 'Creator portrait — Fotios Pastrakis',
    captionEl: 'Μονοχρωματική λήψη · © Φώτιος Παστράκης / ΩΛΟΝ 502',
    captionEn: 'Monochrome portrait · © Fotios Pastrakis / ΩΛΟΝ 502',
  },
  banner: {
    el: {
      src: '/og/press.png',
      downloadName: 'olon-502-press-banner-el.png',
      label: 'Λήψη Banner Τύπου 1200×630 (PNG)',
    },
    en: {
      src: '/og/en/press.png',
      downloadName: 'olon-502-press-banner-en.png',
      label: 'Download Press Banner 1200×630 (PNG)',
    },
  },
  plates: PHOTOGRAPHY_CATALOG,
  creditEl: `© ${CANONICAL_AUTHOR.el} / ΩΛΟΝ 502`,
  creditEn: `© ${CANONICAL_AUTHOR.en} / ΩΛΟΝ 502`,
  fiveHundredPxUrl: 'https://500px.com/p/sipno',
} as const;
