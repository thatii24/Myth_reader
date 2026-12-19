import { create } from "zustand";
import {
  Annotation,
  ASSETS,
  Book,
  BookStatus,
  INITIAL_ANNOTATIONS,
  INITIAL_BOOKS,
  INITIAL_SCAN_PAGES,
  InkColor,
  RealmId,
  ScanPage,
} from "../data/studyData";

export type StudyTheme = "night-sea" | "parchment";
export type ReaderTheme = "night-sea" | "parchment" | "sepia" | "oled";
export type ScreenId =
  | "home"
  | "library"
  | "detail"
  | "opening"
  | "reader"
  | "excerpt"
  | "scanner"
  | "notes"
  | "members"
  | "settings";

export type ModalId =
  | null
  | "command-palette"
  | "add-book"
  | "reading-log"
  | "realms"
  | "import-capture"
  | "forged-pdf"
  | "find-passage"
  | "choose-ink"
  | "thread-excerpt"
  | "auto-lock"
  | "backup-vault";

interface StudyState {
  // Session & theme
  unlocked: boolean;
  reduceMotion: boolean;
  studyTheme: StudyTheme;
  readerTheme: ReaderTheme;

  // Navigation & overlays
  activeScreen: ScreenId;
  activeModal: ModalId;
  toastMessage: string | null;

  // Library state
  books: Book[];
  selectedBookId: string;
  libraryView: "shelf" | "grid" | "list";
  libraryRealmFilter: RealmId | null;
  libraryStatusFilter: "all" | BookStatus;

  // Reader state
  readerSpreadIndex: number;
  readerFontSize: number;
  readerFocusMode: boolean;
  readerContentsOpen: boolean;
  readerAppearanceOpen: boolean;
  excerptPaperTheme: "night-sea" | "parchment";

  // Notes state
  annotations: Annotation[];
  notesInkFilter: "all" | InkColor;
  notesGroupedByBook: boolean;
  notesSearchQuery: string;
  notesBookFilter: string | null;

  // Scanner state
  scanPages: ScanPage[];
  selectedScanPageId: string;
  liftShadows: boolean;
  sharpenPrint: boolean;
  outputDpi: 300 | 600;
  splitPercent: number;

  // Security & settings
  autoLockMinutes: 5 | 15 | 30 | 60;
  lockWhenMinimized: boolean;
  backupLocation: string;
  lastBackupLabel: string;

  // Actions
  unlock: () => void;
  lock: () => void;
  toggleReduceMotion: () => void;
  setStudyTheme: (theme: StudyTheme) => void;
  setReaderTheme: (theme: ReaderTheme) => void;
  navigate: (screen: ScreenId) => void;
  openModal: (modal: ModalId) => void;
  closeModal: () => void;
  showToast: (msg: string) => void;

  // Library & Book actions
  openBookDetail: (bookId: string) => void;
  openBookInReader: (bookId?: string, skipOpening?: boolean) => void;
  openEditionExcerpt: (bookId?: string) => void;
  setLibraryView: (view: "shelf" | "grid" | "list") => void;
  setLibraryRealmFilter: (realm: RealmId | null) => void;
  setLibraryStatusFilter: (status: "all" | BookStatus) => void;
  addBookToLibrary: (title: string, author?: string, format?: "PDF" | "SCAN", pages?: number) => void;

  // Reader actions
  setReaderSpreadIndex: (index: number) => void;
  stepReaderSpread: (delta: number) => void;
  setReaderFontSize: (size: number) => void;
  toggleReaderFocusMode: () => void;
  toggleReaderContents: () => void;
  toggleReaderAppearance: () => void;
  toggleExcerptPaperTheme: () => void;

  // Notes actions
  setNotesInkFilter: (ink: "all" | InkColor) => void;
  toggleNotesGrouped: () => void;
  setNotesSearchQuery: (q: string) => void;
  setNotesBookFilter: (bookId: string | null) => void;
  addAnnotation: (bookId: string, page: number, ink: InkColor, text: string, isQuote?: boolean) => void;
  deleteAnnotation: (id: string) => void;

  // Scanner actions
  selectScanPage: (id: string) => void;
  toggleLiftShadows: () => void;
  toggleSharpenPrint: () => void;
  setOutputDpi: (dpi: 300 | 600) => void;
  setSplitPercent: (pct: number) => void;
  addScanPage: (label: string) => void;

  // Settings actions
  setAutoLockMinutes: (mins: 5 | 15 | 30 | 60) => void;
  toggleLockWhenMinimized: () => void;
  setLastBackupLabel: (label: string) => void;
}

export const useStudyStore = create<StudyState>((set, get) => ({
  unlocked: false,
  reduceMotion: false,
  studyTheme: "night-sea",
  readerTheme: "night-sea",

  activeScreen: "home",
  activeModal: null,
  toastMessage: null,

  books: INITIAL_BOOKS,
  selectedBookId: "saltbound-atlas",
  libraryView: "shelf",
  libraryRealmFilter: null,
  libraryStatusFilter: "all",

  readerSpreadIndex: 1, // Chapter VII · The Sounding Sea (128-129)
  readerFontSize: 18,
  readerFocusMode: false,
  readerContentsOpen: false,
  readerAppearanceOpen: false,
  excerptPaperTheme: "night-sea",

  annotations: INITIAL_ANNOTATIONS,
  notesInkFilter: "all",
  notesGroupedByBook: true,
  notesSearchQuery: "",
  notesBookFilter: null,

  scanPages: INITIAL_SCAN_PAGES,
  selectedScanPageId: "scan-2",
  liftShadows: true,
  sharpenPrint: true,
  outputDpi: 300,
  splitPercent: 52,

  autoLockMinutes: 15,
  lockWhenMinimized: true,
  backupLocation: "Odyssey Reader / Backups",
  lastBackupLabel: "Today, 09:12",

  unlock: () => set({ unlocked: true, activeScreen: "home" }),
  lock: () => set({ unlocked: false, activeModal: null }),
  toggleReduceMotion: () => set((s) => ({ reduceMotion: !s.reduceMotion })),
  setStudyTheme: (theme) =>
    set((s) => ({
      studyTheme: theme,
      excerptPaperTheme: theme,
      // Sync reader theme if it matched the previous study theme
      readerTheme: s.readerTheme === s.studyTheme ? theme : s.readerTheme,
    })),
  setReaderTheme: (theme) => set({ readerTheme: theme }),

  navigate: (screen) =>
    set({
      activeScreen: screen,
      activeModal: null,
      readerContentsOpen: false,
      readerAppearanceOpen: false,
    }),

  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) set({ toastMessage: null });
    }, 3200);
  },

  openBookDetail: (bookId) =>
    set({ selectedBookId: bookId, activeScreen: "detail", activeModal: null }),

  openBookInReader: (bookId, skipOpening = false) => {
    const state = get();
    const id = bookId ?? state.selectedBookId;
    const book = state.books.find((b) => b.id === id) ?? state.books[0];
    const defaultSpread = book.id === "saltbound-atlas" ? 1 : 0;
    if (skipOpening || state.reduceMotion) {
      set({
        selectedBookId: book.id,
        readerSpreadIndex: defaultSpread,
        activeScreen: "reader",
        activeModal: null,
      });
    } else {
      set({
        selectedBookId: book.id,
        readerSpreadIndex: defaultSpread,
        activeScreen: "opening",
        activeModal: null,
      });
    }
  },

  openEditionExcerpt: (bookId) => {
    const state = get();
    set({
      selectedBookId: bookId ?? state.selectedBookId,
      excerptPaperTheme: state.studyTheme,
      activeScreen: "excerpt",
      activeModal: null,
    });
  },

  setLibraryView: (view) => set({ libraryView: view }),
  setLibraryRealmFilter: (realm) =>
    set((s) => ({ libraryRealmFilter: s.libraryRealmFilter === realm ? null : realm })),
  setLibraryStatusFilter: (status) => set({ libraryStatusFilter: status }),

  addBookToLibrary: (title, author = "Lyra Voss", format = "PDF", pages = 4) => {
    const id = "vol-" + Date.now();
    const words = title.trim().split(" ");
    const mid = Math.ceil(words.length / 2);
    const newBook: Book = {
      id,
      title: title.trim(),
      titleLines: [words.slice(0, mid).join(" "), words.slice(mid).join(" ") || undefined],
      author,
      realm: "ocean-lore",
      realmLabel: "Ocean lore",
      tags: ["Ocean lore", format === "SCAN" ? "Scanned volume" : "Imported"],
      coverImage: format === "SCAN" ? ASSETS.scanCleaned : ASSETS.coverTides,
      spineColor: "#17383f",
      pages,
      format,
      progress: 0,
      status: "unread",
      currentChapter: "CHAPTER I",
      currentChapterTitle: "Opening Leaf",
      currentPagePair: "1–2",
      notesCount: 0,
      timeRead: "0h 00m",
      synopsis:
        format === "SCAN"
          ? "Forged locally in Scanner Studio from cleaned field plates and bound in reading order."
          : "Imported directly into your local encrypted Odyssey Reader vault.",
      spreads: [
        {
          chapterNumeral: "CHAPTER I",
          chapterTitle: "Opening Leaf",
          epigraph: "“Bound and preserved in your private sanctuary.”",
          epigraphSource: "LOCAL VAULT",
          leftPageNum: 1,
          rightPageNum: 2,
          leftParagraphs: [],
          rightParagraphs: [
            `${title.trim()} is stored exclusively on this device inside your encrypted reading vault.`,
            "Add highlights, margin notes, and bookmarks without modifying the original document.",
          ],
        },
      ],
    };
    set((s) => ({
      books: [newBook, ...s.books],
      selectedBookId: id,
    }));
  },

  setReaderSpreadIndex: (index) => set({ readerSpreadIndex: index }),
  stepReaderSpread: (delta) => {
    const s = get();
    const book = s.books.find((b) => b.id === s.selectedBookId) ?? s.books[0];
    const next = Math.max(0, Math.min(book.spreads.length - 1, s.readerSpreadIndex + delta));
    set({ readerSpreadIndex: next });
  },
  setReaderFontSize: (size) => set({ readerFontSize: Math.max(14, Math.min(26, size)) }),
  toggleReaderFocusMode: () => set((s) => ({ readerFocusMode: !s.readerFocusMode })),
  toggleReaderContents: () =>
    set((s) => ({ readerContentsOpen: !s.readerContentsOpen, readerAppearanceOpen: false })),
  toggleReaderAppearance: () =>
    set((s) => ({ readerAppearanceOpen: !s.readerAppearanceOpen, readerContentsOpen: false })),
  toggleExcerptPaperTheme: () =>
    set((s) => ({
      excerptPaperTheme: s.excerptPaperTheme === "night-sea" ? "parchment" : "night-sea",
    })),

  setNotesInkFilter: (ink) => set({ notesInkFilter: ink }),
  toggleNotesGrouped: () => set((s) => ({ notesGroupedByBook: !s.notesGroupedByBook })),
  setNotesSearchQuery: (q) => set({ notesSearchQuery: q }),
  setNotesBookFilter: (bookId) => set({ notesBookFilter: bookId }),

  addAnnotation: (bookId, page, ink, text, isQuote = false) => {
    const book = get().books.find((b) => b.id === bookId);
    if (!book || !text.trim()) return;
    const ann: Annotation = {
      id: "ann-" + Date.now(),
      bookId,
      bookTitle: book.title,
      author: book.author,
      page,
      ink,
      ...(isQuote ? { quote: `“${text.trim()}”` } : { note: text.trim() }),
      createdAt: "Just now",
    };
    set((s) => ({
      annotations: [ann, ...s.annotations],
      books: s.books.map((b) =>
        b.id === bookId ? { ...b, notesCount: b.notesCount + 1 } : b
      ),
    }));
  },

  deleteAnnotation: (id) =>
    set((s) => ({ annotations: s.annotations.filter((a) => a.id !== id) })),

  selectScanPage: (id) => set({ selectedScanPageId: id }),
  toggleLiftShadows: () => set((s) => ({ liftShadows: !s.liftShadows })),
  toggleSharpenPrint: () => set((s) => ({ sharpenPrint: !s.sharpenPrint })),
  setOutputDpi: (dpi) => set({ outputDpi: dpi }),
  setSplitPercent: (pct) => set({ splitPercent: Math.max(8, Math.min(92, pct)) }),
  addScanPage: (label) =>
    set((s) => {
      const num = String(s.scanPages.length + 1).padStart(2, "0");
      const next: ScanPage = {
        id: "scan-" + Date.now(),
        index: num,
        label,
        previewImage: ASSETS.scanImportPreview,
        cleanedImage: ASSETS.scanCleaned,
        originalImage: ASSETS.scanOriginal,
        edgesDetected: 4,
      };
      return { scanPages: [...s.scanPages, next], selectedScanPageId: next.id };
    }),

  setAutoLockMinutes: (mins) => set({ autoLockMinutes: mins }),
  toggleLockWhenMinimized: () => set((s) => ({ lockWhenMinimized: !s.lockWhenMinimized })),
  setLastBackupLabel: (label) => set({ lastBackupLabel: label }),
}));
