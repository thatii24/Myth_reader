export type RealmId = "ocean-lore" | "oracles-omens" | "ancient-arts";
export type InkColor = "gold" | "teal" | "violet" | "coral";
export type BookStatus = "in-progress" | "unread" | "finished";

export interface Realm {
  id: RealmId;
  name: string;
  subtitle: string;
  coverImage: string;
  accentColor: string;
}

export interface BookSpread {
  chapterNumeral: string;
  chapterTitle: string;
  epigraph?: string;
  epigraphSource?: string;
  leftPageNum: number;
  rightPageNum: number;
  leftParagraphs: string[];
  rightParagraphs: string[];
  highlightedQuote?: string;
}

export interface Book {
  id: string;
  title: string;
  titleLines: [string, string?];
  author: string;
  authorPortrait?: string;
  realm: RealmId;
  realmLabel: string;
  tags: string[];
  coverImage: string;
  spineColor: string;
  pages: number;
  format: "PDF" | "SCAN";
  progress: number; // 0-100
  status: BookStatus;
  currentChapter: string;
  currentChapterTitle: string;
  currentPagePair: string;
  notesCount: number;
  timeRead: string;
  synopsis: string;
  spreads: BookSpread[];
}

export interface Annotation {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  page: number;
  ink: InkColor;
  quote?: string;
  note?: string;
  referenceQuote?: string;
  hasExcerptModal?: boolean;
  createdAt: string;
}

export interface ReadingDay {
  day: string;
  dateLabel: string;
  pages: number;
}

export interface ScanPage {
  id: string;
  index: string;
  label: string;
  sectionTag?: string;
  sectionTitle?: string;
  previewImage: string;
  cleanedImage: string;
  originalImage: string;
  edgesDetected: number;
}

export const ASSETS = {
  luminousGate: "/assets/1a4a8830ef111540.png",
  marbleGate: "/assets/24b7b709186ed8c4.png",
  laurelPortrait: "/assets/b2658da568769eb4.png",
  authorThalia: "/assets/ed982f1bafbcabc0.png",
  authorIone: "/assets/4384ce43851f8586.png",
  authorNeris: "/assets/961f99fd01cbbefa.png",
  aegisSeal: "/assets/bdf85cf605c9355e.png",
  scanOriginal: "/assets/e8ce27491226918e.png",
  scanCleaned: "/assets/d8460980e92654ed.png",
  scanChart: "/assets/8233c2c664e81a64.png",
  scanDetail: "/assets/9223486344f28eb3.png",
  scanImportPreview: "/assets/549493ae0a361244.png",
  coverSaltbound: "/assets/d902122fc717a72c.png",
  coverEmber: "/assets/376c02cc415cbb59.png",
  coverTides: "/assets/34b2ebe1d3e0b0dd.png",
  coverBronze: "/assets/57be8361907c8631.png",
  coverLostStars: "/assets/52a1856c6ee92f34.png",
  coverSilentLyre: "/assets/9c12b66c53cf654d.png",
  coverSirens: "/assets/0d66cc651e8821fa.png",
} as const;

export const REALMS: Realm[] = [
  {
    id: "ocean-lore",
    name: "Ocean lore",
    subtitle: "Sea legends",
    coverImage: ASSETS.coverSaltbound,
    accentColor: "#86d9d7",
  },
  {
    id: "oracles-omens",
    name: "Oracles & omens",
    subtitle: "Hearth & star",
    coverImage: ASSETS.coverEmber,
    accentColor: "#e8b84a",
  },
  {
    id: "ancient-arts",
    name: "Ancient arts",
    subtitle: "Craft & verse",
    coverImage: ASSETS.coverBronze,
    accentColor: "#c9956b",
  },
];

export const INITIAL_BOOKS: Book[] = [
  {
    id: "saltbound-atlas",
    title: "The Saltbound Atlas",
    titleLines: ["The Saltbound", "Atlas"],
    author: "Thalia Vey",
    authorPortrait: ASSETS.authorThalia,
    realm: "ocean-lore",
    realmLabel: "Ocean lore",
    tags: ["Ocean lore", "Voyages"],
    coverImage: ASSETS.coverSaltbound,
    spineColor: "#143742",
    pages: 208,
    format: "PDF",
    progress: 62,
    status: "in-progress",
    currentChapter: "CHAPTER VII",
    currentChapterTitle: "The Sounding Sea",
    currentPagePair: "128–129",
    notesCount: 12,
    timeRead: "4h 18m",
    synopsis:
      "A cartographer follows a vanished coastline into the deep Aegean, where the tides remember every ship that ever sailed. An atlas of beautiful uncertainties, charted in salt, starlight, and the margins of an old journal.",
    spreads: [
      {
        chapterNumeral: "CHAPTER VI",
        chapterTitle: "Lanterns of the Strait",
        epigraph: "“No harbor is ever reached by a straight line.”",
        epigraphSource: "FROM THE HARBORMASTER’S FOLIO",
        leftPageNum: 126,
        rightPageNum: 127,
        leftParagraphs: [
          "By dusk the wind turned south-east, carrying the warm resin of island pines across the anchorage. The pilot hung two brass lanterns from the spar and checked the tide tables against his thumb.",
          "In the chartroom below, Nera unrolled the vellum sheets that had belonged to her grandfather. Along the western reefs, three islands had been inked in pale vermilion and then scratched away.",
        ],
        rightParagraphs: [
          "“They were not errors,” the old pilot told her when she asked. “Some coasts only surface when the moon pulls the water back like a curtain.”",
          "She copied the bearings into her leather ledger and sealed the ink with fine sea sand before climbing back to the deck.",
        ],
      },
      {
        chapterNumeral: "CHAPTER VII",
        chapterTitle: "The Sounding Sea",
        epigraph: "“To sound the sea is to ask a question.”",
        epigraphSource: "FROM THE PILOT’S LOG",
        leftPageNum: 128,
        rightPageNum: 129,
        leftParagraphs: [],
        rightParagraphs: [
          "At first light the water turned the colour of an olive leaf. Nera lowered the bronze weight over the side and paid out the line, one knot at a time.",
          "Her father had taught her to count with her fingers. The old pilot counted by ear. Between them, in the quiet hull, she heard a third voice.",
          "A map remembers the shore. The sea remembers the way.",
          "At the seventh knot the line went slack. No one moved. Beyond the prow, a circle of darker blue was opening in the morning sea.",
          "Nera did not write down the depth. Beside the seventh mark she wrote one word: listen.",
        ],
        highlightedQuote: "A map remembers the shore. The sea remembers the way.",
      },
      {
        chapterNumeral: "CHAPTER VIII",
        chapterTitle: "The Salt Meridian",
        epigraph: "“Every compass dreams of an older north.”",
        epigraphSource: "MARGINALIA · FOLIO 41",
        leftPageNum: 130,
        rightPageNum: 131,
        leftParagraphs: [
          "When the mist lifted at noon, the hull rode over a shelf of pale limestone no deeper than three fathoms. Through the clear swell, Nera could trace the geometry of submerged breakwaters.",
          "The pilot took the tiller with both hands and whispered the names of three captains who had charted these stones before the great tremor.",
        ],
        rightParagraphs: [
          "Nothing on the official admiralty charts marked the basin. Yet here it lay, calm as oil, sheltering a shoal of silver needlefish that wheeled beneath their keel.",
          "She drew a faint compass rose in the upper margin and dated it: eighteenth of December, clear glass.",
        ],
      },
    ],
  },
  {
    id: "ember-oracle",
    title: "The Ember Oracle",
    titleLines: ["The Ember", "Oracle"],
    author: "Ione Vale",
    authorPortrait: ASSETS.authorIone,
    realm: "oracles-omens",
    realmLabel: "Oracles & omens",
    tags: ["Oracles & omens", "Myth"],
    coverImage: ASSETS.coverEmber,
    spineColor: "#3a2236",
    pages: 184,
    format: "PDF",
    progress: 28,
    status: "in-progress",
    currentChapter: "CHAPTER III",
    currentChapterTitle: "A Thread of Fire",
    currentPagePair: "54–55",
    notesCount: 4,
    timeRead: "1h 42m",
    synopsis:
      "At a mountain sanctuary where prophecies are spoken only by hearthlight, a young scribe discovers that every omen is really a borrowed memory waiting to be returned.",
    spreads: [
      {
        chapterNumeral: "CHAPTER III",
        chapterTitle: "A Thread of Fire",
        epigraph: "“The hearth keeps what the road forgets.”",
        epigraphSource: "SANCTUARY CHRONICLE",
        leftPageNum: 54,
        rightPageNum: 55,
        leftParagraphs: [],
        rightParagraphs: [
          "The oracle kept no flame of her own. She borrowed one from every visitor.",
          "At the threshold Ione watched the old woman open her hand. What glowed in her palm was not a star, as the village stories claimed, but a small and stubborn ember.",
          "Its heat was the heat of every hearth it had once called home.",
        ],
        highlightedQuote:
          "The oracle kept no flame of her own. She borrowed one from every visitor.",
      },
    ],
  },
  {
    id: "tides-of-asteria",
    title: "Tides of Asteria",
    titleLines: ["Tides of", "Asteria"],
    author: "Neris Sol",
    authorPortrait: ASSETS.authorNeris,
    realm: "ocean-lore",
    realmLabel: "Ocean lore",
    tags: ["Ocean lore", "Navigation"],
    coverImage: ASSETS.coverTides,
    spineColor: "#1a3c4a",
    pages: 240,
    format: "PDF",
    progress: 0,
    status: "unread",
    currentChapter: "CHAPTER I",
    currentChapterTitle: "The First Anchorage",
    currentPagePair: "1–2",
    notesCount: 0,
    timeRead: "0h 00m",
    synopsis:
      "An almanac of tidal harmonies and island astronomy compiled across seven winters aboard the research schooner Asteria.",
    spreads: [
      {
        chapterNumeral: "CHAPTER I",
        chapterTitle: "The First Anchorage",
        epigraph: "“Watch the tide before you trust the wind.”",
        epigraphSource: "ASTERIA LOGBOOK",
        leftPageNum: 1,
        rightPageNum: 2,
        leftParagraphs: [],
        rightParagraphs: [
          "We dropped anchor beneath the white cliffs of Asteria an hour before moonrise, when the bay still held the warmth of afternoon.",
          "Every island in the archipelago speaks its own tidal dialect, learned only by staying through a full turning of the seasons.",
        ],
      },
    ],
  },
  {
    id: "bronze-garden",
    title: "The Bronze Garden",
    titleLines: ["The Bronze", "Garden"],
    author: "Thalia Vey",
    authorPortrait: ASSETS.authorThalia,
    realm: "ancient-arts",
    realmLabel: "Ancient arts",
    tags: ["Ancient arts", "Botany"],
    coverImage: ASSETS.coverBronze,
    spineColor: "#3c3224",
    pages: 196,
    format: "PDF",
    progress: 0,
    status: "unread",
    currentChapter: "CHAPTER I",
    currentChapterTitle: "Foundry & Olive",
    currentPagePair: "1–2",
    notesCount: 0,
    timeRead: "0h 00m",
    synopsis:
      "Essays on lost-wax casting, courtyard sundials, and the patient artisans who shaped bronze to age like living bark.",
    spreads: [
      {
        chapterNumeral: "CHAPTER I",
        chapterTitle: "Foundry & Olive",
        leftPageNum: 1,
        rightPageNum: 2,
        leftParagraphs: [],
        rightParagraphs: [
          "A bronze leaf never rusts; it merely learns the weather of the courtyard where it hangs.",
        ],
      },
    ],
  },
  {
    id: "atlas-of-lost-stars",
    title: "Atlas of Lost Stars",
    titleLines: ["Atlas of", "Lost Stars"],
    author: "Cassian Oris",
    realm: "oracles-omens",
    realmLabel: "Oracles & omens",
    tags: ["Oracles & omens", "Celestial"],
    coverImage: ASSETS.coverLostStars,
    spineColor: "#2f2638",
    pages: 312,
    format: "PDF",
    progress: 0,
    status: "unread",
    currentChapter: "CHAPTER I",
    currentChapterTitle: "Uncharted Constellations",
    currentPagePair: "1–2",
    notesCount: 0,
    timeRead: "0h 00m",
    synopsis:
      "Engraved star plates of constellations that vanished from modern catalogues—and the navigators who still steer by them.",
    spreads: [
      {
        chapterNumeral: "CHAPTER I",
        chapterTitle: "Uncharted Constellations",
        leftPageNum: 1,
        rightPageNum: 2,
        leftParagraphs: [],
        rightParagraphs: [
          "Long after a star is renamed by astronomers, sailors keep calling it by the lantern it resembled.",
        ],
      },
    ],
  },
  {
    id: "silent-lyre",
    title: "The Silent Lyre",
    titleLines: ["The Silent", "Lyre"],
    author: "Ione Vale",
    authorPortrait: ASSETS.authorIone,
    realm: "ancient-arts",
    realmLabel: "Ancient arts",
    tags: ["Ancient arts", "Poetry"],
    coverImage: ASSETS.coverSilentLyre,
    spineColor: "#381e21",
    pages: 168,
    format: "PDF",
    progress: 100,
    status: "finished",
    currentChapter: "EPILOGUE",
    currentChapterTitle: "After the Last Chord",
    currentPagePair: "167–168",
    notesCount: 2,
    timeRead: "3h 05m",
    synopsis:
      "Fragments of lyric verse and reflections on the intervals of silence that give ancient music its resonance.",
    spreads: [
      {
        chapterNumeral: "EPILOGUE",
        chapterTitle: "After the Last Chord",
        leftPageNum: 167,
        rightPageNum: 168,
        leftParagraphs: [],
        rightParagraphs: [
          "The finest string on the lyre is the pause that lets the room remember the note.",
        ],
      },
    ],
  },
  {
    id: "where-sirens-sleep",
    title: "Where Sirens Sleep",
    titleLines: ["Where Sirens", "Sleep"],
    author: "Neris Sol",
    authorPortrait: ASSETS.authorNeris,
    realm: "ocean-lore",
    realmLabel: "Ocean lore",
    tags: ["Ocean lore", "Folklore"],
    coverImage: ASSETS.coverSirens,
    spineColor: "#142e44",
    pages: 224,
    format: "PDF",
    progress: 100,
    status: "finished",
    currentChapter: "CHAPTER XII",
    currentChapterTitle: "Calm Waters",
    currentPagePair: "223–224",
    notesCount: 1,
    timeRead: "5h 12m",
    synopsis:
      "Coastal legends gathered from lighthouse keepers across the southern archipelagos, illustrated with ink wash plates.",
    spreads: [
      {
        chapterNumeral: "CHAPTER XII",
        chapterTitle: "Calm Waters",
        leftPageNum: 223,
        rightPageNum: 224,
        leftParagraphs: [],
        rightParagraphs: [
          "In the dead calm before dawn, even the shoals fall quiet enough to hear the oars of memory.",
        ],
      },
    ],
  },
];

export const INITIAL_ANNOTATIONS: Annotation[] = [
  {
    id: "ann-1",
    bookId: "saltbound-atlas",
    bookTitle: "The Saltbound Atlas",
    author: "Thalia Vey",
    page: 129,
    ink: "gold",
    quote: "“A map remembers the shore. The sea remembers the way.”",
    createdAt: "Today",
  },
  {
    id: "ann-2",
    bookId: "saltbound-atlas",
    bookTitle: "The Saltbound Atlas",
    author: "Thalia Vey",
    page: 129,
    ink: "teal",
    note: "A reminder to return to the water.",
    referenceQuote: "On “The sea remembers the way.”",
    createdAt: "Today",
  },
  {
    id: "ann-3",
    bookId: "ember-oracle",
    bookTitle: "The Ember Oracle",
    author: "Ione Vale",
    page: 54,
    ink: "gold",
    quote: "“The oracle kept no flame of her own. She borrowed one from every visitor.”",
    hasExcerptModal: true,
    createdAt: "Yesterday",
  },
  {
    id: "ann-4",
    bookId: "ember-oracle",
    bookTitle: "The Ember Oracle",
    author: "Ione Vale",
    page: 55,
    ink: "violet",
    note: "The ember is a memory, not a prophecy. Watch for that image again.",
    createdAt: "Yesterday",
  },
];

export const READING_LOG_WEEK: ReadingDay[] = [
  { day: "Sat", dateLabel: "12 Dec", pages: 12 },
  { day: "Sun", dateLabel: "13 Dec", pages: 18 },
  { day: "Mon", dateLabel: "14 Dec", pages: 14 },
  { day: "Tue", dateLabel: "15 Dec", pages: 28 },
  { day: "Wed", dateLabel: "16 Dec", pages: 23 },
  { day: "Thu", dateLabel: "17 Dec", pages: 31 },
  { day: "Fri", dateLabel: "18 Dec", pages: 24 },
];

export const INITIAL_SCAN_PAGES: ScanPage[] = [
  {
    id: "scan-1",
    index: "01",
    label: "Title leaf",
    sectionTag: "FIELD PLATES",
    sectionTitle: "The Sounding Sea",
    previewImage: ASSETS.scanCleaned,
    cleanedImage: ASSETS.scanCleaned,
    originalImage: ASSETS.scanOriginal,
    edgesDetected: 4,
  },
  {
    id: "scan-2",
    index: "02",
    label: "Sea chart",
    previewImage: ASSETS.scanChart,
    cleanedImage: ASSETS.scanCleaned,
    originalImage: ASSETS.scanOriginal,
    edgesDetected: 4,
  },
  {
    id: "scan-3",
    index: "03",
    label: "Field notes",
    sectionTag: "NOTES",
    sectionTitle: "Tidal bearings",
    previewImage: ASSETS.scanCleaned,
    cleanedImage: ASSETS.scanCleaned,
    originalImage: ASSETS.scanOriginal,
    edgesDetected: 4,
  },
  {
    id: "scan-4",
    index: "04",
    label: "Detail plate",
    previewImage: ASSETS.scanDetail,
    cleanedImage: ASSETS.scanCleaned,
    originalImage: ASSETS.scanOriginal,
    edgesDetected: 4,
  },
];

export const INK_OPTIONS: { id: "all" | InkColor; label: string; color: string; description: string }[] = [
  { id: "all", label: "All ink", color: "#91a6b5", description: "Show every saved passage" },
  { id: "gold", label: "Gold", color: "#e8b84a", description: "Key passages & axioms" },
  { id: "teal", label: "Teal", color: "#86d9d7", description: "Reflections & margin notes" },
  { id: "violet", label: "Violet", color: "#8b6ee0", description: "Motifs & symbols" },
  { id: "coral", label: "Coral", color: "#e8846b", description: "Questions & follow-ups" },
];
