import React from "react";
import { ChevronLeft, Sun, Moon, BookOpen } from "lucide-react";
import { useStudyStore } from "../../store/useStudyStore";

/**
 * Implements Figma nodes 2:14113 (Edition excerpt · Night Sea)
 * and 2:14114 (Edition excerpt · Parchment).
 */
export const EditionExcerptScreen: React.FC = () => {
  const {
    books,
    selectedBookId,
    excerptPaperTheme,
    toggleExcerptPaperTheme,
    navigate,
    openBookInReader,
  } = useStudyStore();

  const book = books.find((b) => b.id === selectedBookId) ?? books[0];
  const spread = book.spreads[1] ?? book.spreads[0];

  return (
    <div
      data-reader-theme={excerptPaperTheme}
      className="w-full h-full flex flex-col justify-between px-8 py-6 transition-colors duration-300"
      style={{ backgroundColor: "var(--r-desk)", color: "var(--r-ink)" }}
    >
      {/* Top Bar */}
      <header className="max-w-[1040px] w-full mx-auto flex items-center justify-between gap-4">
        <button
          onClick={() => navigate("detail")}
          className="inline-flex items-center gap-2 text-[13px] font-medium hover:opacity-80"
          style={{ color: "var(--r-outside)" }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{book.title}</span>
          <span className="opacity-60">· {book.author}</span>
        </button>

        <div
          className="text-[10px] font-semibold tracking-[0.26em] uppercase hidden md:block"
          style={{ color: "var(--r-desk-accent)" }}
        >
          THE PRIVATE READING ROOM · ODYSSEY EDITIONS
        </div>

        <button
          onClick={toggleExcerptPaperTheme}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[12px] font-medium transition-all"
          style={{
            backgroundColor: "var(--r-controls)",
            borderColor: "var(--r-control-line)",
            color: "var(--r-outside)",
          }}
        >
          {excerptPaperTheme === "night-sea" ? (
            <>
              <Sun className="w-3.5 h-3.5" />
              <span>Read on Parchment</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" />
              <span>Read on Night Sea</span>
            </>
          )}
        </button>
      </header>

      {/* Center Excerpt Spread */}
      <main className="flex-1 flex items-center justify-center py-6 min-h-0">
        <div
          className="w-full max-w-[980px] h-full max-h-[600px] rounded-[14px] grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.45)] border"
          style={{
            backgroundColor: "var(--r-surface)",
            borderColor: "var(--r-leafline)",
          }}
        >
          {/* Left Page */}
          <div
            className="p-10 lg:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r"
            style={{ borderColor: "var(--r-leafline)" }}
          >
            <div className="text-[10px] font-semibold tracking-[0.22em] uppercase" style={{ color: "var(--r-margin)" }}>
              ODYSSEY EDITIONS
            </div>
            <div className="my-auto text-center px-4">
              <div className="text-[11px] font-semibold tracking-[0.24em] uppercase" style={{ color: "var(--r-engraving)" }}>
                {spread.chapterNumeral}
              </div>
              <h1 className="font-serif font-semibold text-[38px] leading-tight mt-2">
                {spread.chapterTitle}
              </h1>
              {spread.epigraph && (
                <p className="font-serif italic text-[20px] mt-5" style={{ color: "var(--r-secondary)" }}>
                  {spread.epigraph}
                </p>
              )}
            </div>
            <div className="text-[12px]" style={{ color: "var(--r-margin)" }}>
              {spread.leftPageNum}
            </div>
          </div>

          {/* Right Page */}
          <div className="p-10 lg:p-12 flex flex-col justify-between overflow-y-auto">
            <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-right" style={{ color: "var(--r-margin)" }}>
              {book.title}
            </div>
            <div className="my-auto space-y-5 font-reading text-[18.5px] leading-[1.8]">
              {spread.rightParagraphs.slice(0, 4).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="text-[12px] text-right" style={{ color: "var(--r-margin)" }}>
              {spread.rightPageNum}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Selected Passage Strip */}
      <footer className="max-w-[980px] w-full mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-[12px]" style={{ color: "var(--r-desk-secondary)" }}>
          <span
            className="text-[10.5px] font-semibold tracking-[0.2em] uppercase px-2.5 py-1 rounded-full border"
            style={{ borderColor: "var(--r-control-line)", color: "var(--r-desk-accent)" }}
          >
            SELECTED PASSAGE
          </span>
          <span>
            {spread.leftPageNum}–{spread.rightPageNum} of {book.pages}
          </span>
        </div>

        <button
          onClick={() => openBookInReader(book.id, true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#e8b84a] text-[#112438] text-[13px] font-semibold hover:brightness-105 transition-all"
        >
          <BookOpen className="w-4 h-4" />
          <span>Open full reader</span>
        </button>
      </footer>
    </div>
  );
};
