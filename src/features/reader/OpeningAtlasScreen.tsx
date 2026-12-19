import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useStudyStore } from "../../store/useStudyStore";

/**
 * Implements Figma nodes 2:14115 (Opening the atlas · Night Sea)
 * and 2:14116 (Opening the atlas · Parchment).
 * Plays a smooth 3D book-cover opening transition into the full Reader.
 */
export const OpeningAtlasScreen: React.FC = () => {
  const { books, selectedBookId, readerTheme, navigate } = useStudyStore();
  const book = books.find((b) => b.id === selectedBookId) ?? books[0];
  const spread = book.spreads[1] ?? book.spreads[0];

  useEffect(() => {
    const timer = setTimeout(() => navigate("reader"), 1450);
    const onKey = () => navigate("reader");
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [navigate]);

  return (
    <div
      data-reader-theme={readerTheme}
      onClick={() => navigate("reader")}
      className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden cursor-pointer select-none"
      style={{ backgroundColor: "var(--r-desk)", color: "var(--r-ink)" }}
    >
      <div className="text-center mb-6">
        <div
          className="text-[10.5px] font-semibold tracking-[0.26em] uppercase"
          style={{ color: "var(--r-desk-accent)" }}
        >
          THE PRIVATE READING ROOM · A VOYAGER’S COMPANION
        </div>
      </div>

      {/* Book opening stage */}
      <div
        className="relative w-[860px] max-w-[92vw] h-[540px] flex"
        style={{ perspective: 1800 }}
      >
        {/* Underlying open spread */}
        <motion.div
          initial={{ opacity: 0.4, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="w-full h-full rounded-[10px] grid grid-cols-2 overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.55)] border"
          style={{
            backgroundColor: "var(--r-surface)",
            borderColor: "var(--r-edges)",
          }}
        >
          {/* Left Page */}
          <div className="p-12 flex flex-col justify-between border-r" style={{ borderColor: "var(--r-leafline)" }}>
            <div className="text-[10px] tracking-[0.22em] uppercase" style={{ color: "var(--r-margin)" }}>
              {spread.chapterNumeral}
            </div>
            <div className="text-center px-4">
              <div className="text-[11px] tracking-[0.24em] uppercase mb-3" style={{ color: "var(--r-engraving)" }}>
                {spread.chapterNumeral}
              </div>
              <h2 className="font-serif font-semibold text-[36px] leading-tight">
                {spread.chapterTitle}
              </h2>
              {spread.epigraph && (
                <p className="font-serif italic text-[19px] mt-5" style={{ color: "var(--r-secondary)" }}>
                  {spread.epigraph}
                </p>
              )}
            </div>
            <div className="text-[12px]" style={{ color: "var(--r-margin)" }}>
              {spread.leftPageNum}
            </div>
          </div>

          {/* Right Page */}
          <div className="p-12 flex flex-col justify-between">
            <div className="text-[10px] tracking-[0.22em] uppercase text-right" style={{ color: "var(--r-margin)" }}>
              {book.title}
            </div>
            <div className="space-y-4 font-reading text-[17.5px] leading-[1.72]">
              {spread.rightParagraphs.slice(0, 4).map((p, i) => (
                <p
                  key={i}
                  className={p === spread.highlightedQuote ? "px-2 py-1 rounded" : ""}
                  style={p === spread.highlightedQuote ? { backgroundColor: "var(--r-highlight)" } : undefined}
                >
                  {p}
                </p>
              ))}
            </div>
            <div className="text-[12px] text-right" style={{ color: "var(--r-margin)" }}>
              {spread.rightPageNum}
            </div>
          </div>
        </motion.div>

        {/* Front Cover swinging open to the left */}
        <motion.div
          initial={{ rotateY: 0, opacity: 1 }}
          animate={{ rotateY: -135, opacity: 0 }}
          transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "left center", backfaceVisibility: "hidden" }}
          className="absolute right-0 top-0 w-1/2 h-full rounded-r-[10px] overflow-hidden border border-[#ccb281]/60 shadow-2xl"
        >
          <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,31,58,0.12) 0%, rgba(9,20,34,0.88) 78%, rgba(8,16,28,0.98) 100%)",
            }}
          />
          <div className="absolute bottom-10 inset-x-8 text-[#fff5d9]">
            <div className="font-serif font-semibold text-[34px] leading-[1.06]">
              {book.titleLines[0]}
              {book.titleLines[1] && (
                <>
                  <br />
                  {book.titleLines[1]}
                </>
              )}
            </div>
            <div className="font-display text-[11px] tracking-[0.22em] text-[#fae3ac] uppercase mt-2">
              {book.author}
            </div>
          </div>
        </motion.div>
      </div>

      <div className="mt-6 text-[12px]" style={{ color: "var(--r-desk-secondary)" }}>
        Opening volume… click anywhere to enter immediately
      </div>
    </div>
  );
};
