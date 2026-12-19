import React from "react";
import {
  BookOpen,
  Compass,
  Home,
  Library,
  BarChart3,
  ScanLine,
  Settings,
  Bookmark,
  Search,
  ShieldCheck,
  Sun,
  Moon,
  Plus,
  Users,
} from "lucide-react";
import { ASSETS } from "../../data/studyData";
import { ScreenId, useStudyStore } from "../../store/useStudyStore";

export const StudyRail: React.FC = () => {
  const {
    activeScreen,
    navigate,
    openModal,
    studyTheme,
    setStudyTheme,
  } = useStudyStore();

  const navItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: "home",
      label: "Study home",
      icon: <Home className="w-4 h-4" />,
      active: activeScreen === "home",
      onClick: () => navigate("home"),
    },
    {
      id: "library",
      label: "My library",
      icon: <Library className="w-4 h-4" />,
      active: activeScreen === "library" || activeScreen === "detail",
      onClick: () => navigate("library"),
    },
    {
      id: "collections",
      label: "Collections",
      icon: <Compass className="w-4 h-4" />,
      active: false,
      onClick: () => openModal("realms"),
    },
    {
      id: "scanner",
      label: "Scan a book",
      icon: <ScanLine className="w-4 h-4" />,
      active: activeScreen === "scanner",
      onClick: () => navigate("scanner"),
    },
    {
      id: "notes",
      label: "Notes & highlights",
      icon: <Bookmark className="w-4 h-4" />,
      active: activeScreen === "notes",
      onClick: () => navigate("notes"),
    },
    {
      id: "stats",
      label: "Stats",
      icon: <BarChart3 className="w-4 h-4" />,
      active: false,
      onClick: () => openModal("reading-log"),
    },
    {
      id: "members",
      label: "Members",
      icon: <Users className="w-4 h-4" />,
      active: activeScreen === "members",
      onClick: () => navigate("members"),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="w-4 h-4" />,
      active: activeScreen === "settings",
      onClick: () => navigate("settings"),
    },
  ];

  return (
    <aside className="w-[220px] shrink-0 h-full bg-rail border-r border-line flex flex-col justify-between select-none z-20">
      <div className="p-4 flex flex-col gap-5">
        {/* Brand mark */}
        <button
          onClick={() => navigate("home")}
          className="flex items-center gap-3 px-1.5 pt-1 text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-panel border border-line flex items-center justify-center shadow-sm group-hover:border-gold/60 transition-colors">
            <BookOpen className="w-5 h-5 text-gold-ink" />
          </div>
          <div className="leading-none">
            <div className="font-serif font-semibold text-[26px] tracking-tight text-ink leading-[0.95]">
              Odyssey
            </div>
            <div className="text-[9.5px] font-medium tracking-[0.28em] text-gold-ink mt-1 uppercase">
              R E A D E R
            </div>
          </div>
        </button>

        {/* Command Palette Trigger */}
        <button
          onClick={() => openModal("command-palette")}
          className="w-full flex items-center justify-between px-3 py-2 rounded-[10px] bg-panel border border-line text-[12.5px] text-muted hover:text-ink hover:border-gold/50 transition-all"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-faint" />
            <span>Quick search…</span>
          </span>
          <kbd className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-canvas border border-line text-faint">
            ⌘ K
          </kbd>
        </button>

        {/* Primary Navigation */}
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-medium transition-all ${
                item.active
                  ? "bg-active-tab text-ink border border-line/70 shadow-sm"
                  : "text-muted hover:text-ink hover:bg-panel/60 border border-transparent"
              }`}
            >
              <span className={item.active ? "text-gold-ink" : "text-faint"}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Add a book CTA */}
        <button
          onClick={() => openModal("add-book")}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[10px] bg-gold text-on-gold text-[12.5px] font-semibold hover:brightness-105 active:scale-[0.99] transition-all shadow-sm"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Add a book</span>
        </button>
      </div>

      {/* Bottom Profile + Theme Switcher + Sanctuary Badge */}
      <div className="p-4 border-t border-line/70 flex flex-col gap-3">
        {/* Quick Theme Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-[10px] bg-canvas border border-line/80">
          <button
            onClick={() => setStudyTheme("night-sea")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[7px] text-[11px] font-medium transition-all ${
              studyTheme === "night-sea"
                ? "bg-active-tab text-ink shadow-sm"
                : "text-faint hover:text-ink"
            }`}
          >
            <Moon className="w-3 h-3" />
            Night Sea
          </button>
          <button
            onClick={() => setStudyTheme("parchment")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[7px] text-[11px] font-medium transition-all ${
              studyTheme === "parchment"
                ? "bg-active-tab text-ink shadow-sm"
                : "text-faint hover:text-ink"
            }`}
          >
            <Sun className="w-3 h-3" />
            Parchment
          </button>
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-3 px-1">
          <img
            src={ASSETS.laurelPortrait}
            alt="Lyra Voss"
            className="w-10 h-10 rounded-full object-cover border border-gold/40 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-ink truncate">
              Lyra Voss
            </div>
            <div className="text-[11px] text-gold-ink font-medium">
              Wayfarer
            </div>
          </div>
        </div>

        {/* Local Sanctuary Card */}
        <button
          onClick={() => navigate("settings")}
          className="text-left p-2.5 rounded-[12px] bg-panel border border-line/80 hover:border-teal-ink/50 transition-colors"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-teal-ink uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>SANCTUARY</span>
          </div>
          <div className="text-[12px] font-medium text-ink mt-1">
            Private sanctuary
          </div>
          <div className="text-[10.5px] text-faint mt-0.5">
            On this device only · Local vault
          </div>
        </button>
      </div>
    </aside>
  );
};
