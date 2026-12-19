import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Flame, BookOpen, Calendar, Sparkles } from "lucide-react";
import { ASSETS, READING_LOG_WEEK } from "../../data/studyData";
import { useStudyStore } from "../../store/useStudyStore";
import { BookJacketCard } from "../../components/ui/BookJacketCard";

export const HomeScreen: React.FC = () => {
  const { books, openBookDetail, openBookInReader, openModal, navigate } = useStudyStore();

  const inProgress = books.filter((b) => b.status === "in-progress");
  const newAdditions = books.filter((b) => b.status !== "in-progress").slice(0, 5);
  const maxPages = Math.max(...READING_LOG_WEEK.map((d) => d.pages));

  const authors = [
    { name: "Thalia Vey", realm: "Ocean lore · 2 volumes", img: ASSETS.authorThalia },
    { name: "Ione Vale", realm: "Oracles & omens · 2 volumes", img: ASSETS.authorIone },
    { name: "Neris Sol", realm: "Sea legends · 2 volumes", img: ASSETS.authorNeris },
  ];

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[1160px] mx-auto flex flex-col gap-8">
        {/* Header Row */}
        <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line/70">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              THE PERSONAL STUDY
            </div>
            <h1 className="font-serif font-semibold text-[42px] leading-[1.08] text-ink mt-1.5">
              Welcome back, Lyra.
            </h1>
            <p className="text-[14px] text-muted mt-1">
              A quiet harbor for your next great voyage.
            </p>
          </div>

          <div className="flex items-center gap-3 px-4 py-2.5 rounded-[12px] bg-panel border border-line/80">
            <Calendar className="w-4 h-4 text-gold-ink" />
            <div>
              <div className="text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">
                STUDY ALMANAC
              </div>
              <div className="text-[13px] font-medium text-ink">
                Friday, 18 December
              </div>
            </div>
          </div>
        </header>

        {/* Main 2-column content grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_310px] gap-8 items-start">
          {/* Left main column */}
          <div className="flex flex-col gap-9 min-w-0">
            {/* 01 · Continue your quest */}
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-[12px] tracking-[0.18em] text-gold-ink">
                    01
                  </span>
                  <h2 className="font-serif font-semibold text-[26px] text-ink">
                    Continue your quest
                  </h2>
                </div>
                <span className="text-[12px] text-muted">
                  {inProgress.length} books in progress
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inProgress.map((book) => (
                  <motion.div
                    key={book.id}
                    whileHover={{ y: -3 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    onClick={() => openBookDetail(book.id)}
                    className="group relative h-[220px] rounded-[16px] overflow-hidden border border-line cursor-pointer shadow-md"
                  >
                    <img
                      src={book.coverImage}
                      alt={book.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    {/* Legibility veil matching Figma */}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          book.id === "saltbound-atlas"
                            ? "linear-gradient(90deg, rgba(6,28,38,0.95) 0%, rgba(6,28,38,0.78) 46%, rgba(6,28,38,0.18) 100%)"
                            : "linear-gradient(90deg, rgba(36,21,40,0.95) 0%, rgba(36,21,40,0.78) 46%, rgba(36,21,40,0.18) 100%)",
                      }}
                    />

                    <div className="relative z-10 h-full p-5 flex flex-col justify-between text-[#f4efe6]">
                      <div>
                        <span className="inline-block text-[10px] font-semibold tracking-[0.18em] text-[#e8c477] uppercase">
                          {book.realmLabel}
                        </span>
                        <h3 className="font-serif font-semibold text-[28px] leading-[1.06] mt-1.5 text-[#fff5d9]">
                          {book.titleLines[0]}
                          {book.titleLines[1] && (
                            <>
                              <br />
                              {book.titleLines[1]}
                            </>
                          )}
                        </h3>
                        <p className="text-[12.5px] text-[#afbeca] mt-1.5">
                          {book.author}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-[#d8e4dc] truncate pr-2">
                            {book.currentChapter} · {book.currentChapterTitle}
                          </span>
                          <span className="font-semibold text-[#e8b84a] shrink-0">
                            {book.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full bg-[#e8b84a] rounded-full"
                            style={{ width: `${book.progress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openBookInReader(book.id);
                            }}
                            className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#e8b84a] hover:underline"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Resume reading
                          </button>
                          <span className="text-[11px] text-[#afbeca]">
                            p. {book.currentPagePair}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* 02 · New additions */}
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-[12px] tracking-[0.18em] text-gold-ink">
                    02
                  </span>
                  <h2 className="font-serif font-semibold text-[26px] text-ink">
                    New additions
                  </h2>
                </div>
                <button
                  onClick={() => navigate("library")}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-gold-ink hover:underline"
                >
                  Open full library
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-4">
                {newAdditions.map((book) => (
                  <BookJacketCard
                    key={book.id}
                    book={book}
                    size="sm"
                    onClick={() => openBookDetail(book.id)}
                  />
                ))}
              </div>
            </section>
          </div>

          {/* Right sidebar column */}
          <div className="flex flex-col gap-5">
            {/* Reading Journey Widget */}
            <div
              onClick={() => openModal("reading-log")}
              className="p-5 rounded-[16px] bg-panel border border-line hover:border-gold/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-semibold text-[22px] text-ink">
                  Reading journey
                </h3>
                <span className="text-[11px] font-medium text-gold-ink">
                  View log →
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded-[12px] bg-canvas border border-line/70">
                  <div className="flex items-center gap-1.5 text-gold-ink">
                    <Flame className="w-4 h-4" />
                    <span className="font-serif font-semibold text-[28px] leading-none text-ink">
                      7
                    </span>
                    <span className="text-[11.5px] text-muted">days</span>
                  </div>
                  <div className="text-[11px] text-faint mt-1">Reading streak</div>
                </div>
                <div className="p-3 rounded-[12px] bg-canvas border border-line/70">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-serif font-semibold text-[28px] leading-none text-ink">
                      24
                    </span>
                    <span className="text-[11.5px] text-muted">pages</span>
                  </div>
                  <div className="text-[11px] text-faint mt-1">Read today</div>
                </div>
              </div>

              {/* 7-day mini bar chart */}
              <div className="mt-5">
                <div className="flex items-end justify-between gap-2 h-[72px] px-1">
                  {READING_LOG_WEEK.map((d, idx) => {
                    const hPct = Math.round((d.pages / maxPages) * 100);
                    const isToday = idx === READING_LOG_WEEK.length - 1;
                    return (
                      <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="w-full flex items-end justify-center h-[52px]">
                          <div
                            className={`w-full max-w-[20px] rounded-t-[4px] transition-all ${
                              isToday ? "bg-gold" : "bg-teal-ink/60"
                            }`}
                            style={{ height: `${Math.max(16, hPct)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-faint">
                          {d.day[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-muted mt-3 pt-3 border-t border-line/60">
                  <span>Last 7 days</span>
                  <span className="font-semibold text-ink">150 pages</span>
                </div>
              </div>
            </div>

            {/* Legends you read */}
            <div className="p-5 rounded-[16px] bg-panel border border-line">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-semibold tracking-[0.18em] text-gold-ink uppercase">
                    IN YOUR COLLECTION
                  </div>
                  <h3 className="font-serif font-semibold text-[22px] text-ink mt-0.5">
                    Legends you read
                  </h3>
                </div>
                <button
                  onClick={() => openModal("realms")}
                  className="text-[11.5px] font-medium text-teal-ink hover:underline"
                >
                  Realms
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {authors.map((a) => (
                  <button
                    key={a.name}
                    onClick={() => navigate("library")}
                    className="flex items-center gap-3 p-2 rounded-[12px] hover:bg-canvas/70 transition-colors text-left"
                  >
                    <img
                      src={a.img}
                      alt={a.name}
                      className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-serif font-semibold text-[18px] leading-tight text-ink">
                        {a.name}
                      </div>
                      <div className="text-[11.5px] text-faint">{a.realm}</div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => openModal("realms")}
                className="mt-4 w-full flex items-center justify-between px-3.5 py-2.5 rounded-[10px] bg-canvas border border-line/80 text-[12px] text-muted hover:text-ink hover:border-gold/50 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-gold-ink" />
                  Ocean lore · Sea legends
                </span>
                <span className="text-faint">3 volumes</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
