import React from "react";
import { Search, Droplets, Layers, BookOpen, Trash2, Download, ShieldCheck, Sparkles, X } from "lucide-react";
import { INK_OPTIONS } from "../../data/studyData";
import { useStudyStore } from "../../store/useStudyStore";

/**
 * Implements Figma nodes 2:94 (Notes and highlights · Night Sea)
 * and 2:98 (Notes and highlights · Parchment).
 */
export const NotesScreen: React.FC = () => {
  const {
    annotations,
    notesInkFilter,
    notesGroupedByBook,
    toggleNotesGrouped,
    notesSearchQuery,
    setNotesSearchQuery,
    notesBookFilter,
    setNotesBookFilter,
    openModal,
    openBookInReader,
    deleteAnnotation,
    showToast,
  } = useStudyStore();

  const filtered = annotations.filter((a) => {
    if (notesBookFilter && a.bookId !== notesBookFilter) return false;
    if (notesInkFilter !== "all" && a.ink !== notesInkFilter) return false;
    if (notesSearchQuery.trim()) {
      const q = notesSearchQuery.toLowerCase();
      const hay = `${a.bookTitle} ${a.author} ${a.quote ?? ""} ${a.note ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeInkObj = INK_OPTIONS.find((i) => i.id === notesInkFilter) ?? INK_OPTIONS[0];

  const grouped = filtered.reduce<Record<string, typeof filtered>>((acc, ann) => {
    const key = ann.bookId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(ann);
    return acc;
  }, {});

  const handleExportMarkdown = () => {
    const md = filtered
      .map(
        (a) =>
          `### ${a.bookTitle} (${a.author}) — p. ${a.page}\n${
            a.quote ? `> ${a.quote}\n` : ""
          }${a.note ? `${a.note}\n` : ""}`
      )
      .join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "odyssey-commonplace-notes.md";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported notes to Markdown");
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[1060px] mx-auto flex flex-col gap-7">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              COMMONPLACE BOOK
            </div>
            <h1 className="font-serif font-semibold text-[40px] leading-[1.08] text-ink mt-1">
              Notes and highlights
            </h1>
            <p className="text-[14px] text-muted mt-1">
              A place for the lines you saved and the thoughts they left behind.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-panel border border-line text-[12px] text-teal-ink font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Private on this device
            </span>
            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-panel border border-line text-[12.5px] font-medium text-ink hover:border-gold/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-gold-ink" />
              Export Markdown
            </button>
          </div>
        </header>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={notesSearchQuery}
              onChange={(e) => setNotesSearchQuery(e.target.value)}
              placeholder="Search passages, books or notes…"
              className="w-full pl-10 pr-28 py-2.5 rounded-[12px] bg-panel border border-line text-[13.5px] text-ink placeholder:text-faint focus:outline-none focus:border-gold transition-colors"
            />
            <button
              onClick={() => openModal("find-passage")}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-[7px] bg-canvas border border-line text-[11px] font-medium text-gold-ink hover:border-gold/60"
            >
              Find passage
            </button>
          </div>

          <button
            onClick={() => openModal("choose-ink")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-panel border border-line text-[13px] font-medium text-ink hover:border-gold/60 transition-colors"
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeInkObj.color }}
            />
            <Droplets className="w-3.5 h-3.5 text-faint" />
            <span>{activeInkObj.label}</span>
          </button>

          <button
            onClick={toggleNotesGrouped}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] border text-[13px] font-medium transition-colors ${
              notesGroupedByBook
                ? "bg-active-tab border-line text-ink"
                : "bg-panel border-line text-muted hover:text-ink"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-teal-ink" />
            <span>Grouped by book</span>
          </button>

          {notesBookFilter && (
            <button
              onClick={() => setNotesBookFilter(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-gold/15 border border-gold/40 text-[12px] font-medium text-gold-ink"
            >
              <span>Filtered to volume</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Notes Content */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center rounded-[16px] bg-panel border border-line/70">
            <p className="font-serif text-[24px] text-ink">No matching passages found.</p>
            <p className="text-[13px] text-muted mt-1">
              Try another search term or switch back to All ink.
            </p>
          </div>
        ) : notesGroupedByBook ? (
          <div className="flex flex-col gap-6">
            {Object.entries(grouped).map(([bookId, items]) => {
              const first = items[0];
              return (
                <section
                  key={bookId}
                  className="rounded-[18px] bg-panel border border-line overflow-hidden"
                >
                  <div className="px-6 py-4 bg-canvas/50 border-b border-line/70 flex items-center justify-between">
                    <div>
                      <h2 className="font-serif font-semibold text-[25px] leading-tight text-ink">
                        {first.bookTitle}
                      </h2>
                      <div className="text-[12.5px] text-muted mt-0.5">{first.author}</div>
                    </div>
                    <span className="text-[12px] font-medium text-gold-ink px-3 py-1 rounded-full bg-panel border border-line">
                      {items.length} {items.length === 1 ? "note" : "notes"}
                    </span>
                  </div>

                  <div className="divide-y divide-line/60">
                    {items.map((item) => {
                      const inkColor =
                        INK_OPTIONS.find((o) => o.id === item.ink)?.color ?? "#e8b84a";
                      return (
                        <div key={item.id} className="p-6 flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-[12px]">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: inkColor }}
                              />
                              <span className="font-semibold text-gold-ink">p. {item.page}</span>
                              <span className="text-faint">· {item.createdAt}</span>
                            </div>

                            <button
                              onClick={() => deleteAnnotation(item.id)}
                              aria-label="Delete note"
                              className="text-faint hover:text-ink transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {item.quote && (
                            <blockquote
                              className="font-serif text-[22px] leading-relaxed text-ink pl-4 border-l-[3px]"
                              style={{ borderColor: inkColor }}
                            >
                              {item.quote}
                            </blockquote>
                          )}

                          {item.note && (
                            <p className="text-[14.5px] leading-relaxed text-ink/90">
                              {item.note}
                            </p>
                          )}

                          {item.referenceQuote && (
                            <div className="text-[12.5px] italic text-muted">
                              {item.referenceQuote}
                            </div>
                          )}

                          <div className="flex items-center gap-4 pt-1">
                            <button
                              onClick={() => openBookInReader(item.bookId, true)}
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-teal-ink hover:underline"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Return to page</span>
                            </button>

                            {item.hasExcerptModal && (
                              <button
                                onClick={() => openModal("thread-excerpt")}
                                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-gold-ink hover:underline"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Read excerpt</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((item) => {
              const inkColor = INK_OPTIONS.find((o) => o.id === item.ink)?.color ?? "#e8b84a";
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-[16px] bg-panel border border-line flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: inkColor }} />
                      <span className="font-semibold text-ink">{item.bookTitle}</span>
                      <span className="text-faint">· p. {item.page}</span>
                    </div>
                    <button
                      onClick={() => openBookInReader(item.bookId, true)}
                      className="text-teal-ink hover:underline font-medium"
                    >
                      Return to page
                    </button>
                  </div>
                  {item.quote && (
                    <p className="font-serif text-[21px] text-ink">{item.quote}</p>
                  )}
                  {item.note && <p className="text-[14px] text-muted">{item.note}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
