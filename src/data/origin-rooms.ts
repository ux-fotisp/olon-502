import type { BilingualText } from './catalog';

const ROOM_AUTHOR = {
  el: 'Φώτιος Παστράκης',
  en: 'Fotios Pastrakis',
} as const;

export interface OriginRoomLink {
  href: string;
  label: BilingualText;
}

export interface OriginRoomChapter {
  eyebrow: BilingualText;
  heading: BilingualText;
  paragraphs: BilingualText[];
  symbolIndex: number;
  links?: OriginRoomLink[];
}

export interface SymbolSpecimen {
  symbolIndex: number;
  title: BilingualText;
  annotation: BilingualText;
}

export interface OriginRoomItem {
  slug: 'olon' | 'origin-philosophy' | 'about-me';
  uri: '/rooms/olon' | '/rooms/origin-philosophy' | '/rooms/about-me';
  indexLabel: '03.1' | '03.2' | '03.3';
  symbolIndex: number;
  title: BilingualText;
  subtitle: BilingualText;
  summary: BilingualText;
  ctaLabel: BilingualText;
  showPortrait?: boolean;
  sections: OriginRoomChapter[];
  symbolSpecimens?: SymbolSpecimen[];
  tags: string[];
}

export const ORIGIN_ROOMS: OriginRoomItem[] = [
  {
    slug: 'olon',
    uri: '/rooms/olon',
    indexLabel: '03.1',
    symbolIndex: 4,
    title: {
      en: 'The Room Ώλον (olon)',
      el: 'Το Δωμάτιο Ώλον (olon)',
    },
    subtitle: {
      en: 'A non-linear circuit connecting poetry, sound, image, and publications across eras.',
      el: 'Ένα μη γραμμικό κύκλωμα που συνδέει ποίηση, ήχο, εικόνα και δημοσιεύσεις πέρα από εποχές.',
    },
    summary: {
      en: 'This site is a global connector across different periods of my life, not a coherent timeline of my professional existence. Rather than smoothing fragments into a polished career arc, it traces the imbalance that always lives within human nature. Poetry, sound, photography, visual work, and publications, shaped from raw analog rhythms to digital systems, coexist here in one continuous circuit. It is an open node where past experiments and current inquiries intersect, loop back, and remain accessible across borders and time.',
      el: 'Αυτός ο ιστότοπος λειτουργεί ως παγκόσμιος συνδετικός κόμβος ανάμεσα σε διαφορετικές περιόδους της ζωής μου, όχι ως μια ευθύγραμμη χρονολογική βιογραφία επαγγελματικής ύπαρξης. Αντί να λειαίνει τα θραύσματα σε μια γυαλισμένη καμπύλη καριέρας, καταγράφει την ανισορροπία που κατοικεί διαρκώς μέσα στην ανθρώπινη φύση. Ποίηση, ήχος, φωτογραφία, εικαστικό έργο και δημοσιεύσεις — σμιλεμένα από ωμούς αναλογικούς ρυθμούς έως ψηφιακά συστήματα — συνυπάρχουν εδώ σε ένα ενιαίο, συνεχές κύκλωμα. Είναι ένας ανοιχτός κόμβος όπου παλαιότερα πειράματα και τρέχουσες αναζητήσεις διασταυρώνονται, επιστρέφουν σε λούπα και παραμένουν προσβάσιμα πέρα από σύνορα και χρόνο.',
    },
    ctaLabel: {
      en: 'Explore The Room Ώλον ↗',
      el: 'Εξερεύνηση Δωματίου Ώλον ↗',
    },
    sections: [
      {
        eyebrow: {
          en: '01 / Premise',
          el: '01 / Αφετηρία',
        },
        heading: {
          en: 'The Mistaken Whole & Human Imbalance',
          el: 'Το Εσφαλμένο Ώλον & η Ανθρώπινη Ανισορροπία',
        },
        symbolIndex: 4,
        paragraphs: [
          {
            en: 'Most digital portfolios are built to flatter continuity: dates neatly stacked, contradictions edited out, early work buried. Room Ώλον (olon) refuses that smoothing. The name itself carries an intentional tension between wholeness and absence—a reminder that every completed archive still leaves a remainder.',
            el: 'Τα περισσότερα ψηφιακά χαρτοφυλάκια είναι σχεδιασμένα για να κολακεύουν τη συνέχεια: ημερομηνίες τακτοποιημένες, αντιφάσεις κομμένες, παλαιότερα έργα θαμμένα. Το Δωμάτιο Ώλον (olon) αρνείται αυτή τη λείανση. Το ίδιο το όνομα φέρει μια συνειδητή ένταση ανάμεσα στην ολότητα και την απουσία — μια υπενθύμιση πως κάθε ολοκληρωμένο αρχείο αφήνει πάντα ένα υπόλοιπο.',
          },
          {
            en: 'Instead of a resume, this space traces how different obsessions coexist without cancelling one another out: sharp verse beside quiet ambient loops, street photography beside structured systems thinking.',
            el: 'Αντί για βιογραφικό, αυτός ο χώρος καταγράφει πώς διαφορετικές εμμονές συνυπάρχουν χωρίς να ακυρώνουν η μία την άλλη: αιχμηροί στίχοι δίπλα σε ήσυχες ηχητικές λούπες, φωτογραφία δρόμου δίπλα σε συστημική σκέψη.',
          },
        ],
      },
      {
        eyebrow: {
          en: '02 / Topology',
          el: '02 / Τοπολογία',
        },
        heading: {
          en: 'One Continuous Circuit Across Rooms',
          el: 'Ένα Ενιαίο Κύκλωμα Ανάμεσα στα Δωμάτια',
        },
        symbolIndex: 8,
        paragraphs: [
          {
            en: 'Each discipline occupies its own calm architectural measure: poetry sits inside a 54ch verse canvas that guards every line break and silence; unabridged publications read in a 64ch editorial column; chamber studies and SoundCloud archives unfold vertically in Sound; and monochrome plates gather in the @Sipno photography room.',
            el: 'Κάθε πεδίο καταλαμβάνει το δικό του ήρεμο αρχιτεκτονικό μέτρο: η ποίηση φιλοξενείται σε καμβά στίχου 54ch που προστατεύει κάθε αλλαγή γραμμής και σιωπή· οι δημοσιεύσεις αναγιγνώσκονται αυτούσιες σε στήλη 64ch· οι ηχητικές σπουδές και το αρχείο SoundCloud ξεδιπλώνονται κάθετα στον Ήχο· και οι μονοχρωματικές πλάκες συγκεντρώνονται στη συλλογή φωτογραφίας @Sipno.',
          },
        ],
        links: [
          {
            href: '/poems',
            label: { en: 'Poetry Room (54ch) ↗', el: 'Ποιητικό Δωμάτιο (54ch) ↗' },
          },
          {
            href: '/publications',
            label: { en: 'Publications (64ch) ↗', el: 'Δημοσιεύσεις (64ch) ↗' },
          },
          {
            href: '/other-arts#music',
            label: { en: 'Sound & Scores ↗', el: 'Ήχος & Παρτιτούρες ↗' },
          },
          {
            href: '/other-arts/photography',
            label: { en: 'Photography (@Sipno) ↗', el: 'Φωτογραφία (@Sipno) ↗' },
          },
        ],
      },
      {
        eyebrow: {
          en: '03 / Longevity',
          el: '03 / Διάρκεια',
        },
        heading: {
          en: 'An Open Node Across Borders & Time',
          el: 'Ένας Ανοιχτός Κόμβος Πέρα από Σύνορα & Χρόνο',
        },
        symbolIndex: 13,
        paragraphs: [
          {
            en: 'Built as static, resilient web paper with zero algorithmic feeds or advertising trackers, Room 502 keeps fragments from 2017 through 2026 directly addressable in both Greek and English. Past experiments and current inquiries meet on equal footing, looping back whenever a new reader enters.',
            el: 'Χτισμένο ως στατικό, ανθεκτικό ψηφιακό χαρτί χωρίς αλγοριθμικές ροές ή διαφημιστικούς ιχνηλάτες, το Δωμάτιο 502 κρατά τα θραύσματα από το 2017 έως το 2026 άμεσα προσβάσιμα στα ελληνικά και τα αγγλικά. Παλαιότερα πειράματα και τρέχουσες αναζητήσεις συναντιούνται επί ίσοις όροις, επιστρέφοντας σε λούπα κάθε φορά που εισέρχεται ένας νέος αναγνώστης.',
          },
        ],
        links: [
          {
            href: '/search',
            label: { en: 'Search the Archive ↗', el: 'Αναζήτηση στο Αρχείο ↗' },
          },
        ],
      },
    ],
    tags: [
      'olon',
      'room 502',
      'ώλον',
      'archive',
      'circuit',
      'bilingual',
      ROOM_AUTHOR.en,
      ROOM_AUTHOR.el,
    ],
  },
  {
    slug: 'origin-philosophy',
    uri: '/rooms/origin-philosophy',
    indexLabel: '03.2',
    symbolIndex: 11,
    title: {
      en: 'Origin / Philosophy',
      el: 'Καταβολές / Φιλοσοφία',
    },
    subtitle: {
      en: 'Ancient geometry, psychoanalysis, and coding systems woven into an open semantic web.',
      el: 'Αρχαία γεωμετρία, ψυχανάλυση και συστήματα κώδικα υφασμένα σε έναν ανοιχτό σημασιολογικό ιστό.',
    },
    summary: {
      en: 'The symbols in the archive are not merely decorative icons; they emerged at the intersection of ancient geometry, psychoanalysis, and coding systems. From primordial chaos, the split subject, and systemic repression, to algorithmic determinism and the statistical remainder, they map the individual weight of existence and the clamor of synthetic needs that shatter silence. They are arranged in rings—not to promise a painless harmony, but to form an open semantic web that shifts solitary friction toward the shared, demanding weight of coexistence.',
      el: 'Τα σύμβολα του αρχείου δεν αποτελούν απλά διακοσμητικά εμβλήματα· αναδύθηκαν στη διασταύρωση της αρχαίας γεωμετρίας, της ψυχανάλυσης και των συστημάτων κώδικα. Από το αρχέγονο χάος, το διχασμένο υποκείμενο και τη συστημική απώθηση, έως τον αλγοριθμικό ντετερμινισμό και το στατιστικό υπόλοιπο, χαρτογραφούν το ατομικό βάρος της ύπαρξης και τον θόρυβο των τεχνητών αναγκών που θρυμματίζουν τη σιωπή. Διατάσσονται σε δακτυλίους — όχι για να υποσχεθούν μια ανώδυνη αρμονία, αλλά για να υφάνουν έναν ανοιχτό σημασιολογικό ιστό που μετατοπίζει τη μοναχική τριβή προς το κοινό, απαιτητικό βάρος της συνύπαρξης.',
    },
    ctaLabel: {
      en: 'Read Origin & Philosophy ↗',
      el: 'Ανάγνωση Φιλοσοφίας ↗',
    },
    sections: [
      {
        eyebrow: {
          en: '01 / Genealogy',
          el: '01 / Γενεαλογία',
        },
        heading: {
          en: 'Ancient Geometry, Psychoanalysis & Coding Systems',
          el: 'Αρχαία Γεωμετρία, Ψυχανάλυση & Συστήματα Κώδικα',
        },
        symbolIndex: 11,
        paragraphs: [
          {
            en: 'Every mark along the orbital rings began as a conceptual coordinate rather than ornament. Ancient compass geometry lends containment and axis; psychoanalysis names the split subject and the tension between impulse and structure; coding systems introduce state machines, determinism, and edge cases.',
            el: 'Κάθε σήμα πάνω στους τροχιακούς δακτυλίους ξεκίνησε ως εννοιολογική συντεταγμένη και όχι ως διακόσμηση. Η αρχαία γεωμετρία του διαβήτη δίνει περίβλημα και άξονα· η ψυχανάλυση ονοματίζει το διχασμένο υποκείμενο και την ένταση ανάμεσα στην ορμή και τη δομή· τα συστήματα κώδικα εισάγουν μηχανές καταστάσεων, ντετερμινισμό και οριακές περιπτώσεις.',
          },
        ],
      },
      {
        eyebrow: {
          en: '02 / Topology of Friction',
          el: '02 / Τοπολογία της Τριβής',
        },
        heading: {
          en: 'Mapping Existence, Friction & Coexistence',
          el: 'Χαρτογράφηση Ύπαρξης, Τριβής & Συνύπαρξης',
        },
        symbolIndex: 9,
        paragraphs: [
          {
            en: 'Between primordial chaos and algorithmic determinism sits the statistical remainder: whatever cannot be flattened into a predictive curve. The clamor of synthetic needs constantly tries to overwrite quiet attention. Grouping these symbols into rings does not erase friction—it places solitary tension in orbit with others so coexistence carries its real, demanding weight.',
            el: 'Ανάμεσα στο αρχέγονο χάος και τον αλγοριθμικό ντετερμινισμό στέκει το στατιστικό υπόλοιπο: ό,τι δεν μπορεί να επιπεδωθεί σε μια καμπύλη πρόβλεψης. Ο θόρυβος των τεχνητών αναγκών προσπαθεί διαρκώς να υπερκαλύψει τη σιωπηλή προσοχή. Η διάταξη αυτών των συμβόλων σε δακτυλίους δεν εξαφανίζει την τριβή· θέτει τη μοναχική ένταση σε τροχιά με τις άλλες, ώστε η συνύπαρξη να φέρει το πραγματικό, απαιτητικό της βάρος.',
          },
        ],
      },
      {
        eyebrow: {
          en: '03 / Material Ethics',
          el: '03 / Ηθική του Υλικού',
        },
        heading: {
          en: 'Monochromatic Restraint & Silent Architecture',
          el: 'Μονοχρωματική Εγκράτεια & Σιωπηλή Αρχιτεκτονική',
        },
        symbolIndex: 7,
        paragraphs: [
          {
            en: 'Reducing the interface to alabaster (#E8E7E2) and obsidian ink (#141414) removes synthetic chromatic urgency. Soft tactile relief signals interactive state without shouting, allowing GFS Neohellenic letterforms, verse breaks, and sound works to claim the foreground.',
            el: 'Η αναγωγή της διεπαφής σε αλάβαστρο (#E8E7E2) και μελάνι οψιδιανού (#141414) αφαιρεί την τεχνητή χρωματική επιτακτικότητα. Το απαλό απτικό ανάγλυφο δηλώνει τη διαδραστική κατάσταση χωρίς κραυγή, επιτρέποντας στα στοιχεία GFS Neohellenic, τις παύσεις των στίχων και τα ηχητικά έργα να κρατήσουν το προσκήνιο.',
          },
        ],
        links: [
          {
            href: '/other-arts#loipa',
            label: { en: 'Orbital Sign System ↗', el: 'Σύστημα Τροχιακών Συμβόλων ↗' },
          },
          {
            href: '/about',
            label: { en: 'Double Diamond Narrative ↗', el: 'Αφήγηση Διπλού Διαμαντιού ↗' },
          },
        ],
      },
    ],
    symbolSpecimens: [
      {
        symbolIndex: 4,
        title: { en: 'Axis Circle', el: 'Άξονας Κύκλου' },
        annotation: {
          en: 'The split horizon: containment intersected by human imbalance.',
          el: 'Ο διχασμένος ορίζοντας: το περίβλημα που τέμνεται από την ανθρώπινη ανισορροπία.',
        },
      },
      {
        symbolIndex: 11,
        title: { en: 'Square Maze', el: 'Τετράγωνος Λαβύρινθος' },
        annotation: {
          en: 'Systemic repetition and the narrow corridors of thought and code.',
          el: 'Συστημική επανάληψη και οι στενοί διάδρομοι της σκέψης και του κώδικα.',
        },
      },
      {
        symbolIndex: 10,
        title: { en: 'Four Arrows', el: 'Τέσσερα Βέλη' },
        annotation: {
          en: 'Multidirectional tension: analog past, digital present, sound, and ink.',
          el: 'Πολυκατευθυντική ένταση: αναλογικό παρελθόν, ψηφιακό παρόν, ήχος και μελάνι.',
        },
      },
      {
        symbolIndex: 9,
        title: { en: 'Spiral', el: 'Σπείρα' },
        annotation: {
          en: 'Non-linear return—looping back to earlier inquiries at a different altitude.',
          el: 'Μη γραμμική επιστροφή — επαναφορά σε παλαιότερα ερωτήματα σε διαφορετικό ύψος.',
        },
      },
      {
        symbolIndex: 8,
        title: { en: 'Infinity', el: 'Άπειρο' },
        annotation: {
          en: 'Continuous circuit between creation, erasure, and coexistence.',
          el: 'Συνεχές κύκλωμα ανάμεσα στη δημιουργία, τη διαγραφή και τη συνύπαρξη.',
        },
      },
      {
        symbolIndex: 7,
        title: { en: 'Nested Diamond', el: 'Ένθετο Διαμάντι' },
        annotation: {
          en: 'Divergence and convergence—the Double Diamond rhythm of method and friction.',
          el: 'Απόκλιση και σύγκλιση — ο ρυθμός του Διπλού Διαμαντιού ανάμεσα σε μέθοδο και τριβή.',
        },
      },
    ],
    tags: [
      'philosophy',
      'origin',
      'symbols',
      'geometry',
      'psychoanalysis',
      'code',
      'coexistence',
      'φιλοσοφία',
      'καταβολές',
      'σύμβολα',
      ROOM_AUTHOR.en,
      ROOM_AUTHOR.el,
    ],
  },
  {
    slug: 'about-me',
    uri: '/rooms/about-me',
    indexLabel: '03.3',
    symbolIndex: 10,
    showPortrait: true,
    title: {
      en: 'About me',
      el: 'Σχετικά με εμένα',
    },
    subtitle: {
      en: 'Fotios Pastrakis — light, ink, dusty boom-bap loops, UX design, and HCI research.',
      el: 'Φώτιος Παστράκης — φως, μελάνι, σκονισμένες boom-bap λούπες, UX design και έρευνα HCI.',
    },
    summary: {
      en: 'I am Fotis (Φώτης). I build quiet, rhythmic architectures out of light, ink, and sound. A kind on the borderline of analog-to-digital era. Catching raw stillness through a camera lens, chopping dusty 90s boom-bap drums back in days, cutting sharp hip-hop verses against the snare, composing stark static graphics, and untangling complex systems as a UX designer and HCI researcher. Every craft left a stubborn instinct - the photographer’s patience for shadow, the lyricist’s weight per syllable, the producer’s pocket, and the designer’s war on noise. Today, those fragments lock into monochromatic neomorphism through this digital presence.',
      el: 'Είμαι ο Φώτης. Χτίζω ήσυχες, ρυθμικές αρχιτεκτονικές από φως, μελάνι και ήχο. Μια ιδιοσυγκρασία στο μεταίχμιο από την αναλογική στην ψηφιακή εποχή. Αιχμαλωτίζοντας την ωμή ακινησία μέσα από τον φωτογραφικό φακό, κόβοντας σκονισμένα 90s boom-bap τύμπανα στα παλιά, χαράζοντας αιχμηρούς hip-hop στίχους πάνω στο ταμπούρο, συνθέτοντας λιτά στατικά γραφικά και ξεμπλέκοντας σύνθετα συστήματα ως UX designer και ερευνητής HCI. Κάθε τέχνη άφησε πίσω της ένα πεισματάρικο ένστικτο — την υπομονή του φωτογράφου για τη σκιά, το βάρος του στιχουργού σε κάθε συλλαβή, το pocket του παραγωγού και τον πόλεμο του σχεδιαστή απέναντι στον θόρυβο. Σήμερα, αυτά τα θραύσματα κλειδώνουν σε μονοχρωματικό νεομορφισμό μέσα από αυτή την ψηφιακή παρουσία.',
    },
    ctaLabel: {
      en: 'Read Full Portrait ↗',
      el: 'Πλήρες Πορτρέτο ↗',
    },
    sections: [
      {
        eyebrow: {
          en: '01 / Roots',
          el: '01 / Ρίζες',
        },
        heading: {
          en: 'On the Borderline of Analog to Digital',
          el: 'Στο Μεταίχμιο από την Αναλογική στην Ψηφιακή Εποχή',
        },
        symbolIndex: 10,
        paragraphs: [
          {
            en: 'Raised in Thessaloniki as another 90s kid who barely touched analog yet lived inside the digital, I remember when a single CD changed three or four hands and an intact street poster felt worth keeping on your wall. Long before putting names on disciplines, there were foggy mornings across Kastoria’s frozen lake, raw stillness framed through a lens, and dusty boom-bap drums chopped by hand.',
            el: 'Μεγαλωμένος στη Θεσσαλονίκη ως ακόμη ένα παιδί των 90s που μόλις και μετά βίας άγγιξε το αναλογικό μα έζησε μέσα στο ψηφιακό, θυμάμαι την εποχή που ένα CD άλλαζε τρία και τέσσερα χέρια και μια άθικτη αφίσα στον δρόμο άξιζε να κρεμαστεί στον τοίχο. Πολύ πριν μπουν ετικέτες στα πεδία, υπήρχαν τα ομιχλώδη πρωινά πάνω στην παγωμένη λίμνη της Καστοριάς, η ωμή ακινησία μέσα από τον φακό και τα σκονισμένα boom-bap τύμπανα κομμένα στο χέρι.',
          },
        ],
      },
      {
        eyebrow: {
          en: '02 / Disciplines',
          el: '02 / Τέχνες & Ένστικτα',
        },
        heading: {
          en: 'Four Crafts, Four Stubborn Instincts',
          el: 'Τέσσερις Τέχνες, Τέσσερα Πεισματάρικα Ένστικτα',
        },
        symbolIndex: 12,
        paragraphs: [
          {
            en: 'None of these practices ever replaced the previous one; each survived as a working instinct inside everything built here. The photographer waits for shadow and symmetry inside chaos. The lyricist weighs every single syllable and pause against silence. The producer trusts patience, looping, and pocket. The UX designer and HCI researcher wage a quiet war on cognitive noise until only what holds tension remains.',
            el: 'Καμία από αυτές τις πρακτικές δεν αντικατέστησε την προηγούμενη· καθεμία επιβίωσε ως ενεργό ένστικτο σε ό,τι χτίζεται εδώ. Ο φωτογράφος περιμένει τη σκιά και τη συμμετρία μέσα στο χάος. Ο στιχουργός ζυγίζει κάθε συλλαβή και παύση απέναντι στη σιωπή. Ο παραγωγός εμπιστεύεται την υπομονή, τη λούπα και το pocket. Ο UX designer και ερευνητής HCI διεξάγει έναν ήσυχο πόλεμο ενάντια στον γνωστικό θόρυβο ώσπου να μείνει μόνο ό,τι κρατά ένταση.',
          },
        ],
        links: [
          {
            href: '/other-arts/photography',
            label: { en: 'Photography (@Sipno) ↗', el: 'Φωτογραφία (@Sipno) ↗' },
          },
          {
            href: '/poems',
            label: { en: 'Poetry Room ↗', el: 'Ποιητικό Δωμάτιο ↗' },
          },
          {
            href: '/other-arts#music',
            label: { en: 'Sound & Beats ↗', el: 'Ήχος & Ρυθμοί ↗' },
          },
          {
            href: '/publications',
            label: { en: 'Publications ↗', el: 'Δημοσιεύσεις ↗' },
          },
        ],
      },
      {
        eyebrow: {
          en: '03 / Present Form',
          el: '03 / Τρέχουσα Μορφή',
        },
        heading: {
          en: 'Monochromatic Neumorphism & Correspondence',
          el: 'Μονοχρωματικός Νεομορφισμός & Αλληλογραφία',
        },
        symbolIndex: 15,
        paragraphs: [
          {
            en: 'Today, those fragments lock into monochromatic neumorphism and restrained glass through this digital presence. Read the full four-phase Double Diamond biography—Origins, Method, Friction, and Synthesis—or write directly via the hardened correspondence room.',
            el: 'Σήμερα, αυτά τα θραύσματα κλειδώνουν σε μονοχρωματικό νεομορφισμό και διακριτικό γυαλί μέσα από αυτή την ψηφιακή παρουσία. Διαβάστε την πλήρη βιογραφία τεσσάρων φάσεων στο Διπλό Διαμάντι — Αφετηρίες, Μέθοδος, Τριβή και Σύνθεση — ή επικοινωνήστε απευθείας μέσα από την ασφαλή φόρμα αλληλογραφίας.',
          },
        ],
        links: [
          {
            href: '/about',
            label: { en: 'Double Diamond /about ↗', el: 'Διπλό Διαμάντι /about ↗' },
          },
          {
            href: '/about#contact',
            label: { en: 'Write a Message ↗', el: 'Στείλτε Μήνυμα ↗' },
          },
        ],
      },
    ],
    tags: [
      'fotis',
      'about me',
      'φώτης',
      'boom-bap',
      'ux designer',
      'hci researcher',
      'thessaloniki',
      'kastoria',
      'monochromatic neomorphism',
      ROOM_AUTHOR.en,
      ROOM_AUTHOR.el,
    ],
  },
];

export function getOriginRoomBySlug(slug: string): OriginRoomItem | undefined {
  return ORIGIN_ROOMS.find((room) => room.slug === slug);
}
