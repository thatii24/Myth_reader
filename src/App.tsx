import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStudyStore } from "./store/useStudyStore";
import { StudyRail } from "./components/ui/StudyRail";
import { UnlockScreen } from "./features/unlock/UnlockScreen";
import { HomeScreen } from "./features/home/HomeScreen";
import { LibraryScreen } from "./features/library/LibraryScreen";
import { BookDetailScreen } from "./features/detail/BookDetailScreen";
import { OpeningAtlasScreen } from "./features/reader/OpeningAtlasScreen";
import { ReaderScreen } from "./features/reader/ReaderScreen";
import { EditionExcerptScreen } from "./features/reader/EditionExcerptScreen";
import { ScannerScreen } from "./features/scanner/ScannerScreen";
import { NotesScreen } from "./features/annotations/NotesScreen";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { MembersScreen } from "./features/members/MembersScreen";
import { StudyModals } from "./features/search/StudyModals";

export default function App() {
  const {
    unlocked,
    studyTheme,
    activeScreen,
    activeModal,
    openModal,
    closeModal,
    toastMessage,
  } = useStudyStore();

  // Sync global theme attribute
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", studyTheme);
  }, [studyTheme]);

  // Global Cmd/Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!unlocked) return;
        if (activeModal === "command-palette") closeModal();
        else openModal("command-palette");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [unlocked, activeModal, openModal, closeModal]);

  const isFullBleedRoom =
    activeScreen === "opening" ||
    activeScreen === "reader" ||
    activeScreen === "excerpt";

  return (
    <div
      data-theme={studyTheme}
      className="w-screen h-screen overflow-hidden bg-canvas text-ink flex relative"
    >
      {!unlocked ? (
        <UnlockScreen />
      ) : isFullBleedRoom ? (
        <div className="w-full h-full">
          {activeScreen === "opening" && <OpeningAtlasScreen />}
          {activeScreen === "reader" && <ReaderScreen />}
          {activeScreen === "excerpt" && <EditionExcerptScreen />}
        </div>
      ) : (
        <>
          <StudyRail />
          <main className="flex-1 h-full min-w-0 overflow-hidden bg-canvas">
            {activeScreen === "home" && <HomeScreen />}
            {activeScreen === "library" && <LibraryScreen />}
            {activeScreen === "detail" && <BookDetailScreen />}
            {activeScreen === "scanner" && <ScannerScreen />}
            {activeScreen === "notes" && <NotesScreen />}
            {activeScreen === "members" && <MembersScreen />}
            {activeScreen === "settings" && <SettingsScreen />}
          </main>
        </>
      )}

      {/* All 11 Modals & Popovers */}
      <StudyModals />

      {/* Subtle Toast Notifications */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-[60] px-4 py-2.5 rounded-[12px] bg-panel border border-gold/50 text-[13px] font-medium text-ink shadow-xl"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
