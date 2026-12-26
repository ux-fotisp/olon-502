import { parseWlonMdx } from '../lib/wlon-mdx';

export interface DoubleDiamondPhase {
  index: number;
  romanEn: string;
  romanEl: string;
  modeEn: string;
  modeEl: string;
  labelEn: string;
  labelEl: string;
  headingEn: string;
  headingEl: string;
  bodyEn: string;
  bodyEl: string;
}

const rawAboutFiles = import.meta.glob('../content/about/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const parsedAbout =
  Object.values(rawAboutFiles)
    .map((raw) => parseWlonMdx(raw))
    .find((rec) => rec.status === 'published') ?? null;

function splitTitleAndSubtitle(full: string, fallbackTitle: string, fallbackSub: string) {
  const m = full.match(/^([^(]+)\(([^)]+)\)\s*$/);
  if (!m) return { title: fallbackTitle, subtitle: fallbackSub };
  return { title: m[1].trim(), subtitle: m[2].trim() };
}

function parseFourPhases(body: string): Array<{ heading: string; text: string }> {
  const blocks = body
    .trim()
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.slice(0, 4).map((block) => {
    const lines = block.split('\n');
    const rawHeading = lines[0].replace(/^\*\*|\*\*$/g, '').trim();
    const text = lines.slice(1).join(' ').trim();
    return { heading: rawHeading, text };
  });
}

const enSplit = splitTitleAndSubtitle(
  parsedAbout?.titleEn ?? '',
  'About Me',
  'Landscape Double Diamond — 4 Phases',
);
const elSplit = splitTitleAndSubtitle(
  parsedAbout?.titleEl ?? '',
  'Σχετικά με εμένα',
  'Οριζόντιο Διπλό Διαμάντι — 4 Φάσεις',
);

export const ABOUT_PAGE_META = {
  titleEn: enSplit.title,
  titleEl: elSplit.title,
  subtitleEn: enSplit.subtitle,
  subtitleEl: elSplit.subtitle,
};

export const ABOUT_SEO_META = {
  authorEl: 'Φώτιος Παστράκης' as const,
  authorEn: 'Fotios Pastrakis' as const,
  descriptionEl:
    parsedAbout?.descriptionEl ??
    'Δίγλωσσο αρχείο και δημιουργική πρακτική του Φωτίου Παστράκη σε μονοχρωματικές οπτικοακουστικές λούπες, ποίηση, μουσική, UX design και έρευνα HCI.',
  descriptionEn:
    parsedAbout?.descriptionEn ??
    'Bilingual archive and creative practice of Fotios Pastrakis across monochromatic audiovisual loops, poetry, music, UX design, and HCI research.',
  tags: parsedAbout?.tags ?? [
    'Fotios Pastrakis',
    'Φώτιος Παστράκης',
    'double diamond',
    'bilingual poetry',
    'UX design',
    'HCI',
  ],
};

const enPhases = parsedAbout?.bodyEn ? parseFourPhases(parsedAbout.bodyEn) : [];
const elPhases = parsedAbout?.bodyEl ? parseFourPhases(parsedAbout.bodyEl) : [];

const PHASE_SCAFFOLD = [
  {
    index: 0,
    romanEn: 'I',
    romanEl: 'Ι',
    modeEn: 'Diverge',
    modeEl: 'Απόκλιση',
    labelEn: 'I. Origins',
    labelEl: 'Ι. Αφετηρίες',
    defaultHeadingEn: 'I. Diverge — Origins',
    defaultHeadingEl: 'Ι. Απόκλιση — Αφετηρίες',
    defaultBodyEn:
      "I build quiet, rhythmic architectures out of light, invisible ink, and sound. Raised in Thessaloniki, I followed the path of another 90s kid who barely touched analog yet lived inside the digital—back when one CD changed three or four hands and you hunted down an intact street poster just to hang it in your room. Long before I had labels for any craft, I was catching the raw stillness of a camera lens, watching foggy mornings settle over Kastoria's frozen lake, and chopping dusty boom-bap drums into physical beats while chasing a rhythm that existed before algorithms told us what to hear.",
    defaultBodyEl:
      'Χτίζω ήσυχες, ρυθμικές αρχιτεκτονικές από φως, αόρατο μελάνι και ήχο. Μεγαλωμένος στη Θεσσαλονίκη, ακολούθησα τη διαδρομή ενός ακόμη παιδιού των 90s που μόλις και μετά βίας άγγιξε το αναλογικό, μα έζησε μέσα στο ψηφιακό — τότε που ένα CD άλλαζε τρία και τέσσερα χέρια και κυνηγούσες μια άθικτη αφίσα στον δρόμο μόνο και μόνο για να την κρεμάσεις στο δωμάτιό σου. Πολύ πριν βάλω ετικέτες σε οποιαδήποτε τέχνη, αιχμαλώτιζα την ωμή ακινησία μέσα από τον φακό, κοιτούσα τα ομιχλώδη πρωινά να απλώνονται πάνω στην παγωμένη λίμνη της Καστοριάς και έκοβα σκονισμένα boom-bap τύμπανα σε χειροπιαστά beats, κυνηγώντας έναν ρυθμό που υπήρχε πριν μας πουν οι αλγόριθμοι τι να ακούσουμε.',
  },
  {
    index: 1,
    romanEn: 'II',
    romanEl: 'ΙΙ',
    modeEn: 'Converge',
    modeEl: 'Σύγκλιση',
    labelEn: 'II. Method',
    labelEl: 'ΙΙ. Μέθοδος',
    defaultHeadingEn: 'II. Converge — Method',
    defaultHeadingEl: 'ΙΙ. Σύγκλιση — Μέθοδος',
    defaultBodyEn:
      'Over time, those scattered obsessions hardened into method. I learned to cut sharp hip-hop verses against the snare, compose stark static graphics, and untangle complex systems as a UX designer and HCI researcher. None of those fields ever replaced the last; each one left behind a stubborn instinct I still refuse to trade away. Photography taught me to hunt for symmetry inside chaos; lyricism taught me the exact weight of a single syllable; production gave me the patience to compose in loops; and design turned into a quiet war on cognitive noise—stripping away everything decorative until only what holds tension survives.',
    defaultBodyEl:
      'Με τον καιρό, εκείνες οι σκόρπιες εμμονές έδεσαν σε μέθοδο. Έμαθα να κόβω αιχμηρούς hip-hop στίχους πάνω στο ταμπούρο, να συνθέτω λιτά στατικά γραφικά και να ξεμπλέκω πολύπλοκα συστήματα ως UX designer και ερευνητής αλληλεπίδρασης ανθρώπου-υπολογιστή. Κανένα από αυτά τα πεδία δεν αντικατέστησε το προηγούμενο· το καθένα άφησε πίσω του ένα πεισματάρικο ένστικτο που ακόμη αρνούμαι να ανταλλάξω. Η φωτογραφία μου έμαθε να αναζητώ τη συμμετρία μέσα στο χάος· η στιχουργική μου έμαθε το ακριβές βάρος της κάθε συλλαβής· η μουσική παραγωγή μου έδωσε την υπομονή να συνθέτω σε λούπες· και το design έγινε ένας ήσυχος πόλεμος ενάντια στον γνωστικό θόρυβο — αφαιρώντας καθετί διακοσμητικό, ώσπου να επιβιώσει μόνο ό,τι κρατά ένταση.',
  },
  {
    index: 2,
    romanEn: 'III',
    romanEl: 'ΙΙΙ',
    modeEn: 'Diverge',
    modeEl: 'Απόκλιση',
    labelEn: 'III. Friction',
    labelEl: 'ΙΙΙ. Τριβή',
    defaultHeadingEn: 'III. Diverge — Friction',
    defaultHeadingEl: 'ΙΙΙ. Απόκλιση — Τριβή',
    defaultBodyEn:
      'My high school teachers once told me I never learned how to write—and yet here you are, reading me. I never believed art should be a harmless filler or plastic keys that are touched without touching back. To me, every work sits on a razor edge: part engineered product with exact technical discipline, part living being that refuses commercial sheet music and stays in a drawer without an expiration date. Much of what I make lives inside that friction—between measure and rawness, between the twenty-one grams we carry and the synthetic suns we build, questioning what stays self-lit once machines start mirroring our voice.',
    defaultBodyEl:
      'Οι καθηγητές μου στο λύκειο μου έλεγαν κάποτε πως δεν έμαθα να γράφω — κι όμως τώρα με διαβάζεις. Ποτέ δεν πίστεψα πως η τέχνη πρέπει να είναι ένα ανώδυνο filler ή πλαστικά πλήκτρα που αγγίζονται χωρίς να αγγίζουν. Για μένα, κάθε έργο στέκεται στην κόψη: εν μέρει σχεδιασμένο προϊόν με αυστηρή τεχνική πειθαρχία, εν μέρει ζωντανό ον που αρνείται τις εμπορικές παρτιτούρες και μένει σε κάποιο συρτάρι χωρίς ημερομηνία λήξης. Μεγάλο μέρος όσων φτιάχνω ζει μέσα σε αυτή την τριβή — ανάμεσα στο μέτρο και την ωμότητα, ανάμεσα στα είκοσι ένα γραμμάρια που κουβαλάμε και στους τεχνητούς ήλιους που κατασκευάζουμε, αναρωτώμενο τι μένει αυτόφωτο όταν οι μηχανές αρχίζουν να καθρεφτίζουν τη φωνή μας.',
  },
  {
    index: 3,
    romanEn: 'IV',
    romanEl: 'ΙV',
    modeEn: 'Converge',
    modeEl: 'Σύγκλιση',
    labelEn: 'IV. Synthesis',
    labelEl: 'IV. Σύνθεση',
    defaultHeadingEn: 'IV. Converge — Synthesis',
    defaultHeadingEl: 'IV. Σύγκλιση — Σύνθεση',
    defaultBodyEn:
      'Today, those fragments lock into one continuous line: monochromatic audiovisual loops, bilingual poetry, music, and spoken-word narration. Across aliases and years, the tools kept shifting, yet the impulse never did—filling and subtracting until a verse, a drum pocket, and a geometric ring move on the same clockwork breath. This space is not a polished highlight reel; it is an open archive of everything that survived the cut, built to be listened to slowly and read without rush. Follow the line from end to end, and you are looking at the whole and the nothing I keep trying to balance—one frame, one measure, one silence at a time.',
    defaultBodyEl:
      'Σήμερα, εκείνα τα θραύσματα κλειδώνουν σε μία ενιαία γραμμή: μονοχρωματικές οπτικοακουστικές λούπες, δίγλωσση ποίηση, μουσική και αφήγηση. Ανάμεσα σε ψευδώνυμα και χρόνια, τα εργαλεία άλλαζαν διαρκώς, μα η παρόρμηση έμεινε ίδια — να γεμίζω και να αφαιρώ, ώσπου ένας στίχος, ένα drum pocket και ένας γεωμετρικός δακτύλιος να κινούνται στην ίδια ωρολογιακή ανάσα. Αυτός ο χώρος δεν είναι ένα γυαλισμένο highlight reel· είναι ένα ανοιχτό αρχείο όσων επέζησαν από το μοντάζ, φτιαγμένο για να ακούγεται αργά και να διαβάζεται χωρίς βιασύνη. Ακολούθησε τη γραμμή από άκρη σε άκρη και θα δεις το όλον και το τίποτα που προσπαθώ διαρκώς να ισορροπήσω — ένα καρέ, ένα μέτρο, μία σιωπή τη φορά.',
  },
];

export const DOUBLE_DIAMOND_PHASES: DoubleDiamondPhase[] = PHASE_SCAFFOLD.map((s, idx) => ({
  index: s.index,
  romanEn: s.romanEn,
  romanEl: s.romanEl,
  modeEn: s.modeEn,
  modeEl: s.modeEl,
  labelEn: s.labelEn,
  labelEl: s.labelEl,
  headingEn: enPhases[idx]?.heading || s.defaultHeadingEn,
  headingEl: elPhases[idx]?.heading || s.defaultHeadingEl,
  bodyEn: enPhases[idx]?.text || s.defaultBodyEn,
  bodyEl: elPhases[idx]?.text || s.defaultBodyEl,
}));
