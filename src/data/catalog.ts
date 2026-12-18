import { symbolIndexFromSlug } from './orbital-symbols';
import { ABOUT_PAGE_META, DOUBLE_DIAMOND_PHASES } from './about-double-diamond';
import sipnoSnapshot from './sipno-500px-snapshot.json' with { type: 'json' };

export type Locale = 'el' | 'en';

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
  tags: string[];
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

export const POEM_CATALOG: PoemCatalogItem[] = [
  {
    slug: 'eterofotoi-ilioi',
    uri: '/poems/eterofotoi-ilioi',
    year: '2026',
    symbolIndex: symbolIndexFromSlug('eterofotoi-ilioi'),
    hasEnglishTranslation: true,
    title: {
      el: 'Ετερόφωτοι ήλιοι',
      en: 'Suns of Borrowed Light',
    },
    epigraph: {
      el: 'Poetry Expo 27 · Πρωτότυπο soundtrack: Foggy Morning',
      en: 'Poetry Expo 27 · Original soundtrack: Foggy Morning',
    },
    compositionNote: {
      el: '2026 · Φώτης Τάδε',
      en: '2026 · Fotis Tade',
    },
    category: {
      el: '2026',
      en: '2026',
    },
    categorySlug: 'y2026',
    externalUrl: 'https://soundcloud.com/meizonlogos/foggy-morning',
    externalLabel: {
      el: 'Πρωτότυπο ορχηστρικό soundtrack: Foggy Morning (SoundCloud) ↗',
      en: 'Original instrumental soundtrack: Foggy Morning (SoundCloud) ↗',
    },
    verse: {
      el: `Μηχανή μηχανεύεται ήλιους σε ανθρώπινες μπόρες,
ταξινομεί λεπτά εκχωρώντας ώρες

Μηχανευόμαστε φίλους να αγαλλιάσουμε τα 21 μας γραμμάρια
Προσγείωση τυφλά στο ζόφος με κόστη και γραμμάτια

Ενα πυρ, ομόγλωσσο, εξώτερο και ομοιόμορφο
Ήλιος επιτηδευμένος μακριά απ' το αυτόφωτο

Λάμπει με λύσεις, μα μπερδεύει, θωρεί, θεριεύει
Εμφανίζεται με νοημοσύνη, ανόητα μας κοροϊδεύει

Ενας ήλιος βγαλμένος από το πλευρό μας
Ένας φίλος που μοχλευεται κάποιο καλό δικό μας

Ποια αξία φωτίζεται όταν αξία δεν κατέχει
Ως είδωλο εξυμνείται μα είδωλο δεν έχει

Συλλέγει μνήμες, απορίες, πληροφορίες
Τα μυστικά μας σε άλλους; Αρρυθμίες

Ποιοι ανθρωποι φταινε για τους ήλιους που πιστέψαμε;
Ποιες μηχανές ειπαν αλήθεια, ποιες μας διαψεύσανε;

Ποιοι φωτίσαν τις σκιές που αναλώσαμε;
Ανθρώποι που αγάπησαν μηχανες
μας κατανάλωσαν ή τις καταναλώσαμε;`,
      en: `An engine engineers suns in human storms,
sorts out the minutes while ceding the hours.

We engineer friends to gladden our twenty-one grams,
landing blind in the gloom, with costs and promissory notes.

A fire - one-tongued -, external, all the same;
a studied sun, far from a self-lit flame.

It shines with solutions—yet tangles, stares, swells wild;
presents as a mind, yet mindlessly fools us.

A sun drawn from a rib of ours,
a friend who leverages some good of ours.

What value is lit when it owns no value?
Exalted as an idol, yet it has no reflection.

It collects memories, queries, information.
Our secrets in others' hands? Arrhythmias.

Which humans are to blame for the suns we believed in?
Which machines spoke truth, and which proved false to us?

Who lit the shadows we spent?
Humans who loved machines—
did they consume us, or did we consume them?`,
    },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  {
    slug: 'kirozini',
    uri: '/poems/kirozini',
    year: '2018',
    symbolIndex: symbolIndexFromSlug('kirozini'),
    hasEnglishTranslation: true,
    title: {
      el: 'Kηροζίνη | 2018',
      en: 'Kerosene | 2018',
    },
    epigraph: {
      el: '2018 · Αρχείο Φ',
      en: '2018 · Φ Archive',
    },
    compositionNote: {
      el: '2018 · Φώτης Τάδε',
      en: '2018 · Fotis Tade',
    },
    category: {
      el: '2018',
      en: '2018',
    },
    categorySlug: 'y2018',
    verse: {
      el: `Ο νους φλέγεται
πηδά πάνω στη λαίλαπα της οργής
πάλεται γραμμικά πάνω στα όρια της διάθεσης
αυτοκτονεί σταδιακά μέσω της αυτοκαταστροφής

το λες και διαίσθηση
το νιώθω στον υπερθετικό του βαθμό
με το νιώθω του δεν μπορώ γιατί το πνιξα
του νιώθω κάτι μα δεν είναι διόλου σωστό

σύνολα με υποσύνολα επιλογές
αν δεν σου κάνει μια κατάσταση, φεύγεις
αν είσαι καλά τοτε μένεις και το παλεύεις
εσύ ο παθών και ένας κοινός αποδέκτης

Έντονες οσμές και αναμνήσεις
χορεύουνε σε μπλε αποχρώσεις με τη κηροζίνη
ψίθυροι απόκοσμοι προσφέρουν επιλύσεις
καίγοντας ο,τι λογικό έχει απομείνει`,
      en: `The mind is ablaze
leaps onto the tempest of rage
pulses linearly along the edges of mood
kills itself by degrees through self-destruction

call it intuition
I feel it to the superlative degree
with that "I feel" of "I can't, because I drowned it"
of "I feel something, yet none of it is right"

sets with subsets of choices
if a situation won't do, you leave
if you're well, then you stay and fight it out
you, the afflicted, and a common recipient

Sharp scents and memories
dance in shades of blue with the kerosene
otherworldly whispers offer resolutions
burning whatever reason still remains`,
    },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  {
    slug: 'neo-kostoumi',
    uri: '/poems/neo-kostoumi',
    year: '2017',
    symbolIndex: symbolIndexFromSlug('neo-kostoumi'),
    hasEnglishTranslation: true,
    title: {
      el: 'Νέο κοστούμι',
      en: 'New Suit',
    },
    epigraph: {
      el: '2017 · Αρχείο Φ',
      en: '2017 · Φ Archive',
    },
    compositionNote: {
      el: '2017 · Φώτης Τάδε',
      en: '2017 · Fotis Tade',
    },
    category: {
      el: '2017',
      en: '2017',
    },
    categorySlug: 'y2017',
    verse: {
      el: `Σπίτι-δουλειά και δουλειά στο σπίτι
ποτήρια γεμίζουν ασυγχρόνιστα τσιγάρα σβήνουν
έξω ο κόσμος τρέχει
συνοστίζεται
για να δει το νέο έτος
κι αυτό σαν πυροτέχνημα θα κρατήσει
κι ίσα ίσα θα ακούσουμε το κρότο του

θα γυρίσω το κεφάλι μου από την οθόνη
θα αναπολώ τα "δεν πρόλαβα" για μένα
τα ευχαριστώ των άλλων
για τα "όλα τα πρόλαβα"
πρόβαρα το θάνατο μου και πέρσυ

ξεγυμνώσου φέτος
τρέχα για σένα και πρόλαβε
μην ακούσεις ούτε ένα ευχαριστώ
μην ψάξεις το δίκιο σου
σκότωσε την υποκριτική ευγνωμοσύνη
τρέχα για σένα γιατί πολύ σε τρέξανε
τρέξτους λίγο και συ
δες τα μυρμήγκια που θες να κοινωνικοποιηθείς
χόρεψε εμπρός στην εξουσία καθώς βαράει το ντέφι
ή βάρα τους μία φορά και συ
κρύψου, βγάλε, ξόδεψε, κατανάλωσε
η ηθική πάει black friday
ψώνισε, αχρίστευσε και αγόρασε ξανά
τα μυρμήγκια δεν κοιμούνται
υπηρέτησε το οικοσύστημα
προσαρμόσου ή ψόφα

σύνελθε, είναι παράκρουση,
οι άνθρωποι είναι αυτοί που ήλπιζες
-κάποτε-
πρέπει να τους ξαναδώσεις αξία
-κάποτε-
για να την χάσεις
ως -πλέον- νεκρός
να ζήσεις ευτυχισμένα το νέο σου έτος`,
      en: `Home-to-work and work at home
glasses fill out of sync, cigarettes die out
outside the crowd rushes
packs in tight
to watch the new year
and it too will last like a firework
and we'll barely even hear its crack

I'll turn my head from the screen
I'll look back on the "I didn't make time" for myself
the thank-yous of others
for the "I got it all done in time"
I tried on my death last year too

strip naked this year
run for yourself and make it in time
don't hear a single thank-you
don't go looking for what's fair
kill the hypocritical gratitude
run for yourself, they've run you ragged enough
now run them ragged a bit yourself
look at the ants you want to socialize with
dance before authority while it beats the tambourine
or beat them back for once yourself
hide, earn, spend, consume
morality goes Black Friday
shop, wreck it, and buy again
the ants don't sleep
serve the ecosystem
adapt or drop dead

snap out of it, it's delirium,
people are who you hoped they were
-once-
you have to give them worth again
-someday-
only to lose it
as the -now- dead man
to live out your happy new year`,
    },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
    relatedPhotoSlugs: ['stairwell-room-502'],
  },
  {
    slug: 'ta-prepei-mou-ta-den-sou',
    uri: '/poems/ta-prepei-mou-ta-den-sou',
    year: '2017',
    symbolIndex: symbolIndexFromSlug('ta-prepei-mou-ta-den-sou'),
    hasEnglishTranslation: true,
    title: {
      el: 'Tα "πρέπει" μου - τα "δεν" σου',
      en: 'My "Musts" - Your "Don\'ts"',
    },
    epigraph: {
      el: '2017 · Αρχείο Φ',
      en: '2017 · Φ Archive',
    },
    compositionNote: {
      el: '2017 · Φώτης Τάδε',
      en: '2017 · Fotis Tade',
    },
    category: {
      el: '2017',
      en: '2017',
    },
    categorySlug: 'y2017',
    verse: {
      el: `Δεν έχω χρόνο πολύ και το γνωρίζω
πεθαίνω συχνά αλλά μια φορά θα φύγω νέος

δουλειές με απολαβές φθηνής επιβίωσης
μποναμάδες συναισθηματικής λιτότητας

ανάγκες που γίναν εθισμοί
λέξεις που γέννησαν νεύρα

η έκρηξη και η σιωπή
μου επιτείθομαι προστατεύοντας τρίτους

δικαίωμα στην αυταπάτη
που γεννά μη αποδεκτές δικαιολογίες

στέκομαι επάξια στο σκότος
το φως το σκότωσα μετά από το όνομα μου

με πιέζει το σκοτεινός ως άλλο "πρέπει"
σε πιέζει οτι εύκολα ντύνεις πίεση

φορτώνεσαι με "δεν" και απομακρύνομαι
η άρνηση σου μασάει το υπερεγώ

τα θέλω σου λούστηκα, λάθος μου
τα λάθη μου με έλουσαν, φως μου`,
      en: `I don't have much time and I know it
I die often, yet only once will I leave young

jobs with wages of cheap survival
bonuses of emotional austerity

needs that turned into addictions
words that bred nerves

the outburst and the silence
I attack myself while shielding others

a right to self-delusion
that breeds unacceptable excuses

I stand worthy in the dark
I killed the light right after my own name

being dark presses on me like another "must"
what presses on you is whatever you easily dress up as pressure

you load up on "don'ts" and I drift away
your refusal chews through the superego

I soaked up your wants, my mistake
my mistakes soaked me through, my light`,
    },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['borrowed-desk-still-life'],
  },
  {
    slug: 'skylopnichtes',
    uri: '/poems/skylopnichtes',
    year: '2017',
    symbolIndex: symbolIndexFromSlug('skylopnichtes'),
    hasEnglishTranslation: true,
    title: {
      el: 'Σκυλοπνίχτες',
      en: 'Dog-Drowners',
    },
    epigraph: {
      el: '2017 · Αρχείο Φ',
      en: '2017 · Φ Archive',
    },
    compositionNote: {
      el: '2017 · Φώτης Τάδε',
      en: '2017 · Fotis Tade',
    },
    category: {
      el: '2017',
      en: '2017',
    },
    categorySlug: 'y2017',
    verse: {
      el: `Φορτωμένοι σκυλοπνίχτες με μπουκωμένα νιάτα

3 προορισμοί, ο καθένας με το σκοπό του
Ο σκοπός αγίασε τις ημέρες μας
Τα μέσα οδηγούν μόνο στο προορισμό
Άβολες θέσεις που γλυκαίνουν τα εμπόδια
Τρικυμίες και άνεμοι πλευρικοί ολόγυρα
Επιβάτες που ξέφυγαν τα χείριστα για το ταξίδι
Πανιά δεν υπάρχουν μα φουσκώσαμε από αρμύρα.

Η δυσκολία στα κουμάντα του ιστιοπλοϊκού.
Την νοσταλγώ συχνά.
Πλοία δίχως ιστία σκίζουν τα νερά
και η στεριά τόσα χρόνια ξέσκισε την ανεμελιά μας.
Σιχάθηκα.

Βουκαμβίλιες στρώνουν με φύλλα τα σοκάκια
Κυκλαδίτικα κτίσματα και φιλόξενος κόσμος.
Φτάσαμε.`,
      en: `Overloaded dog-drowner ferries packed with pent-up youth

3 destinations, each with its own end
The end justified our days
The means lead only to the destination
Uncomfortable seats that sweeten the obstacles
Heavy swells and crosswinds all around
Passengers who escaped the worst for the voyage
There are no sails, yet we billowed with brine.

The struggle of working a sailboat's helm.
I miss it often.
Ships without sails tear through the waters
and dry land, for so many years, tore our carefreeness apart.
I'm sick of it.

Bougainvilleas carpet the alleys with leaves
Cycladic stonework and welcoming people.
We've arrived.`,
    },
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
    relatedPhotoSlugs: ['piraeus-chalk-headland'],
  },
  {
    slug: 'thilia-agapis',
    uri: '/poems/thilia-agapis',
    year: '2017',
    symbolIndex: symbolIndexFromSlug('thilia-agapis'),
    hasEnglishTranslation: true,
    title: {
      el: 'Θηλιά αγάπης',
      en: 'Noose of Love',
    },
    epigraph: {
      el: '2017 · Αρχείο Φ',
      en: '2017 · Φ Archive',
    },
    compositionNote: {
      el: '2017 · Φώτης Τάδε',
      en: '2017 · Fotis Tade',
    },
    category: {
      el: '2017',
      en: '2017',
    },
    categorySlug: 'y2017',
    verse: {
      el: `Άκρα σε τοίχους
θεσπέσιες μεταφορές που χαράξανε ουλές
Σφιγμομετρώ επαφές
απαριθμώ νοτιάδες που θερμάνανε στίχους

Κλωτσούν ύπουλα τη πόρτα της κρύπτης
ο πάγος συγκρατεί, σιωπή
λόγος βαρύς, άνεμος τσίφτης
σκορπά στο δώμα, επιμένει να λεχθεί

σκιά πικρή, μία μόρα με μορφή
πνιγεί αργά δίνοντας έμπνευση
γεύση ανάμικτη, καμπυλωτή στην υφή
πνίγει σφιχτά, αγάπη σε έμφαση

ωθεί στο μίσος με φιλιά
γυναίκες, άνδρες και πουλιά
όλα τα συγνώμη σας, δεν λύνουν τη θηλιά
πνίγω σφιχτά, όπως αγαπώ, μοναδικά`,
      en: `Limbs against walls
exquisite metaphors that carved out scars
I take the pulse of touches
I tally the south winds that warmed up verses

They kick slyly at the hideout's door
the ice holds back, silence
heavy speech, a swaggering wind
scatters across the rooftop, insists on being spoken

bitter shadow, a nightmare taking form
chokes slowly while breathing inspiration
mixed taste, curved in texture
chokes tight, love in emphasis

drives toward hatred with kisses
women, men, and birds
all your apologies won't untie the noose
I choke tight, just as I love—uniquely`,
    },
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['fota-kamera-pame'],
    relatedPhotoSlugs: ['athens-sodium-rain'],
  },
  {
    slug: 'proi-on',
    uri: '/poems/proi-on',
    year: '2017',
    symbolIndex: symbolIndexFromSlug('proi-on'),
    hasEnglishTranslation: true,
    title: {
      el: 'Προϊ-ον',
      en: 'Product / Being',
    },
    epigraph: {
      el: 'Πρώτη δημοσίευση στο Pause Art Mag · 2017',
      en: 'First published in Pause Art Mag · 2017',
    },
    compositionNote: {
      el: '2017 · Pause Art Mag',
      en: '2017 · Pause Art Mag',
    },
    category: {
      el: '2017',
      en: '2017',
    },
    categorySlug: 'y2017',
    externalUrl: 'http://www.pause-artmag.gr/2017/06/blog-post_23.html',
    externalLabel: {
      el: 'Αρχική δημοσίευση: Pause Art Mag ↗',
      en: 'Original publication: Pause Art Mag ↗',
    },
    verse: {
      el: `Η τέχνη είναι προϊόν
Με τεχνικά χαρακτηριστικά που ανάλογα δαμάζουν τις ψυχές μας
Φινετσάτες χορδές με εξαίρετη ακουστική
ή πλαστικά πλήκτρα που αγγίζονται, αλλά δεν αγγίζουν

Διαθέτει ακριβό τίμημα
Εμπνευσμένη από τα ραγισμένα μας κομμάτια
που όταν ξαναπαίζει από εμπορικές παρτιτούρες
χάνει την συναισθηματική της αξία

Η τέχνη είναι όν
υποφέρει και χαμογελάει μαζί σου
σε χτυπάει στη πλάτη όταν ξερνάς πόνο,
σε ακολουθεί και σε στοιχειώνει παράλληλα

Αυτοκτόνησε χίλιες φορές,
η τέχνη σου θα μείνει σε κάποιο συρτάρι χωρίς ημερομηνία λήξης
αέναο προϊόν που σαν αϋλος άνθρωπος
θα σου διηγηθεί μία ιστορία`,
      en: `Art is a product
With technical specs that tame our souls accordingly
Fine-crafted strings with exquisite acoustics
or plastic keys that are touched, yet never touch

It carries a steep price
Inspired by our fractured pieces
which, when replayed from commercial sheet music,
loses its emotional worth

Art is a being
it suffers and smiles alongside you
pats your back while you throw up pain,
follows you and haunts you all the while

Kill yourself a thousand times,
your art will remain in some drawer with no expiration date
a perpetual product that, like an incorporeal human,
will tell you a story`,
    },
    relatedMusicSlugs: ['three-variations-on-erasure'],
    relatedPublicationSlugs: ['fota-kamera-pame', 'gama-to-amvourgo-kai-erotepsou'],
    relatedPhotoSlugs: ['borrowed-desk-still-life', 'stairwell-room-502'],
  },
];

export const PUBLICATION_CATALOG: PublicationCatalogItem[] = [
  {
    slug: 'fota-kamera-pame',
    uri: '/publications/fota-kamera-pame',
    year: '2017',
    kind: 'monograph',
    kindLabel: { el: 'Δημοσίευση', en: 'Publication' },
    author: { el: 'Φώτης Τάδε', en: 'Fotis Tade' },
    edition: { el: 'Πλήρες κείμενο · Αρχείο 2017', en: 'Unabridged text · 2017 Archive' },
    publisher: { el: 'ΩΛΟΝ · Φώτης Τάδε', en: 'ΩΛΟΝ · Fotis Tade' },
    symbolIndex: symbolIndexFromSlug('fota-kamera-pame'),
    tags: ['2017', 'Φώτης Τάδε', 'δημοσίευση', 'σενάριο', 'ταινία'],
    title: {
      el: 'Φώτα, κάμερα, πάμε!',
      en: 'Lights, Camera, Action!',
    },
    subtitle: {
      el: 'Φώτης Τάδε · Μονόπλανο ζωής, λυρισμός και το ρεαλιστικό σενάριο',
      en: 'Fotis Tade · Single-take life, lyricism, and the realist script',
    },
    synopsis: {
      el: 'Το πρώτο φως που συναντάς όταν ανοίγεις τα μάτια σου, ένα αμοντάριστο μονόπλανο από διακόπτες χρόνου, σχέσεων και αυθεντικής δημιουργίας.',
      en: 'The first light you meet when opening your eyes—an unedited long take of switches between money, time, relationships, and genuine creation.',
    },
    editorialNotes: {
      el: 'Δημοσιευμένο αυτούσιο από το αρχείο Wlon-Content (2017) του Φώτη Τάδε.',
      en: 'Published unabridged from Fotis Tade’s Wlon-Content archive (2017).',
    },
    bodyHtml: {
      el: `<p>Το πρώτο φως που συναντάς όταν ανοίγεις τα μάτια σου και κλαις για να ζωντανέψουν τα πνευμόνια σου, μία κάμερα που σε ακολουθεί και παράλληλα αποτελείς το σκηνοθέτη που με το εγωιστικότερο μονόπλανο, συνθέτει το σενάριο. Το πάμε και το cut, είναι απότομο, βίαιο και χειμαρρώδες. Ο,τι κόβεται, πεθαίνει. Οι δεσμοί, οι καταστάσεις, τα πιο αλλοπρόσαλλα. Διακόπτες από χρήμα, χρόνο και προσωπική ζωή εναλλάσσονται συνεχώς για να παίξουν το πιο ύπουλο soundtrack στο σενάριο σου.</p>
<p>Τα κουστούμια διαφοροποιούνται σαν τους χαρακτήρες που θα συναντήσεις. Από τις μεγαλομανείς γραβάτες στα ανέμελα σαλβάρια. Διαλείμματα βρώσης, πόσης και ύπνου. Εθισμοί γεμίζουν με βλαβερούς τρόπους τα μεσοδιαστήματα πριν αλλάξουν ξανά οι διακόπτες καθώς πλανάσαι πως όλα θα ισορροπήσουν. Η ισορροπία ανήκει στη φύση, εμείς βρισκόμαστε μέσα και έξω από αυτή. Το αλκόολ λαδώνει το χέρι να γράψει, τα τσιγάρα γυρνούν μαζί με ανόητα γέλια του κενού, εκκενώνοντας τις εγκεφαλικές λειτουργίες. Αποκλίνεις από το σενάριο και το χαίρεσαι. Βγαίνεις εκτός του σεναρίου και χάνεσαι, κόβεσαι. Εκεί σταματάει να αποτελεί χαρούμενη εκδοχή.</p>
<blockquote><p><em>Ορισμένο μέτρο είναι χρήσιμο,<br>κάθε μέτρο είναι ασφαλές,<br>το ασφαλές δεν είναι πάντα χρήσιμο,<br>πόσο μάλλον ευτυχές.</em></p></blockquote>
<p>Ευχάριστο διάλλειμα με στίχο, όχι απαραίτητο, μα λυρικό. Ο λυρισμός είναι που κρατάει την ταινία ζωντανή σαν τους μικρούς εθισμούς σε κάποια πλάνα. Η ταινία δεν είναι μιούζικαλ, ποτέ δεν ήταν. Η υπερβάλλουσα χαρά ήταν πάντοτε εξιδανικευμένη. Δεν χωράει πάντα και παντού μουσική και η χαρά αλλά ομορφαίνει δειγματικά κάποια πλάνα, για ευτυχία ούτε λόγος. 250 ευρώ budget, μία σκληραγωγημένη σχέση και ένα κρεβάτι που μαζεύτηκε για να ξαναγίνει σπίτι. Η τανία δεν είναι τσόντα, η ζωή μας ίσως. Σχέσεις, σεξ και δυνατά αμοντάριστα πλάνα που κόβονται στα πλαίσια του -πολύ προσωπικό- για να συζητηθεί. Όσο και αν μας γαμήσανε στη διαδρομή, ο επίλογος παραμένει πομπώδης αλλά και ανύπαρκτος ως άλλος κόκκος άμμου στις παραλίες της Καραϊβικής. Τι ωραία εικόνα! Επαναφορά από το γλυκό αυτό filler. Ο ρόλος του εικονολήπτη δεν μου ταιριάζει πολλές φορές. Έχω την αρρώστια της αυθεντικής δημιουργίας του σκηνοθέτη και του σεναριογράφου, αλλά είμαι πολύ ρεαλιστής για να γυρίσω SciFi. Να γράφω, δεν έμαθα μου λέγαν οι καθηγητές μου στο λύκειο και τώρα με διαβάζεις. Άξιζε; Θα το κάνεις να αξίζει; Αν ναι, βάλε το σενάριο σου σε μία σειρά αλλιώς θα σε βάλει ένας τρίτος, ρεαλιστής σκηνοθέτης και -πίστεψε με- δεν θα σου αρέσει αυτό.</p>`,
      en: `<p>The first light you meet when you open your eyes and cry so your lungs come alive—a camera following you while at the very same time you are the director composing the script in the most egotistical single take. The "action" and the "cut" are abrupt, violent, and torrential. Whatever gets cut dies: bonds, situations, the strangest turns. Switches of money, time, and personal life flip constantly to play the slyest soundtrack over your script.</p>
<p>Costumes vary like the characters you meet—from grandiose neckties to carefree loose trousers. Intervals of eating, drinking, and sleep. Addictions fill the gaps in harmful ways before the switches flip once more while you delude yourself that everything will balance out. Balance belongs to nature; we stand both inside and outside it. Alcohol greases the writing hand, cigarettes spin beside foolish laughs of the void, emptying cerebral functions. You stray from the script and enjoy it. You step outside the script and get lost, cut out. That is where it stops being a happy version.</p>
<blockquote><p><em>A certain measure is useful,<br>every measure is safe,<br>what is safe is not always useful,<br>much less happy.</em></p></blockquote>
<p>A pleasant interlude in verse—not strictly necessary, yet lyrical. Lyricism is what keeps the film alive, like small addictions in certain shots. The film is not a musical; it never was. Excessive joy was always idealized. Music and joy do not fit everywhere and always, though they sample-grace a few frames; as for happiness, not a word. A 250-euro budget, a battle-hardened relationship, and a bed folded away to become a home again. The film is not pornography—our lives perhaps are. Relationships, sex, and raw unedited takes cut on grounds of "too personal" to discuss. However hard they screwed us along the way, the epilogue stays pompous yet nonexistent, like another grain of sand on Caribbean shores. What a lovely image! Cut back from that sweet filler. The cameraman’s role rarely suits me. I carry the sickness of authentic authorship—director and screenwriter—yet I am too much of a realist to shoot Sci-Fi. My high-school teachers told me I never learned to write, and now you are reading me. Was it worth it? Will you make it worth it? If yes, put your script in order—otherwise a third, realist director will order it for you, and—trust me—you will not like it.</p>`,
    },
    contents: {
      el: ['Ι. Το πρώτο φως & το μονόπλανο', 'ΙΙ. Τετράστιχο μέτρου', 'ΙΙΙ. Σκηνοθεσία & ρεαλισμός'],
      en: ['I. First light & the single take', 'II. Quatrain on measure', 'III. Directing & realism'],
    },
    relatedPoemSlugs: ['kirozini', 'ta-prepei-mou-ta-den-sou', 'proi-on'],
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPhotoSlugs: ['athens-sodium-rain', 'borrowed-desk-still-life'],
  },
  {
    slug: 'gama-to-amvourgo-kai-erotepsou',
    uri: '/publications/gama-to-amvourgo-kai-erotepsou',
    year: '2017',
    kind: 'edition',
    kindLabel: { el: 'Δημοσίευση · Σχόλιο', en: 'Publication · Dispatch' },
    author: { el: 'Φώτης Τάδε', en: 'Fotis Tade' },
    edition: { el: 'Πλήρες κείμενο · Αρχείο 2017', en: 'Unabridged text · 2017 Archive' },
    publisher: { el: 'ΩΛΟΝ · Φώτης Τάδε', en: 'ΩΛΟΝ · Fotis Tade' },
    symbolIndex: symbolIndexFromSlug('gama-to-amvourgo-kai-erotepsou'),
    tags: ['2017', 'Φώτης Τάδε', 'Αμβούργο', 'G20', 'δημοσίευση'],
    title: {
      el: 'Γάμα το Αμβούργο και... ερωτεύσου',
      en: 'Forget Hamburg and... Fall in Love',
    },
    subtitle: {
      el: 'Φώτης Τάδε · Ειδήσεις των 8, σύνοδος G20 και "Υγεία, καύλα και επανάσταση"',
      en: 'Fotis Tade · The 8 o’clock news, the G20 summit, and "Health, lust, and revolution"',
    },
    synopsis: {
      el: 'Από τα δελτία ειδήσεων των 8 και τη σύνοδο G20 στο Αμβούργο μέχρι την προσωπική αντίσταση και την επιστροφή στην επιθυμία.',
      en: 'From the 8 o’clock news and the G20 summit in Hamburg to personal resistance and returning to desire.',
    },
    editorialNotes: {
      el: 'Δημοσιευμένο αυτούσιο από το αρχείο Wlon-Content (2017) του Φώτη Τάδε.',
      en: 'Published unabridged from Fotis Tade’s Wlon-Content archive (2017).',
    },
    bodyHtml: {
      el: `<p>Ανοίγω δειλά τη τηλεόραση γνωρίζοντας τι να περιμένω. Αλλοιωμένες ειδήσεις από διεφθαρμένους δημοσιογράφους που υπόσχονται έγκαιρη και έγγυρη ενημέρωση. Πάντα στις ειδήσεις των 8, από όποιο μεγάλο κανάλι, καθώς και η ΕΡΤ προπαγανδίζει με κρατική σφραγίδα μετά την ανάσα απελευθέρωσης της. Οι -κάποτε ειδήσεις- των -κάποτε οκτώ- ξεκινάν νωρίτερα πλέον διότι και οι επαναλήψεις των σειρών τους, πολυεπαναλήφθηκαν.</p>
<p>Μετά τα διπλά ρεπορτάζ για το κόστος ξαπλώστρας που ζουμάρουν σε νεανικά &amp; τρυφερά οπίσθια, τις αποδείξεις που δεν κόπηκαν στην ηπειρωτική και νησιωτική χώρα, με απαντήσεις λαού περί δυσβάσταχτων φόρων (όχι πως δεν είναι), το ρεπορτάζ μιλάει για άναρχα στοιχεία που κατασπαράξανε το δόλιο Αμβούργο, την ίδια στιγμή όπου 20 αρχηγοί μεγάλων χωρών αποφάσιζαν για το μέλλον του πλανήτη.</p>
<p>Το μόνο σίγουρο είναι πως δεν είμαι δημοσιογράφος, ούτε έχω κάνει κάποια περίτρανη έρευνα για να σου παρουσιάσω. Δύο πράγματα κατανόησα και με αυτά εχω ασχοληθεί περαιτέρω.<br>1) Η άρνηση της Αμερικής στη συμφωνία του Παρισιού περι κληματικής αλλαγής<br>2) Οι τεταμένη κατάσταση που έγινε εμφανής από τη πλευρά της Τουρκίας.<br>Ποιά ήταν όμως τα συμπέρασματα της G20; (θα είμαι σύντομος)</p>
<ul>
<li>Περισσότερη παγκοσμιοποίηση,</li>
<li>Μία συμφωνία για κλιματική αλλαγή, που μόνο αλλαγή δεν θα φέρει καθώς αποτελεί μία λιτή συμμόρφωση (εκτός από τον πλανητάρχη που τοποθετείτε χαρακτηρίζοντας τη, ως μία θεωρία συνομωσίας)</li>
<li>Την ανάπτυξη της Αφρικής (για φθηνότερα εργατικά χέρια).</li>
<li>Την ανάπτυξη της ψηφιοποίησης (για λιγότερα εργατικά χέρια).</li>
<li>Και ορισμένες δεσμεύσεις του αέρα για την ισότητα των φύλων και μια διεθνή συνεργασία στο τομέα της υγείας.</li>
</ul>
<p>Μπορείτε να τα δείτε και <a href="http://www.consilium.europa.eu/en/meetings/international-summit/2017/07/07-08/" target="_blank" rel="noopener noreferrer">εδώ</a>, από το site του Ευρωπαϊκού Συμβουλίου και να εξάγετε τα δικά σας συμπεράσματα.<br>Κάτω από το τραπέζι όμως, τα πράγματα είναι τόσο ανεπίσημα και βρώμικα όσο οι αποφάσεις των Eurogroup, ενός επισήμως ανεπίσημου οργάνου της Ε.Ε.</p>
<p>Αρκετά με τα θέματα που συζητήθηκαν εντός της G20. Εκτός πάλι, η Άνγκελα Μέρκελ συνεχάρει τους αστυνομικούς που κράτησαν αντίσταση σε όσους διαδήλωναν εναντίον αυτών που αποφασίζουν για τους ίδιους, δηλαδή για το λαό, χωρίς το λαό και με κέντρο το συμφέρον. Κάπου εκεί στα υπέροχα μπάχαλα που προέβαλλαν τα Μ.Μ.Ε. αλλά και σε άλλους, ειρηνικούς διαδηλωτές, με μία καθιστική διαμαρτυρία κιόλας που ποτίστηκε με σπρέι πιπεριού, υπήρξαν αυτοί οι δύο υπέροχοι διαδηλωτές.</p>
<h4>&ldquo;Υγεία, καύλα και επανάσταση&rdquo;, σκέφτηκα.</h4>
<p>Εντάξει, αν δεν υπάρχει το πρώτο λόγω των χημικών, οφείλουν να υπάρχουν τα άλλα δύο. Άλλωστε μετά απο μία ηλικία γίνεται καναπές, TV και &ldquo;έτσι μας κατέντησαν οι αλήτες&rdquo;. Και εκεί χάνει το ενδιαφέρον του. Η επανάσταση θα πάρει και φέτος παράταση. Οι διαδηλωτές πιάσαν το νόημα, ωραία η επανάσταση αλλά η καύλα είναι τώρα. Ο κόσμος είναι ένα χαλί, με τόσες πλέξεις και χρώματα που κρύβουν τη πραγματική ταυτότητα του αυθεντικού υλικού. Μόνο που δεν κρύβεται ούτε μαλλί ούτε μετάξι από πίσω, αντίθετα αποστραγγίσαμε τόσο τις αξίες μας, που τα συμφέροντα των κρατών, γίνονται και τα συμφέροντα των πολλών. Ο χρόνος μας κυλάει σαν νερό, οπότε κοιτάμε τον εαυτό μας, το συμφέρον των πολλών είναι πολυτέλεια. Καύλωστε τώρα, επαναστατήστε με αυταπάτες και αν πεθάνετε στο έργο, κάνατε σίγουρο το καθήκον σας και φύγατε ευτυχισμένοι.</p>
<p class="postscript">Υ.Γ. (Τα νέα ήταν πιο φρέσκα πριν μία βδομάδα αλλά όπως είπα, δεν είμαι δημοσιογράφος)</p>`,
      en: `<p>I switch on the TV timidly, knowing what to expect: distorted news from corrupt journalists promising timely and reliable reporting. Always on the 8 o’clock news on every major channel, while state TV adds its own official stamp after its brief breath of liberation. The once-8-o’clock news now starts earlier because even their series reruns have been rerun to death.</p>
<p>After double segments on beach-lounger prices zooming in on young bodies, missing receipts on mainland and islands, and street interviews on unbearable taxes (not that they aren’t), the broadcast shifts to "unruly elements tearing apart poor Hamburg" at the exact moment 20 heads of major states are deciding the planet’s future.</p>
<p>The only certainty is that I am no journalist, nor have I carried out any grand investigation to present to you. Two things stood out to me:<br>1) America’s refusal of the Paris climate agreement<br>2) The visible tension from Turkey’s side.<br>Yet what were the G20 conclusions? (I will be brief)</p>
<ul>
<li>More globalization,</li>
<li>A climate agreement that brings no real change, amounting to a bare-minimum compliance (aside from the leader calling it a conspiracy theory),</li>
<li>Development of Africa (for cheaper labor),</li>
<li>Expansion of digitization (for fewer workers),</li>
<li>And a few airy pledges on gender equality and international health cooperation.</li>
</ul>
<p>You can inspect them <a href="http://www.consilium.europa.eu/en/meetings/international-summit/2017/07/07-08/" target="_blank" rel="noopener noreferrer">here</a> on the European Council’s site and draw your own conclusions.<br>Under the table, however, matters remain as unofficial and dirty as Eurogroup decisions—an officially unofficial EU body.</p>
<p>Enough with what was discussed inside the G20. Outside, Angela Merkel congratulated police officers holding the line against protesters opposing those deciding for them—for the people, without the people, centered on self-interest. Somewhere amid the spectacle broadcast by the media and peaceful sit-ins doused in pepper spray, there stood those two wonderful protesters.</p>
<h4>&ldquo;Health, lust, and revolution,&rdquo; I thought.</h4>
<p>If the first is missing because of tear gas, the other two must remain. Past a certain age it turns into couch, TV, and "that’s what the crooks reduced us to"—and that’s where it loses its spark. Revolution gets postponed again this year. Those protesters got it: revolution is fine, but desire is right now. The world is a carpet whose weaves and colors hide the true identity of the raw material. Yet neither wool nor silk lies underneath; we drained our values so far that state interests pass as the interests of the many. Time slips like water, so we look out for ourselves; the common good becomes a luxury. Desire now, revolt with illusions, and if you die in the act, at least you did your duty and left happy.</p>
<p class="postscript">P.S. (The news was fresher a week ago, but as I said, I am not a journalist.)</p>`,
    },
    contents: {
      el: ['Ι. Ειδήσεις των 8', 'ΙΙ. Συμπεράσματα G20', 'ΙΙΙ. Υγεία, καύλα και επανάσταση'],
      en: ['I. The 8 o’clock news', 'II. G20 conclusions', 'III. Health, lust, and revolution'],
    },
    relatedPoemSlugs: ['neo-kostoumi', 'skylopnichtes', 'proi-on'],
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPhotoSlugs: ['piraeus-chalk-headland', 'stairwell-room-502'],
  },
];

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
      el: [
        'I. Λύσιμο κάβων (Προβλήτα)',
        'II. Σχιστόλιθος στο πέρασμα',
      ],
      en: [
        'I. Coils paid out (The Pier)',
        'II. Slate headland crossing',
      ],
    },
    notes: {
      el: 'Μία αδιάκοπη αρμονική βάση σε Ρε (146.83 Hz) απομονώνει τη δόνηση του καταστρώματος καθώς το πλοίο αφήνει το λιμάνι—συνοδεύοντας τους «Σκυλοπνίχτες» προς τις Κυκλάδες.',
      en: 'A continuous D2 harmonic pedal isolates the hull vibration as the ferry clears the harbor, accompanying "Skylopnichtes" toward the Cyclades.',
    },
    relatedPoemSlugs: ['skylopnichtes'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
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
      el: [
        'I. Φινετσάτες χορδές',
        'II. Η σιωπή ανάμεσα στις φράσεις',
        'III. Πρώτο φως',
      ],
      en: [
        'I. Refined strings',
        'II. Silence between phrases',
        'III. First light',
      ],
    },
    notes: {
      el: 'Τρεις σύντομες σπουδές όπου κάθε επόμενη παραλλαγή αφαιρεί νότες από την προηγούμενη, αφήνοντας μόνο την αναπνοή—αφιερωμένο στο ποίημα «Προϊ-ον» και στα «Τα "πρέπει" μου - τα "δεν" σου».',
      en: 'Three concise studies in which each variation removes pitches from the preceding phrase, leaving breath intact—dedicated to "Prod-uct / Being" and "My Musts — Your Don’ts".',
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
    medium: { el: 'Ασημοτυπία ζελατίνης σε βαμβακερό χαρτί 40×30 εκ.', en: 'Gelatin silver print on cotton rag, 40×30 cm' },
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
    medium: { el: 'Μονοχρωματική πλάκα αρχείου · 40×30 εκ.', en: 'Archival monochrome plate · 40×30 cm' },
    cameraSpec: '35mm f/4 · ISO 100 · 1/125s',
    plateNote: {
      el: 'Στις 18:50 το περίγραμμα της ξηράς διπλώνεται σε μία επίπεδη γραμμή σχιστόλιθου πάνω από τα απόνερα των «Σκυλοπνιχτών».',
      en: 'At 18:50 the coastal ridge flattens into a single brushstroke of slate above the ferry wake of "Skylopnichtes".',
    },
    relatedPoemSlugs: ['skylopnichtes'],
    relatedMusicSlugs: ['harbor-drone-in-d-minor'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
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
    medium: { el: 'Ασημοτυπία επαφής σε ματ χαρτί 40×30 εκ.', en: 'Matte fiber contact print, 40×30 cm' },
    cameraSpec: '50mm f/2.8 · ISO 200 · 1/4s',
    plateNote: {
      el: 'Λινό αμπαζούρ, ανοιχτό τετράδιο και ο κύκλος που άφησε ένα ποτήρι. Οπτικό ταίρι για το «Προϊ-ον» και τα «"πρέπει" μου».',
      en: 'Linen lamp shade, open notebook, and a glass ring. Visual counterpart to "Prod-uct / Being" and "My Musts".',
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
    medium: { el: 'Πλάκα μεσαίου φορμά 6×6 σε βαμβακερό χαρτί', en: 'Medium-format 6×6 print on cotton rag' },
    cameraSpec: '80mm f/5.6 · ISO 400 · 1/8s',
    plateNote: {
      el: 'Κάτοψη σπειροειδούς σκάλας που ενέπνευσε την ομόκεντρη γεωμετρία των δακτυλίων της ΩΛΟΝ.',
      en: 'Plan view of a spiral stairwell whose concentric turn inspired the orbital ring motif of ΩΛΟΝ.',
    },
    relatedPoemSlugs: ['neo-kostoumi', 'proi-on'],
    relatedMusicSlugs: ['nocturne-for-wet-limestone'],
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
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
    relatedPublicationSlugs: ['gama-to-amvourgo-kai-erotepsou'],
  },
];

export const ESSAY_CATALOG: EssayCatalogItem[] = PUBLICATION_CATALOG.map((pub, idx) => ({
  slug: pub.slug,
  uri: `/posts/${pub.slug}`,
  year: pub.year,
  readingTimeMins: idx === 0 ? 4 : 5,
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
    tags: ['σχετικά', 'Φ', 'διπλό διαμάντι', 'αφετηρίες', 'μέθοδος', 'τριβή', 'σύνθεση', 'θεσσαλονίκη', 'καστοριά', 'ωλον', '502'],
  },
  en: {
    title: `${ABOUT_PAGE_META.titleEn} — ΩΛΟΝ 502`,
    subtitle: ABOUT_PAGE_META.subtitleEn,
    body: DOUBLE_DIAMOND_PHASES.map((p) => `${p.headingEn} ${p.bodyEn}`).join(' '),
    tags: ['about', 'double diamond', 'origins', 'method', 'friction', 'synthesis', 'thessaloniki', 'kastoria', '502'],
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
    subtitle: 'Αποστολή μηνύματος στον Φώτη Τάδε μέσα από τη σελίδα Σχετικά με εμένα.',
    body: 'Ασφαλής φόρμα επικοινωνίας ΩΛΟΝ 502 για γενικά ερωτήματα, εκθέσεις, αδειοδότηση και συνεργασίες.',
    tags: ['επικοινωνία', 'μήνυμα', 'φόρμα', 'αλληλογραφία', 'συνεργασία'],
  },
  en: {
    title: 'Contact — Quiet Dispatch',
    subtitle: 'Send a direct message to Fotis Tade from the About Me page.',
    body: 'Hardened Olon 502 contact form for general inquiries, exhibitions, licensing, and collaborations.',
    tags: ['contact', 'message', 'form', 'dispatch', 'collaboration'],
  },
};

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
      tags: [
        p.year,
        'ποίηση',
        'ποίημα',
        'Φώτης Τάδε',
        p.slug === 'kirozini' ? 'Κηροζίνη' : '',
        p.slug === 'ta-prepei-mou-ta-den-sou' ? 'Τα "πρέπει" μου - τα "δεν" σου' : '',
        p.slug === 'eterofotoi-ilioi' ? 'Poetry Expo 27' : '',
      ].filter(Boolean),
    },
    en: {
      title: p.title.en,
      subtitle: p.epigraph?.en || p.compositionNote.en,
      body: p.verse.en,
      tags: [p.year, 'poem', 'verse', 'Fotis Tade', p.slug === 'eterofotoi-ilioi' ? 'Poetry Expo 27' : ''].filter(Boolean),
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
      tags: [...pub.tags, 'δημοσίευση', 'δημοσιεύσεις'],
    },
    en: {
      title: pub.title.en,
      subtitle: `${pub.author.en} · ${pub.year} · ${pub.kindLabel.en}`,
      body: `${pub.subtitle.en} ${pub.bodyHtml.en.replace(/<[^>]+>/g, ' ')}`,
      tags: [pub.year, pub.author.en, 'publication', 'dispatch'],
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
        subtitle: [ph.category, ph.location, exifParts].filter(Boolean).join(' · ') || '500px · @Sipno',
        body: [ph.description, exifParts, '500px', 'Sipno', 'Fotis Π'].filter(Boolean).join(' '),
        tags: ['φωτογραφία', '500px', 'sipno', ph.category || '', ph.exif?.camera || '', 'arts & crafts'].filter(Boolean),
      },
      en: {
        title: ph.title,
        subtitle: [ph.category, ph.location, exifParts].filter(Boolean).join(' · ') || '500px · @Sipno',
        body: [ph.description, exifParts, '500px', 'Sipno', 'Fotis'].filter(Boolean).join(' '),
        tags: ['photography', '500px', 'sipno', ph.category || '', ph.exif?.camera || '', 'arts & crafts'].filter(Boolean),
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

  return [
    ...poemEntries,
    ...pubEntries,
    ...musicEntries,
    ...sipnoSearchEntries,
    ...photoEntries,
    ...otherCraftEntries,
    ABOUT_SEARCH_RECORD,
    CONTACT_SEARCH_RECORD,
  ];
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
