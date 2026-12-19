import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Palette,
  Maximize2,
  Minimize2,
  BookmarkPlus,
  Minus,
  Plus,
  Sparkles,
  Check,
} from "lucide-react";
import { InkColor, INK_OPTIONS } from "../../data/studyData";
import { ReaderTheme, useStudyStore } from "../../store/useStudyStore";

/**
 * Implements all 4 Figma Reader themes:
 * - 2:82   Reader · Night Sea
 * - 2:84   Reader · Parchment
 * - 2:16442 Reader · Sepia
 * - 2:17258 Reader · OLED black
 */
export const ReaderScreen: React.FC = () => {
  const {
    books,
    selectedBookId,
    readerTheme,
    setReaderTheme,
    readerSpreadIndex,
    setReaderSpreadIndex,
    stepReaderSpread,
    readerFontSize,
    setReaderFontSize,
    readerFocusMode,
    toggleReaderFocusMode,
    readerContentsOpen,
    toggleReaderContents,
    readerAppearanceOpen,
    toggleReaderAppearance,
    navigate,
    openEditionExcerpt,
    addAnnotation,
    showToast,
  } = useStudyStore();

  const book = books.find((b) => b.id === selectedBookId) ?? books[0];
  const spread = book.spreads[readerSpreadIndex] ?? book.spreads[0];
  const [direction, setDirection] = useState<1 | -1>(1);
  const [noteComposer, setNoteComposer] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [noteInk, setNoteInk] = useState<InkColor>("gold");

  const canBack = readerSpreadIndex > 0;
  const canForward = readerSpreadIndex < book.spreads.length - 1;

  const turnPage = (delta: 1 | -1) => {
    if (delta === -1 && !canBack) return;
    if (delta === 1 && !canForward) return;
    setDirection(delta);
    stepReaderSpread(delta);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") turnPage(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") turnPage(-1);
      if (e.key === "f" || e.key === "F") toggleReaderFocusMode();
      if (e.key === "Escape" && readerFocusMode) toggleReaderFocusMode();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [readerSpreadIndex, book.spreads.length, readerFocusMode]);

  const themeSwatches: { id: ReaderTheme; label: string; bg: string; ink: string; accent: string }[] = [
    { id: "night-sea", label: "Night Sea", bg: "#17383f", ink: "#efe8d1", accent: "#d9bb79" },
    { id: "parchment", label: "Parchment", bg: "#f4edd9", ink: "#302e26", accent: "#80602b" },
    { id: "sepia", label: "Sepia", bg: "#dcc7a4", ink: "#33291d", accent: "#694a20" },
    { id: "oled", label: "OLED black", bg: "#000000", ink: "#e2dfd8", accent: "#c9b58e" },
  ];

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addAnnotation(book.id, spread.rightPageNum, noteInk, noteText, false);
    setNoteText("");
    setNoteComposer(false);
    showToast(`Saved margin note on page ${spread.rightPageNum}`);
  };

  return (
    <div
      data-reader-theme={readerTheme}
      className="w-full h-full flex flex-col justify-between relative overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: "var(--r-desk)", color: "var(--r-ink)" }}
    >
      {/* Top Room Header */}
      <AnimatePresence>
        {!readerFocusMode && (
          <motion.header
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex items-center justify-between px-8 pt-5 pb-2 z-20"
          >
            <button
              onClick={() => navigate("detail")}
              className="inline-flex items-center gap-2 text-[12.5px] font-medium hover:opacity-80 transition-opacity"
              style={{ color: "var(--r-desk-secondary)" }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Reading ledger</span>
            </button>

            <div className="text-center hidden sm:block">
              <div
                className="text-[10px] font-semibold tracking-[0.26em] uppercase"
                style={{ color: "var(--r-desk-accent)" }}
              >
                THE PRIVATE READING ROOM · A VOYAGER’S COMPANION
              </div>
            </div>

            <button
              onClick={() => openEditionExcerpt(book.id)}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--r-controls)",
                borderColor: "var(--r-control-line)",
                color: "var(--r-outside)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--r-desk-accent)" }} />
              <span>Edition excerpt</span>
            </button>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Center Open-Book Spread */}
      <main className="flex-1 flex items-center justify-center px-6 py-3 relative min-h-0">
        {/* Left/Right quick turn arrows */}
        <button
          onClick={() => turnPage(-1)}
          disabled={!canBack}
          aria-label="Previous spread"
          className="hidden lg:flex items-center justify-center w-11 h-11 rounded-full border mr-5 transition-all disabled:opacity-25 hover:scale-105"
          style={{
            backgroundColor: "var(--r-controls)",
            borderColor: "var(--r-control-line)",
            color: "var(--r-outside)",
          }}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Physical Book Container with page-edge thickness & bookmark ribbon */}
        <div className="relative w-full max-w-[1040px] h-full max-h-[650px] flex items-center justify-center">
          {/* Binding outer frame */}
          <div
            className="relative w-full h-full rounded-[14px] p-[6px] shadow-[0_32px_90px_rgba(0,0,0,0.48)]"
            style={{ backgroundColor: "var(--r-binding)" }}
          >
            {/* Bookmark ribbon */}
            <div
              className="absolute top-0 right-[92px] w-[18px] h-[54px] z-30 shadow-md"
              style={{
                backgroundColor: "var(--r-ribbon)",
                clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
              }}
            />

            {/* Page stack edge layer */}
            <div
              className="w-full h-full rounded-[9px] p-[3px] border"
              style={{
                backgroundColor: "var(--r-edges)",
                borderColor: "var(--r-leafline)",
              }}
            >
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={`${book.id}-${readerSpreadIndex}`}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 26 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -26 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="w-full h-full rounded-[7px] grid grid-cols-1 md:grid-cols-2 overflow-hidden relative"
                  style={{ backgroundColor: "var(--r-surface)" }}
                >
                  {/* Center sewn spine shadow */}
                  <div
                    className="hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 pointer-events-none z-10"
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.16) 46%, rgba(0,0,0,0.28) 50%, rgba(0,0,0,0.12) 56%, rgba(0,0,0,0) 100%)",
                    }}
                  />

                  {/* LEFT PAGE */}
                  <div
                    className="p-9 lg:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r overflow-y-auto"
                    style={{ borderColor: "var(--r-leafline)" }}
                  >
                    <div
                      className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                      style={{ color: "var(--r-margin)" }}
                    >
                      {spread.chapterNumeral}
                    </div>

                    {spread.leftParagraphs.length === 0 ? (
                      <div className="my-auto text-center px-6 py-8">
                        <div
                          className="text-[11px] font-semibold tracking-[0.26em] uppercase"
                          style={{ color: "var(--r-engraving)" }}
                        >
                          {spread.chapterNumeral}
                        </div>
                        <h1 className="font-serif font-semibold text-[40px] leading-[1.1] mt-3">
                          {spread.chapterTitle}
                        </h1>
                        <div
                          className="w-12 h-px mx-auto my-6"
                          style={{ backgroundColor: "var(--r-engraving)", opacity: 0.6 }}
                        />
                        {spread.epigraph && (
                          <p
                            className="font-serif italic text-[21px] leading-relaxed"
                            style={{ color: "var(--r-secondary)" }}
                          >
                            {spread.epigraph}
                          </p>
                        )}
                        {spread.epigraphSource && (
                          <div
                            className="text-[10px] font-semibold tracking-[0.22em] uppercase mt-4"
                            style={{ color: "var(--r-margin)" }}
                          >
                            {spread.epigraphSource}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className="my-auto space-y-5 font-reading leading-[1.78]"
                        style={{ fontSize: `${readerFontSize}px` }}
                      >
                        {spread.leftParagraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    )}

                    <div
                      className="text-[12px] font-medium"
                      style={{ color: "var(--r-margin)" }}
                    >
                      {spread.leftPageNum}
                    </div>
                  </div>

                  {/* RIGHT PAGE */}
                  <div className="p-9 lg:p-12 flex flex-col justify-between overflow-y-auto">
                    <div
                      className="text-[10px] font-semibold tracking-[0.22em] uppercase text-right"
                      style={{ color: "var(--r-margin)" }}
                    >
                      {book.title}
                    </div>

                    <div
                      className="my-auto space-y-5 font-reading leading-[1.78]"
                      style={{ fontSize: `${readerFontSize}px` }}
                    >
                      {spread.rightParagraphs.map((p, idx) => {
                        const isHighlighted = p === spread.highlightedQuote;
                        return (
                          <p
                            key={idx}
                            onClick={() => {
                              if (isHighlighted) {
                                showToast("Highlighted in Gold ink · Saved in Notes & highlights");
                              }
                            }}
                            className={
                              isHighlighted
                                ? "px-2.5 py-1.5 -mx-2.5 rounded-[6px] cursor-pointer transition-all hover:brightness-110"
                                : ""
                            }
                            style={
                              isHighlighted
                                ? {
                                    backgroundColor: "var(--r-highlight)",
                                    borderLeft: "3px solid var(--r-engraving)",
                                  }
                                : undefined
                            }
                          >
                            {p}
                          </p>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <button
                        onClick={() => setNoteComposer((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium hover:underline"
                        style={{ color: "var(--r-engraving)" }}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Add margin note</span>
                      </button>
                      <span
                        className="text-[12px] font-medium"
                        style={{ color: "var(--r-margin)" }}
                      >
                        {spread.rightPageNum}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Contents Drawer Popover */}
          <AnimatePresence>
            {readerContentsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 w-[310px] rounded-[16px] border p-4 shadow-2xl z-40"
                style={{
                  backgroundColor: "var(--r-controls)",
                  borderColor: "var(--r-control-line)",
                  color: "var(--r-outside)",
                }}
              >
                <div className="text-[10.5px] font-semibold tracking-[0.2em] uppercase mb-3" style={{ color: "var(--r-desk-accent)" }}>
                  Contents · {book.title}
                </div>
                <div className="flex flex-col gap-1">
                  {book.spreads.map((sp, i) => (
                    <button
                      key={sp.chapterNumeral}
                      onClick={() => {
                        setReaderSpreadIndex(i);
                        toggleReaderContents();
                      }}
                      className="flex items-center justify-between px-3 py-2.5 rounded-[10px] text-left text-[13px] transition-colors hover:bg-white/10"
                      style={
                        i === readerSpreadIndex
                          ? { backgroundColor: "rgba(232,184,74,0.16)", color: "var(--r-desk-accent)" }
                          : undefined
                      }
                    >
                      <div>
                        <div className="text-[10px] uppercase tracking-wider opacity-75">
                          {sp.chapterNumeral}
                        </div>
                        <div className="font-serif font-semibold text-[16px]">
                          {sp.chapterTitle}
                        </div>
                      </div>
                      <span className="text-[11.5px] opacity-75">
                        {sp.leftPageNum}–{sp.rightPageNum}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Appearance Popover (4 Figma Reader Themes + Font Size) */}
          <AnimatePresence>
            {readerAppearanceOpen && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[360px] rounded-[16px] border p-5 shadow-2xl z-40"
                style={{
                  backgroundColor: "var(--r-controls)",
                  borderColor: "var(--r-control-line)",
                  color: "var(--r-outside)",
                }}
              >
                <div className="text-[10.5px] font-semibold tracking-[0.2em] uppercase mb-3" style={{ color: "var(--r-desk-accent)" }}>
                  Reading paper
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {themeSwatches.map((t) => {
                    const active = readerTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setReaderTheme(t.id)}
                        className="flex items-center justify-between px-3 py-2.5 rounded-[10px] border text-[12.5px] font-medium transition-all"
                        style={{
                          backgroundColor: t.bg,
                          color: t.ink,
                          borderColor: active ? t.accent : "rgba(128,128,128,0.35)",
                          boxShadow: active ? `0 0 0 1.5px ${t.accent}` : undefined,
                        }}
                      >
                        <span>{t.label}</span>
                        {active && <Check className="w-3.5 h-3.5" style={{ color: t.accent }} />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 pt-4 border-t flex items-center justify-between" style={{ borderColor: "var(--r-control-line)" }}>
                  <span className="text-[12.5px] font-medium">Type size</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setReaderFontSize(readerFontSize - 1)}
                      className="w-8 h-8 rounded-lg border flex items-center justify-center hover:bg-white/10"
                      style={{ borderColor: "var(--r-control-line)" }}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[12.5px] font-semibold w-10 text-center">
                      {readerFontSize}px
                    </span>
                    <button
                      onClick={() => setReaderFontSize(readerFontSize + 1)}
                      className="w-8 h-8 rounded-lg border flex items-center justify-center hover:bg-white/10"
                      style={{ borderColor: "var(--r-control-line)" }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Margin Note Composer */}
          <AnimatePresence>
            {noteComposer && (
              <motion.form
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                onSubmit={handleSaveNote}
                className="absolute bottom-4 right-4 w-[330px] rounded-[16px] border p-4 shadow-2xl z-40"
                style={{
                  backgroundColor: "var(--r-controls)",
                  borderColor: "var(--r-control-line)",
                  color: "var(--r-outside)",
                }}
              >
                <div className="text-[11px] font-semibold tracking-[0.16em] uppercase mb-2" style={{ color: "var(--r-desk-accent)" }}>
                  New margin note · p. {spread.rightPageNum}
                </div>
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={3}
                  placeholder="Write a thought for your commonplace book…"
                  className="w-full rounded-[10px] p-2.5 text-[13px] bg-black/15 border focus:outline-none resize-none"
                  style={{ borderColor: "var(--r-control-line)", color: "var(--r-outside)" }}
                  autoFocus
                />
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-1.5">
                    {INK_OPTIONS.filter((o) => o.id !== "all").map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setNoteInk(opt.id as InkColor)}
                        title={opt.label}
                        className="w-5 h-5 rounded-full border-2 transition-transform"
                        style={{
                          backgroundColor: opt.color,
                          borderColor: noteInk === opt.id ? "#fff" : "transparent",
                          transform: noteInk === opt.id ? "scale(1.15)" : undefined,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNoteComposer(false)}
                      className="text-[12px] opacity-75 hover:opacity-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-[8px] text-[12px] font-semibold bg-[#e8b84a] text-[#112438]"
                    >
                      Save note
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={() => turnPage(1)}
          disabled={!canForward}
          aria-label="Next spread"
          className="hidden lg:flex items-center justify-center w-11 h-11 rounded-full border ml-5 transition-all disabled:opacity-25 hover:scale-105"
          style={{
            backgroundColor: "var(--r-controls)",
            borderColor: "var(--r-control-line)",
            color: "var(--r-outside)",
          }}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </main>

      {/* Bottom Reader Tools Bar */}
      <footer className="px-8 pb-5 pt-2 z-20">
        {readerFocusMode ? (
          <div className="flex justify-center">
            <button
              onClick={toggleReaderFocusMode}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[12px] font-medium opacity-70 hover:opacity-100 transition-opacity"
              style={{
                backgroundColor: "var(--r-controls)",
                borderColor: "var(--r-control-line)",
                color: "var(--r-outside)",
              }}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit focus</span>
            </button>
          </div>
        ) : (
          <div
            className="max-w-[1040px] mx-auto rounded-[16px] border px-5 py-3 flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: "var(--r-controls)",
              borderColor: "var(--r-control-line)",
              color: "var(--r-outside)",
            }}
          >
            {/* Book title + author */}
            <div className="min-w-0">
              <div className="font-serif font-semibold text-[18px] leading-tight truncate">
                {book.title}
              </div>
              <div className="text-[10px] font-semibold tracking-[0.18em] uppercase opacity-75">
                {book.author}
              </div>
            </div>

            {/* Center controls: Contents, Appearance, Focus */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleReaderContents}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-[12.5px] font-medium hover:brightness-110 transition-all"
                style={{ borderColor: "var(--r-control-line)" }}
              >
                <List className="w-3.5 h-3.5" />
                <span>Contents</span>
              </button>

              <button
                onClick={toggleReaderAppearance}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-[12.5px] font-medium hover:brightness-110 transition-all"
                style={{ borderColor: "var(--r-control-line)" }}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Appearance</span>
              </button>

              <button
                onClick={toggleReaderFocusMode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-[12.5px] font-medium hover:brightness-110 transition-all"
                style={{ borderColor: "var(--r-control-line)" }}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Focus</span>
              </button>
            </div>

            {/* Progress & Turn Pages */}
            <div className="flex items-center gap-4 text-[12px]">
              <div className="text-right">
                <div>
                  Pages <strong>{spread.leftPageNum}–{spread.rightPageNum}</strong> of {book.pages} ·{" "}
                  <strong style={{ color: "var(--r-desk-accent)" }}>{book.progress}%</strong>
                </div>
                <div className="text-[10.5px] opacity-70">Saved on this device</div>
              </div>
              <div className="flex items-center gap-1 lg:hidden">
                <button
                  onClick={() => turnPage(-1)}
                  disabled={!canBack}
                  className="p-1.5 rounded-lg border disabled:opacity-30"
                  style={{ borderColor: "var(--r-control-line)" }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => turnPage(1)}
                  disabled={!canForward}
                  className="p-1.5 rounded-lg border disabled:opacity-30"
                  style={{ borderColor: "var(--r-control-line)" }}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
};
