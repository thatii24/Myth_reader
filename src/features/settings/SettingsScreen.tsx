import React from "react";
import { Lock, ShieldCheck, HardDrive, Palette, Clock, ChevronRight, BookOpen, Check } from "lucide-react";
import { ASSETS } from "../../data/studyData";
import { ReaderTheme, useStudyStore } from "../../store/useStudyStore";
import { BackendSettingsCard } from "./BackendSettingsCard";

/**
 * Implements Figma nodes 2:102 (Settings and security · Night Sea)
 * and 2:106 (Settings and security · Parchment).
 */
export const SettingsScreen: React.FC = () => {
  const {
    lock,
    autoLockMinutes,
    lockWhenMinimized,
    toggleLockWhenMinimized,
    backupLocation,
    lastBackupLabel,
    studyTheme,
    setStudyTheme,
    readerTheme,
    setReaderTheme,
    openModal,
    openBookInReader,
  } = useStudyStore();

  const readerPapers: { id: ReaderTheme; label: string; dot: string }[] = [
    { id: "night-sea", label: "Night Sea", dot: "#17383f" },
    { id: "parchment", label: "Parchment", dot: "#f4edd9" },
    { id: "sepia", label: "Sepia", dot: "#dcc7a4" },
    { id: "oled", label: "OLED black", dot: "#000000" },
  ];

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[980px] mx-auto flex flex-col gap-7">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line/70">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              PREFERENCES & VAULT
            </div>
            <h1 className="font-serif font-semibold text-[40px] leading-[1.08] text-ink mt-1">
              Settings and security
            </h1>
            <p className="text-[14px] text-muted mt-1">
              Make this study yours. Your books, notes and keys stay on this device.
            </p>
          </div>

          <button
            onClick={lock}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-panel border border-line text-[13px] font-medium text-ink hover:border-gold/70 transition-colors"
          >
            <Lock className="w-4 h-4 text-gold-ink" />
            <span>Lock study now</span>
          </button>
        </header>

        {/* SECURITY · Your library vault */}
        <section className="rounded-[18px] bg-panel border border-line p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={ASSETS.aegisSeal}
                alt="Aegis bronze vault seal"
                className="w-14 h-14 rounded-[12px] object-cover border border-gold/40 shrink-0"
              />
              <div>
                <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  SECURITY
                </div>
                <h2 className="font-serif font-semibold text-[25px] leading-tight text-ink">
                  Your library vault
                </h2>
                <p className="text-[13px] text-muted mt-0.5">
                  Books, scans and annotations are encrypted at rest. Only your passphrase opens this study.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-active-tab text-teal-ink text-[12px] font-medium shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              Encryption active
            </span>
          </div>

          <div className="divide-y divide-line/60 border-t border-line/60">
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-medium text-ink">At-rest encryption</div>
                <div className="text-[12.5px] text-muted">
                  SQLCipher + ChaCha20-Poly1305 chunked vault
                </div>
              </div>
              <span className="text-[12.5px] font-semibold text-teal-ink">Encryption active</span>
            </div>

            <button
              onClick={() => openModal("auto-lock")}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:bg-canvas/40 -mx-2 px-2 rounded-[10px] transition-colors"
            >
              <div>
                <div className="text-[14px] font-medium text-ink">Auto-lock after inactivity</div>
                <div className="text-[12.5px] text-muted">
                  Require your passphrase when you return.
                </div>
              </div>
              <div className="flex items-center gap-2 text-[13px] font-semibold text-gold-ink">
                <Clock className="w-4 h-4" />
                <span>{autoLockMinutes} minutes</span>
                <ChevronRight className="w-4 h-4 text-faint" />
              </div>
            </button>

            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-medium text-ink">Lock when minimized</div>
                <div className="text-[12.5px] text-muted">
                  Close the vault when the study leaves the foreground.
                </div>
              </div>
              <button
                onClick={toggleLockWhenMinimized}
                role="switch"
                aria-checked={lockWhenMinimized}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  lockWhenMinimized ? "bg-gold" : "bg-line"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    lockWhenMinimized ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* STORAGE · Local backups */}
        <section className="rounded-[18px] bg-panel border border-line p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5" />
                STORAGE
              </div>
              <h2 className="font-serif font-semibold text-[25px] leading-tight text-ink mt-0.5">
                Local backups
              </h2>
              <p className="text-[13px] text-muted mt-0.5">
                A portable copy of your study, kept somewhere you choose. No account or cloud required.
              </p>
            </div>

            <button
              onClick={() => openModal("backup-vault")}
              className="px-4 py-2.5 rounded-[11px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105 transition-all shadow-sm"
            >
              Back up now
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="text-[11px] text-faint uppercase tracking-wider">Backup location</div>
              <div className="text-[13.5px] font-medium text-ink mt-1">{backupLocation}</div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="text-[11px] text-faint uppercase tracking-wider">Last backup</div>
              <div className="text-[13.5px] font-medium text-ink mt-1">{lastBackupLabel}</div>
            </div>
          </div>
        </section>

        {/* ATMOSPHERE · Study appearance & Reading paper */}
        <section className="rounded-[18px] bg-panel border border-line p-6 flex flex-col gap-5">
          <div>
            <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              ATMOSPHERE
            </div>
            <h2 className="font-serif font-semibold text-[25px] leading-tight text-ink mt-0.5">
              Study appearance
            </h2>
            <p className="text-[13px] text-muted mt-0.5">Applies to the entire study</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => setStudyTheme("night-sea")}
              className={`p-4 rounded-[14px] text-left border transition-all flex items-start gap-4 ${
                studyTheme === "night-sea"
                  ? "border-gold ring-2 ring-gold/30 bg-[#0b1f3a] text-[#f4efe6]"
                  : "border-line bg-[#0b1f3a] text-[#f4efe6] opacity-85 hover:opacity-100"
              }`}
            >
              <div className="w-12 h-12 rounded-[10px] bg-[#102a43] border border-[#30465a] flex items-center justify-center font-serif font-semibold text-[22px] text-[#e8c477] shrink-0">
                Aa
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-semibold text-[20px]">Night Sea</span>
                  {studyTheme === "night-sea" && <Check className="w-4 h-4 text-[#e8b84a]" />}
                </div>
                <p className="text-[12px] text-[#afbeca] mt-0.5">
                  Deep navy, ocean teal and celestial gold.
                </p>
              </div>
            </button>

            <button
              onClick={() => setStudyTheme("parchment")}
              className={`p-4 rounded-[14px] text-left border transition-all flex items-start gap-4 ${
                studyTheme === "parchment"
                  ? "border-gold ring-2 ring-gold/30 bg-[#f4efe6] text-[#142b40]"
                  : "border-line bg-[#f4efe6] text-[#142b40] opacity-85 hover:opacity-100"
              }`}
            >
              <div className="w-12 h-12 rounded-[10px] bg-[#fbf8f0] border border-[#cdc6b7] flex items-center justify-center font-serif font-semibold text-[22px] text-[#79511b] shrink-0">
                Aa
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-semibold text-[20px]">Parchment</span>
                  {studyTheme === "parchment" && <Check className="w-4 h-4 text-[#79511b]" />}
                </div>
                <p className="text-[12px] text-[#506170] mt-0.5">
                  Warm marble, bronze and dark sea ink.
                </p>
              </div>
            </button>
          </div>

          {/* Reading paper quick selector */}
          <div className="pt-4 border-t border-line/60 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-ink">Reading paper</div>
              <div className="text-[12.5px] text-muted">
                Night Sea, Parchment, Sepia or OLED black
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {readerPapers.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setReaderTheme(p.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px] font-medium transition-all ${
                      readerTheme === p.id
                        ? "bg-active-tab border-gold text-ink"
                        : "bg-canvas border-line text-muted hover:text-ink"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
                      style={{ backgroundColor: p.dot }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => openBookInReader(undefined, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-canvas border border-line text-[13px] font-medium text-ink hover:border-gold/60 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-gold-ink" />
              <span>Open reader</span>
            </button>
          </div>
        </section>
        {/* BACKEND, DATABASE & CLOUD AI */}
        <BackendSettingsCard />
      </div>
    </div>
  );
};
