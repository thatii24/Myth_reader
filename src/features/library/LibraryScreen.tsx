import React from "react";
import { LayoutGrid, List, Columns3, ShieldCheck, BookOpen } from "lucide-react";
import { BookStatus, REALMS } from "../../data/studyData";
import { useStudyStore } from "../../store/useStudyStore";
import { BookJacketCard } from "../../components/ui/BookJacketCard";

export const LibraryScreen: React.FC = () => {
  const {
    books,
    libraryView,
    setLibraryView,
    libraryRealmFilter,
    setLibraryRealmFilter,
    libraryStatusFilter,
    setLibraryStatusFilter,
    openBookDetail,
    openBookInReader,
  } = useStudyStore();

  const filtered = books.filter((b) => {
    if (libraryRealmFilter && b.realm !== libraryRealmFilter) return false;
    if (libraryStatusFilter !== "all" && b.status !== libraryStatusFilter) return false;
    return true;
  });

  const statusTabs: { id: "all" | BookStatus; label: string }[] = [
    { id: "all", label: "All volumes" },
    { id: "in-progress", label: "In progress" },
    { id: "unread", label: "Unread" },
    { id: "finished", label: "Finished" },
  ];

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[1160px] mx-auto flex flex-col gap-7">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              THE PERSONAL COLLECTION
            </div>
            <h1 className="font-serif font-semibold text-[40px] leading-[1.08] text-ink mt-1">
              My library
            </h1>
            <p className="text-[14px] text-muted mt-1">
              Seven volumes, gathered across three realms.
            </p>
          </div>
          <div className="text-[12.5px] font-medium text-muted px-3.5 py-1.5 rounded-full bg-panel border border-line">
            {filtered.length} {filtered.length === 1 ? "volume" : "volumes"}
          </div>
        </header>

        {/* Three Realm Filter Banners (exact Figma engraved veil cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REALMS.map((realm) => {
            const count = books.filter((b) => b.realm === realm.id).length;
            const active = libraryRealmFilter === realm.id;
            return (
              <button
                key={realm.id}
                onClick={() => setLibraryRealmFilter(realm.id)}
                className={`relative h-[96px] rounded-[14px] overflow-hidden text-left border transition-all ${
                  active
                    ? "border-gold ring-2 ring-gold/30"
                    : "border-line hover:border-gold/50"
                }`}
              >
                <img
                  src={realm.coverImage}
                  alt={realm.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(17,35,45,0.95) 0%, rgba(23,34,45,0.72) 52%, rgba(23,34,45,0.18) 100%)",
                  }}
                />
                <div className="relative z-10 h-full px-5 flex flex-col justify-center text-[#f4efe6]">
                  <div className="text-[10px] font-semibold tracking-[0.18em] text-[#e8c477] uppercase">
                    {realm.subtitle}
                  </div>
                  <div className="font-serif font-semibold text-[23px] leading-tight mt-0.5">
                    {realm.name}
                  </div>
                  <div className="text-[11.5px] text-[#afbeca] mt-0.5">
                    {count} volumes {active ? "· Active filter" : ""}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter & View Mode Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-line/70">
          <div className="flex items-center gap-1.5 flex-wrap">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setLibraryStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all ${
                  libraryStatusFilter === tab.id
                    ? "bg-active-tab text-ink border border-line"
                    : "text-muted hover:text-ink border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-[10px] bg-panel border border-line">
            {[
              { id: "shelf" as const, label: "Shelf", icon: <Columns3 className="w-3.5 h-3.5" /> },
              { id: "grid" as const, label: "Grid", icon: <LayoutGrid className="w-3.5 h-3.5" /> },
              { id: "list" as const, label: "List", icon: <List className="w-3.5 h-3.5" /> },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setLibraryView(v.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-medium transition-all ${
                  libraryView === v.id
                    ? "bg-active-tab text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                {v.icon}
                <span>{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Volumes Display */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center rounded-[16px] bg-panel border border-line/70">
            <p className="font-serif text-[24px] text-ink">No volumes match this filter.</p>
            <button
              onClick={() => {
                setLibraryStatusFilter("all");
                if (libraryRealmFilter) setLibraryRealmFilter(libraryRealmFilter);
              }}
              className="mt-3 text-[13px] font-medium text-gold-ink hover:underline"
            >
              Show all volumes
            </button>
          </div>
        ) : libraryView === "shelf" ? (
          <div className="flex flex-col gap-10">
            <div className="relative pt-2 pb-6 px-4 rounded-[18px] bg-panel/50 border border-line/60">
              <div className="flex flex-wrap gap-6 items-end">
                {filtered.map((book) => (
                  <BookJacketCard
                    key={book.id}
                    book={book}
                    size="md"
                    showProgress
                    onClick={() => openBookDetail(book.id)}
                  />
                ))}
              </div>
              {/* Shelf ledge */}
              <div className="mt-6 h-2.5 rounded-full bg-gradient-to-r from-line/40 via-line to-line/40 shadow-inner" />
            </div>
          </div>
        ) : libraryView === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((book) => (
              <div
                key={book.id}
                onClick={() => openBookDetail(book.id)}
                className="flex gap-4 p-4 rounded-[16px] bg-panel border border-line hover:border-gold/50 transition-all cursor-pointer"
              >
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-[82px] h-[116px] rounded-[6px] object-cover border border-line shrink-0"
                />
                <div className="flex flex-col justify-between min-w-0 flex-1">
                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.16em] text-gold-ink uppercase">
                      {book.realmLabel}
                    </div>
                    <h3 className="font-serif font-semibold text-[21px] leading-tight text-ink mt-0.5 truncate">
                      {book.title}
                    </h3>
                    <p className="text-[12px] text-muted mt-0.5">{book.author}</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-faint mb-1">
                      <span>{book.pages} pages · {book.format}</span>
                      <span className="text-gold-ink font-medium">{book.progress}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-canvas overflow-hidden">
                      <div className="h-full bg-gold" style={{ width: `${book.progress}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[16px] bg-panel border border-line overflow-hidden divide-y divide-line/60">
            {filtered.map((book) => (
              <div
                key={book.id}
                onClick={() => openBookDetail(book.id)}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-canvas/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={book.coverImage}
                    alt={book.title}
                    className="w-10 h-14 rounded-[4px] object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-serif font-semibold text-[20px] text-ink truncate">
                      {book.title}
                    </div>
                    <div className="text-[12px] text-muted">
                      {book.author} · {book.realmLabel}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <span className="text-[12px] text-faint hidden sm:inline">
                    {book.pages} pages · {book.format}
                  </span>
                  <span className="text-[12px] font-semibold text-gold-ink w-10 text-right">
                    {book.progress}%
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openBookInReader(book.id);
                    }}
                    className="px-3 py-1.5 rounded-[8px] bg-active-tab text-ink text-[12px] font-medium hover:brightness-110 inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Read
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line/60 text-[12px] text-faint">
          <span>Select a volume to open its reading ledger.</span>
          <span className="flex items-center gap-1.5 text-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-ink" />
            <strong className="font-semibold tracking-[0.12em] uppercase text-[10.5px] text-teal-ink">
              LOCAL ARCHIVE
            </strong>
            · Original PDFs and scans never leave this device.
          </span>
        </footer>
      </div>
    </div>
  );
};
