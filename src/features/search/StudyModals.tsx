import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  BookOpen,
  Library,
  ScanLine,
  Bookmark,
  Settings,
  Home,
  ArrowRight,
  Upload,
  Check,
  ShieldCheck,
  CornerDownLeft,
  HardDrive,
  FileCheck2,
  Flame,
} from "lucide-react";
import { ASSETS, INK_OPTIONS, READING_LOG_WEEK, REALMS } from "../../data/studyData";
import { useStudyStore } from "../../store/useStudyStore";
import { ModalShell } from "../../components/ui/ModalShell";
import { vaultIpc } from "../../lib/ipc";

export const StudyModals: React.FC = () => {
  const {
    activeModal,
    closeModal,
    books,
    annotations,
    navigate,
    openBookDetail,
    openBookInReader,
    setLibraryRealmFilter,
    addBookToLibrary,
    notesInkFilter,
    setNotesInkFilter,
    setNotesSearchQuery,
    autoLockMinutes,
    setAutoLockMinutes,
    backupLocation,
    setLastBackupLabel,
    showToast,
  } = useStudyStore();

  // Command palette state
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);

  // Find a passage state
  const [passageQuery, setPassageQuery] = useState("");

  // Backup state
  const [backingUp, setBackingUp] = useState(false);

  const pdfInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCmdQuery("");
    setCmdIndex(0);
    setPassageQuery("");
  }, [activeModal]);

  const cmdItems = [
    {
      id: "saltbound",
      title: "The Saltbound Atlas",
      meta: "Thalia Vey",
      shortcut: "1",
      icon: <BookOpen className="w-4 h-4 text-gold-ink" />,
      action: () => openBookDetail("saltbound-atlas"),
    },
    {
      id: "resume",
      title: "Resume reading",
      meta: "Current spread",
      shortcut: "2",
      icon: <BookOpen className="w-4 h-4 text-teal-ink" />,
      action: () => openBookInReader("saltbound-atlas"),
    },
    {
      id: "library",
      title: "My library",
      meta: "Collection",
      shortcut: "3",
      icon: <Library className="w-4 h-4 text-muted" />,
      action: () => navigate("library"),
    },
    {
      id: "scanner",
      title: "Scanner studio",
      meta: "Tool",
      shortcut: "4",
      icon: <ScanLine className="w-4 h-4 text-muted" />,
      action: () => navigate("scanner"),
    },
    {
      id: "notes",
      title: "Commonplace book",
      meta: "Notes & highlights",
      shortcut: "5",
      icon: <Bookmark className="w-4 h-4 text-muted" />,
      action: () => navigate("notes"),
    },
    {
      id: "settings",
      title: "Preferences",
      meta: "Settings & security",
      shortcut: "6",
      icon: <Settings className="w-4 h-4 text-muted" />,
      action: () => navigate("settings"),
    },
    {
      id: "home",
      title: "Study home",
      meta: "Dashboard",
      shortcut: "7",
      icon: <Home className="w-4 h-4 text-muted" />,
      action: () => navigate("home"),
    },
  ].filter((item) => {
    if (!cmdQuery.trim()) return true;
    const q = cmdQuery.toLowerCase();
    return item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
  });

  const recentPassages = [
    {
      id: "p1",
      title: "A map remembers the shore",
      bookId: "saltbound-atlas",
      book: "The Saltbound Atlas · p. 129",
    },
    {
      id: "p2",
      title: "A reminder to return to the water",
      bookId: "saltbound-atlas",
      book: "The Saltbound Atlas · p. 129",
    },
    {
      id: "p3",
      title: "A flame borrowed from every visitor",
      bookId: "ember-oracle",
      book: "The Ember Oracle · p. 54",
    },
    {
      id: "p4",
      title: "The ember as a memory",
      bookId: "ember-oracle",
      book: "The Ember Oracle · p. 55",
    },
  ].filter((p) =>
    !passageQuery.trim()
      ? true
      : `${p.title} ${p.book}`.toLowerCase().includes(passageQuery.toLowerCase())
  );

  const maxWeekPages = Math.max(...READING_LOG_WEEK.map((d) => d.pages));

  return (
    <>
      {/* 1. Command Palette (2:14456 Night Sea / 2:14457 Parchment) */}
      <ModalShell
        open={activeModal === "command-palette"}
        onClose={closeModal}
        hideHeader
        maxWidthClass="max-w-[592px]"
      >
        <div className="flex flex-col">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-line/70">
            <Search className="w-4 h-4 text-gold-ink shrink-0" />
            <input
              value={cmdQuery}
              onChange={(e) => {
                setCmdQuery(e.target.value);
                setCmdIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCmdIndex((i) => Math.min(cmdItems.length - 1, i + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCmdIndex((i) => Math.max(0, i - 1));
                } else if (e.key === "Enter" && cmdItems[cmdIndex]) {
                  e.preventDefault();
                  cmdItems[cmdIndex].action();
                }
              }}
              placeholder="Jump to a book, room or action…"
              autoFocus
              className="flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-faint focus:outline-none"
            />
            <kbd className="px-2 py-0.5 rounded bg-canvas border border-line text-[11px] text-faint">
              Esc
            </kbd>
          </div>

          <div className="p-3 max-h-[360px] overflow-y-auto">
            <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              QUICK ACCESS
            </div>
            <div className="flex flex-col gap-1 mt-1">
              {cmdItems.map((item, idx) => (
                <button
                  key={item.id}
                  onMouseEnter={() => setCmdIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[10px] text-left transition-colors ${
                    idx === cmdIndex ? "bg-active-tab text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <div>
                      <div className="text-[13.5px] font-medium text-ink">{item.title}</div>
                      <div className="text-[11.5px] text-faint">{item.meta}</div>
                    </div>
                  </div>
                  <kbd className="text-[11px] px-1.5 py-0.5 rounded bg-canvas border border-line text-faint">
                    ⌘ {item.shortcut}
                  </kbd>
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3 border-t border-line/70 bg-canvas/50 flex items-center justify-between text-[11px] text-faint">
            <div className="flex items-center gap-3">
              <span>↑ ↓ Navigate</span>
              <span>↵ Open</span>
              <span>⌫ Clear search</span>
            </div>
            <span className="font-semibold tracking-[0.16em] uppercase text-teal-ink">
              LOCAL INDEX
            </span>
          </div>
        </div>
      </ModalShell>

      {/* 2. Add a book (2:14458 Night Sea / 2:14459 Parchment) */}
      <ModalShell
        open={activeModal === "add-book"}
        onClose={closeModal}
        title="Add a book"
        subtitle="Choose a PDF, or scan the pages of a physical book."
        maxWidthClass="max-w-[520px]"
      >
        <div className="p-6 flex flex-col gap-4">
          <div
            onClick={() => pdfInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) {
                addBookToLibrary(f.name.replace(/.pdf$/i, ""), "Imported Volume", "PDF", 120);
                closeModal();
                navigate("library");
                showToast(`Imported "${f.name}" into your local vault`);
              }
            }}
            className="p-7 rounded-[14px] border-2 border-dashed border-line hover:border-gold bg-canvas/60 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-6 h-6 text-gold-ink mx-auto mb-2" />
            <div className="font-serif font-semibold text-[21px] text-ink">
              Drop a PDF here
            </div>
            <p className="text-[12.5px] text-muted mt-1">
              Or click to browse local PDFs from your computer
            </p>
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  addBookToLibrary(f.name.replace(/.pdf$/i, ""), "Imported Volume", "PDF", 120);
                  closeModal();
                  navigate("library");
                  showToast(`Imported "${f.name}" into your local vault`);
                }
              }}
            />
          </div>

          <button
            onClick={() => {
              closeModal();
              navigate("scanner");
            }}
            className="w-full flex items-center justify-between p-4 rounded-[14px] bg-canvas border border-line hover:border-gold/60 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-[10px] bg-active-tab flex items-center justify-center text-teal-ink">
                <ScanLine className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[14px] font-semibold text-ink">Scan a physical book</div>
                <div className="text-[12px] text-muted">
                  Photograph, clean up, and bind pages into a PDF.
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-gold-ink shrink-0" />
          </button>

          <div className="flex items-center justify-between pt-2 text-[11.5px] text-faint">
            <span className="inline-flex items-center gap-1.5 text-teal-ink font-semibold tracking-[0.14em] uppercase text-[10.5px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              PRIVATE BY DESIGN
            </span>
            <span>Books stay on this device.</span>
          </div>
        </div>
      </ModalShell>

      {/* 3. Reading log (2:14460 Night Sea / 2:14461 Parchment) */}
      <ModalShell
        open={activeModal === "reading-log"}
        onClose={closeModal}
        title="Reading log"
        subtitle="A week in your personal study."
        maxWidthClass="max-w-[520px]"
      >
        <div className="p-6 flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="flex items-center gap-1.5 text-gold-ink">
                <Flame className="w-4 h-4" />
                <span className="font-serif font-semibold text-[30px] leading-none text-ink">7</span>
              </div>
              <div className="text-[11.5px] text-muted mt-1">Day streak</div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="font-serif font-semibold text-[30px] leading-none text-ink">24</div>
              <div className="text-[11.5px] text-muted mt-1">Pages today</div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="font-serif font-semibold text-[30px] leading-none text-ink">150</div>
              <div className="text-[11.5px] text-muted mt-1">Pages this week</div>
            </div>
          </div>

          <div className="p-4 rounded-[14px] bg-canvas border border-line/80">
            <div className="flex items-center justify-between text-[10.5px] font-semibold tracking-[0.18em] uppercase text-faint mb-4">
              <span>PAGES READ</span>
              <span className="text-gold-ink">12 – 18 DECEMBER</span>
            </div>

            <div className="flex items-end justify-between gap-2.5 h-[126px]">
              {READING_LOG_WEEK.map((d, i) => {
                const pct = Math.round((d.pages / maxWeekPages) * 100);
                const isToday = i === READING_LOG_WEEK.length - 1;
                return (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-medium text-muted">{d.pages}</span>
                    <div className="w-full flex items-end justify-center h-[80px]">
                      <div
                        className={`w-full max-w-[28px] rounded-t-[6px] ${
                          isToday ? "bg-gold" : "bg-teal-ink/70"
                        }`}
                        style={{ height: `${Math.max(18, pct)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-faint">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10.5px] font-semibold tracking-[0.16em] uppercase text-faint">
              ACTIVITY ON THIS DEVICE
            </span>
            <button
              onClick={closeModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105"
            >
              <span>Done</span>
              <CornerDownLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 4. Your realms (2:14462 Night Sea / 2:14463 Parchment) */}
      <ModalShell
        open={activeModal === "realms"}
        onClose={closeModal}
        title="Your realms"
        subtitle="Choose a realm to view its volumes."
        maxWidthClass="max-w-[520px]"
      >
        <div className="p-6 flex flex-col gap-3">
          {REALMS.map((realm) => {
            const count = books.filter((b) => b.realm === realm.id).length;
            return (
              <button
                key={realm.id}
                onClick={() => {
                  setLibraryRealmFilter(realm.id);
                  closeModal();
                  navigate("library");
                }}
                className="group flex items-center justify-between p-3.5 rounded-[14px] bg-canvas border border-line hover:border-gold/70 transition-all text-left"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={realm.coverImage}
                    alt={realm.name}
                    className="w-16 h-12 rounded-[8px] object-cover border border-line"
                  />
                  <div>
                    <div className="font-serif font-semibold text-[21px] leading-tight text-ink">
                      {realm.name}
                    </div>
                    <div className="text-[12px] text-muted mt-0.5">
                      {count} volumes · {realm.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gold-ink group-hover:translate-x-1 transition-transform" />
              </button>
            );
          })}
          <div className="text-center text-[12px] text-faint pt-2">
            {books.length} volumes across 3 realms
          </div>
        </div>
      </ModalShell>

      {/* 5. Import a capture (2:11547 Night Sea / 2:11740 Parchment) */}
      <ModalShell
        open={activeModal === "import-capture"}
        onClose={closeModal}
        title="Bring in your pages"
        subtitle="Select a local photo batch to detect its edges and prepare it for reading. Nothing leaves this device."
        maxWidthClass="max-w-[480px]"
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="relative h-[168px] rounded-[12px] overflow-hidden border border-line bg-canvas">
            <img
              src={ASSETS.scanImportPreview}
              alt="Sounding Sea field plates preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-[#f4efe6]">
              <div className="font-serif font-semibold text-[18px]">
                Sounding Sea · field plates
              </div>
              <div className="text-[11.5px] text-[#afbeca]">
                4 local photographs · 4 edges detected per page
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              closeModal();
              showToast("Loaded Sounding Sea · field plates batch into Scanner Studio");
            }}
            className="w-full py-3 rounded-[11px] bg-gold text-on-gold font-semibold text-[13.5px] hover:brightness-105 transition-all"
          >
            Review this batch
          </button>
        </div>
      </ModalShell>

      {/* 6. Forged PDF (2:11569 Night Sea / 2:11762 Parchment) */}
      <ModalShell
        open={activeModal === "forged-pdf"}
        onClose={closeModal}
        title="Your PDF is ready"
        maxWidthClass="max-w-[480px]"
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3.5 p-4 rounded-[14px] bg-canvas border border-line">
            <div className="w-11 h-11 rounded-[10px] bg-active-tab flex items-center justify-center text-teal-ink shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-ink truncate">
                The Sounding Sea · field plates.pdf
              </div>
              <div className="text-[12px] text-muted mt-0.5">
                4 cleaned pages · Bound locally
              </div>
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-muted">
            The four cleaned pages are bound together in reading order. Your original photos are unchanged.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={closeModal}
              className="px-4 py-2.5 rounded-[10px] bg-canvas border border-line text-[13px] font-medium text-ink hover:border-gold/60"
            >
              Back to studio
            </button>
            <button
              onClick={() => {
                addBookToLibrary("The Sounding Sea · Field Plates", "Lyra Voss", "SCAN", 4);
                closeModal();
                navigate("library");
                showToast("Added forged PDF to My library");
              }}
              className="px-5 py-2.5 rounded-[10px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105"
            >
              Open my library
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 7. Find a passage (2:13023 Night Sea / 2:13256 Parchment) */}
      <ModalShell
        open={activeModal === "find-passage"}
        onClose={closeModal}
        title="Find a passage"
        maxWidthClass="max-w-[548px]"
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={passageQuery}
              onChange={(e) => setPassageQuery(e.target.value)}
              placeholder="Type a book, chapter or word…"
              autoFocus
              className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-canvas border border-line text-[14px] text-ink placeholder:text-faint focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase mb-2">
              RECENT PASSAGES
            </div>
            <div className="flex flex-col gap-1.5">
              {recentPassages.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setNotesSearchQuery(p.title);
                    closeModal();
                    navigate("notes");
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-[11px] bg-canvas border border-line/70 hover:border-gold/60 text-left transition-colors"
                >
                  <div>
                    <div className="font-serif font-semibold text-[18px] text-ink">
                      {p.title}
                    </div>
                    <div className="text-[11.5px] text-muted">{p.book}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-faint" />
                </button>
              ))}
              {recentPassages.length === 0 && (
                <p className="text-[13px] text-faint py-4 text-center">
                  No recent passages match “{passageQuery}”.
                </p>
              )}
            </div>
          </div>

          <div className="text-[12px] text-faint">
            Type to filter these recent passages. ({annotations.length} saved in commonplace book)
          </div>
        </div>
      </ModalShell>

      {/* 8. Choose an ink (2:13086 Night Sea / 2:13319 Parchment) */}
      <ModalShell
        open={activeModal === "choose-ink"}
        onClose={closeModal}
        title="Choose an ink"
        maxWidthClass="max-w-[352px]"
      >
        <div className="p-4 flex flex-col gap-1.5">
          {INK_OPTIONS.map((opt) => {
            const active = notesInkFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => {
                  setNotesInkFilter(opt.id);
                  closeModal();
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-[12px] border text-left transition-all ${
                  active
                    ? "bg-active-tab border-gold/60 text-ink"
                    : "bg-canvas/60 border-transparent hover:border-line text-muted hover:text-ink"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: opt.color }}
                  />
                  <div>
                    <div className="text-[13.5px] font-medium text-ink">{opt.label}</div>
                    <div className="text-[11px] text-faint">{opt.description}</div>
                  </div>
                </div>
                {active && <Check className="w-4 h-4 text-gold-ink" />}
              </button>
            );
          })}
        </div>
      </ModalShell>

      {/* 9. A Thread of Fire · excerpt (2:13111 Night Sea / 2:13344 Parchment) */}
      <ModalShell
        open={activeModal === "thread-excerpt"}
        onClose={closeModal}
        title="A Thread of Fire"
        subtitle="The Ember Oracle · Ione Vale · p. 54"
        maxWidthClass="max-w-[526px]"
      >
        <div className="p-6 flex flex-col gap-5">
          <blockquote className="font-serif italic text-[23px] leading-relaxed text-gold-ink pl-4 border-l-[3px] border-gold">
            “The oracle kept no flame of her own. She borrowed one from every visitor.”
          </blockquote>
          <p className="font-reading text-[18px] leading-[1.75] text-ink/90">
            At the threshold Ione watched the old woman open her hand. What glowed in her palm was not a star, as the village stories claimed, but a small and stubborn ember. Its heat was the heat of every hearth it had once called home.
          </p>
          <div className="flex items-center justify-between pt-2 border-t border-line/60">
            <button
              onClick={() => openBookInReader("ember-oracle", true)}
              className="text-[13px] font-medium text-teal-ink hover:underline"
            >
              Open in reader →
            </button>
            <button
              onClick={closeModal}
              className="px-4 py-2 rounded-[10px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105"
            >
              Back to my notes
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 10. Auto-lock interval (2:14123 Night Sea / 2:14289 Parchment) */}
      <ModalShell
        open={activeModal === "auto-lock"}
        onClose={closeModal}
        title="Lock after inactivity"
        subtitle="Your study will ask for its passphrase after this time without keyboard or pointer activity."
        maxWidthClass="max-w-[424px]"
      >
        <div className="p-5 flex flex-col gap-2">
          {([5, 15, 30, 60] as const).map((mins) => {
            const active = autoLockMinutes === mins;
            return (
              <button
                key={mins}
                onClick={() => {
                  setAutoLockMinutes(mins);
                  closeModal();
                  showToast(`Auto-lock set to ${mins} minutes`);
                }}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-[12px] border text-[14px] font-medium transition-all ${
                  active
                    ? "bg-active-tab border-gold text-ink"
                    : "bg-canvas border-line/70 text-muted hover:text-ink hover:border-line"
                }`}
              >
                <span>{mins} minutes</span>
                {active && <Check className="w-4 h-4 text-gold-ink" />}
              </button>
            );
          })}
        </div>
      </ModalShell>

      {/* 11. Back up the vault (2:14153 Night Sea / 2:14319 Parchment) */}
      <ModalShell
        open={activeModal === "backup-vault"}
        onClose={closeModal}
        title="Back up your vault"
        subtitle="Save a private, encrypted copy of your books, annotations and reading positions. Keep a separate copy of your passphrase."
        maxWidthClass="max-w-[472px]"
      >
        <div className="p-6 flex flex-col gap-5">
          <div className="p-4 rounded-[12px] bg-canvas border border-line flex items-center gap-3.5">
            <HardDrive className="w-5 h-5 text-gold-ink shrink-0" />
            <div>
              <div className="text-[10.5px] font-semibold tracking-[0.18em] text-faint uppercase">
                LOCAL DESTINATION
              </div>
              <div className="text-[14px] font-medium text-ink mt-0.5">{backupLocation}</div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              onClick={closeModal}
              className="px-4 py-2.5 rounded-[10px] bg-canvas border border-line text-[13px] font-medium text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              disabled={backingUp}
              onClick={async () => {
                setBackingUp(true);
                const res = await vaultIpc.backupVault(backupLocation);
                setLastBackupLabel(res.timestamp);
                setBackingUp(false);
                closeModal();
                showToast(`Encrypted vault backup saved (${res.timestamp})`);
              }}
              className="px-5 py-2.5 rounded-[10px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105 disabled:opacity-70"
            >
              {backingUp ? "Encrypting backup…" : "Save encrypted copy"}
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
};
