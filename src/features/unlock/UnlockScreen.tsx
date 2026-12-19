import React, { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, ShieldCheck, Pause, Play, Moon, Sun, CornerDownLeft } from "lucide-react";
import { ASSETS } from "../../data/studyData";
import { useStudyStore } from "../../store/useStudyStore";
import { vaultIpc } from "../../lib/ipc";

export const UnlockScreen: React.FC = () => {
  const { studyTheme, setStudyTheme, reduceMotion, toggleReduceMotion, unlock } = useStudyStore();
  const [passphrase, setPassphrase] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const gateImg = studyTheme === "night-sea" ? ASSETS.luminousGate : ASSETS.marbleGate;

  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (unlocking) return;
    setUnlocking(true);
    await vaultIpc.unlockVault(passphrase || "lyra-sanctuary");
    unlock();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-canvas text-ink flex flex-col justify-between select-none">
      {/* Full-bleed Aegean / Marble Gate artwork */}
      <motion.img
        src={gateImg}
        alt={studyTheme === "night-sea" ? "The Luminous Gate" : "The Marble Gate"}
        animate={reduceMotion ? undefined : { scale: [1.0, 1.035, 1.0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      {/* Atmospheric readability vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            studyTheme === "night-sea"
              ? "radial-gradient(circle at 50% 45%, rgba(7,25,42,0.52) 0%, rgba(9,26,44,0.86) 72%, rgba(7,20,34,0.94) 100%)"
              : "radial-gradient(circle at 50% 45%, rgba(250,245,232,0.48) 0%, rgba(244,239,230,0.84) 72%, rgba(237,231,219,0.92) 100%)",
        }}
      />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <span className="font-serif font-semibold text-[22px] text-ink">Odyssey Reader</span>
          <span className="w-1 h-1 rounded-full bg-gold-ink/60" />
          <span className="text-[11px] font-medium tracking-[0.22em] text-gold-ink uppercase">
            A PRIVATE READING STUDY
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setStudyTheme(studyTheme === "night-sea" ? "parchment" : "night-sea")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-panel/85 border border-line text-[12px] font-medium text-muted hover:text-ink transition-colors backdrop-blur-md"
          >
            {studyTheme === "night-sea" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{studyTheme === "night-sea" ? "Parchment" : "Night Sea"}</span>
          </button>

          <button
            onClick={toggleReduceMotion}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-panel/85 border border-line text-[12px] font-medium text-muted hover:text-ink transition-colors backdrop-blur-md"
          >
            {reduceMotion ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{reduceMotion ? "Resume motion" : "Pause motion"}</span>
          </button>
        </div>
      </header>

      {/* Center Sanctuary Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 26 }}
          className="w-full max-w-[460px] rounded-[22px] border border-line/90 p-9 backdrop-blur-xl shadow-[0_32px_80px_rgba(0,0,0,0.45)]"
          style={{ backgroundColor: "var(--card-overlay)" }}
        >
          <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] text-gold-ink uppercase">
            <Lock className="w-3.5 h-3.5" />
            <span>LOCAL VAULT</span>
          </div>

          <h1 className="font-serif font-semibold text-[48px] leading-[1.02] text-ink mt-3">
            The library <span className="italic font-medium text-gold-ink">awaits.</span>
          </h1>

          <p className="text-[14px] leading-relaxed text-muted mt-3.5">
            Welcome back, Lyra. Unlock your private study and return to the page you left behind.
          </p>

          <form onSubmit={handleUnlock} className="mt-7 flex flex-col gap-4">
            <div>
              <label
                htmlFor="vault-passphrase"
                className="block text-[11.5px] font-medium tracking-wide text-muted mb-2"
              >
                Vault passphrase
              </label>
              <div className="relative">
                <input
                  id="vault-passphrase"
                  type={showPass ? "text" : "password"}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter passphrase"
                  autoFocus
                  className="w-full px-4 py-3 pr-11 rounded-[12px] bg-rail border border-line text-[14px] text-ink placeholder:text-faint focus:outline-none focus:border-gold transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle passphrase visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-ink transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-[12px] bg-gold text-on-gold font-semibold text-[14px] hover:brightness-105 active:scale-[0.99] transition-all shadow-md disabled:opacity-70"
            >
              <span>{unlocking ? "Opening sanctuary…" : "Enter the Library"}</span>
              <CornerDownLeft className="w-4 h-4" />
            </button>

            <div className="text-center text-[11.5px] text-faint">
              Press <span className="text-muted font-medium">Enter</span> to unlock
            </div>
          </form>
        </motion.div>
      </main>

      {/* Bottom Trust Strip */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 py-5 text-[12px] text-muted">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-ink" />
            Encrypted on this device
          </span>
          <span className="text-line">·</span>
          <span>No account needed</span>
        </div>
        <div className="font-serif italic text-[14px] text-gold-ink">
          {studyTheme === "night-sea" ? "The Aegean gate" : "The Marble gate"}
        </div>
      </footer>
    </div>
  );
};
