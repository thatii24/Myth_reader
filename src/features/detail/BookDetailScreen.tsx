import React from "react";
import { ArrowLeft, BookOpen, Bookmark, Clock, FileText, ShieldCheck, Sparkles } from "lucide-react";
import { useStudyStore } from "../../store/useStudyStore";

export const BookDetailScreen: React.FC = () => {
  const {
    books,
    selectedBookId,
    navigate,
    openBookInReader,
    openEditionExcerpt,
    setNotesBookFilter,
  } = useStudyStore();

  const book = books.find((b) => b.id === selectedBookId) ?? books[0];

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[1060px] mx-auto flex flex-col gap-7">
        {/* Back Nav */}
        <button
          onClick={() => navigate("library")}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-muted hover:text-ink transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My library</span>
        </button>

        {/* Main 2-column Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-10 items-start">
          {/* Left Book Jacket Plate */}
          <div className="flex flex-col items-center">
            <div className="relative w-[276px] h-[396px] rounded-[10px] overflow-hidden border border-[#ccb281]/50 shadow-[0_24px_60px_rgba(0,0,0,0.48)]">
              <img
                src={book.coverImage}
                alt={book.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 book-spine-shadow pointer-events-none" />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(10,24,40,0.22) 0%, rgba(10,24,40,0.08) 42%, rgba(9,20,34,0.88) 76%, rgba(8,16,28,0.97) 100%)",
                }}
              />
              <div className="absolute inset-3 rounded-[6px] border border-[#f6d99c]/35 pointer-events-none" />

              <div className="absolute top-5 inset-x-5 flex items-center justify-between text-[9.5px] font-semibold tracking-[0.22em] text-[#fae3ac]/90 uppercase">
                <span>EX LIBRIS</span>
                <span>ILLUSTRATED EDITION</span>
              </div>

              <div className="absolute bottom-6 inset-x-6 text-[#fff5d9]">
                <h2 className="font-serif font-semibold text-[30px] leading-[1.05]">
                  {book.titleLines[0]}
                  {book.titleLines[1] && (
                    <>
                      <br />
                      {book.titleLines[1]}
                    </>
                  )}
                </h2>
                <div className="font-display text-[11px] tracking-[0.2em] text-[#fae3ac] uppercase mt-2">
                  {book.author}
                </div>
              </div>
            </div>

            <div className="mt-4 text-[12px] text-faint font-serif italic">
              Personal binding · {book.format}
            </div>
          </div>

          {/* Right Reading Ledger */}
          <div className="flex flex-col gap-6">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.22em] text-gold-ink uppercase">
                THE READING LEDGER
              </div>
              <h1 className="font-serif font-semibold text-[46px] leading-[1.05] text-ink mt-1.5">
                {book.title}
              </h1>
              <div className="flex items-center gap-2 mt-2 text-[14px] text-muted">
                <span className="text-[11px] tracking-[0.18em] text-faint uppercase">BY</span>
                <span className="font-medium text-ink">{book.author}</span>
              </div>

              {/* Tag pills */}
              <div className="flex flex-wrap items-center gap-2 mt-4">
                {book.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-[12px] font-medium bg-panel border border-line text-muted"
                  >
                    {tag}
                  </span>
                ))}
                <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-panel border border-line text-muted inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-faint" />
                  {book.pages} pages · {book.format}
                </span>
              </div>
            </div>

            {/* Synopsis */}
            <div className="p-5 rounded-[16px] bg-panel border border-line/80">
              <div className="text-[11px] font-semibold tracking-[0.18em] text-gold-ink uppercase mb-2">
                From the jacket
              </div>
              <p className="font-serif text-[19px] leading-relaxed text-ink/90">
                {book.synopsis}
              </p>
            </div>

            {/* Progress & Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-[14px] bg-panel border border-line">
                <div className="flex items-baseline justify-between">
                  <span className="text-[10.5px] font-semibold tracking-[0.16em] text-gold-ink uppercase">
                    {book.currentChapter}
                  </span>
                  <span className="font-serif font-semibold text-[24px] text-ink">
                    {book.progress}%
                  </span>
                </div>
                <div className="text-[13.5px] font-medium text-ink mt-1 truncate">
                  {book.currentChapterTitle}
                </div>
                <div className="text-[11.5px] text-faint mt-0.5">
                  {book.currentPagePair} of {book.pages}
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-canvas overflow-hidden">
                  <div className="h-full bg-gold rounded-full" style={{ width: `${book.progress}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-[14px] bg-panel border border-line flex flex-col justify-between">
                <div className="text-[10.5px] font-semibold tracking-[0.16em] text-faint uppercase flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-teal-ink" />
                  MARGINALIA
                </div>
                <div className="mt-3">
                  <div className="font-serif font-semibold text-[28px] leading-none text-ink">
                    {book.notesCount} notes
                  </div>
                  <div className="text-[11.5px] text-faint mt-1">
                    Highlights & reflections
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-[14px] bg-panel border border-line flex flex-col justify-between">
                <div className="text-[10.5px] font-semibold tracking-[0.16em] text-faint uppercase flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gold-ink" />
                  TIME READ
                </div>
                <div className="mt-3">
                  <div className="font-serif font-semibold text-[28px] leading-none text-ink">
                    {book.timeRead}
                  </div>
                  <div className="text-[11.5px] text-faint mt-1">
                    Across local sessions
                  </div>
                </div>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => openBookInReader(book.id)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-gold text-on-gold font-semibold text-[14px] hover:brightness-105 active:scale-[0.99] transition-all shadow-md"
              >
                <BookOpen className="w-4 h-4" />
                <span>{book.progress > 0 ? "Continue reading" : "Begin reading"}</span>
              </button>

              <button
                onClick={() => {
                  setNotesBookFilter(book.id);
                  navigate("notes");
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-panel border border-line text-ink font-medium text-[13.5px] hover:border-gold/60 transition-colors"
              >
                <Bookmark className="w-4 h-4 text-teal-ink" />
                <span>View notes</span>
              </button>

              <button
                onClick={() => openEditionExcerpt(book.id)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-panel border border-line text-muted hover:text-ink hover:border-gold/60 font-medium text-[13.5px] transition-colors"
              >
                <Sparkles className="w-4 h-4 text-gold-ink" />
                <span>Edition excerpt</span>
              </button>
            </div>

            {/* Footer reassurance */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-line/60 text-[12px] text-faint">
              <span>Your place is saved automatically on this device.</span>
              <span className="inline-flex items-center gap-1.5 text-muted">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-ink" />
                PRIVATE ARCHIVE · Book details and annotations stay in your sanctuary.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
