import React, { useRef, useState } from "react";
import { Upload, Sparkles, Sliders, CheckCircle2, GripVertical, Plus, ScanLine } from "lucide-react";
import { useStudyStore } from "../../store/useStudyStore";
import { vaultIpc } from "../../lib/ipc";
import { AiScannerPanel } from "./AiScannerPanel";

/**
 * Implements Figma nodes 2:86 (Scanner studio · Night Sea)
 * and 2:90 (Scanner studio · Parchment).
 */
export const ScannerScreen: React.FC = () => {
  const {
    scanPages,
    selectedScanPageId,
    selectScanPage,
    liftShadows,
    toggleLiftShadows,
    sharpenPrint,
    toggleSharpenPrint,
    outputDpi,
    setOutputDpi,
    splitPercent,
    setSplitPercent,
    openModal,
    addScanPage,
    showToast,
  } = useStudyStore();

  const [forging, setForging] = useState(false);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePage = scanPages.find((p) => p.id === selectedScanPageId) ?? scanPages[0];
  const activeIdx = scanPages.findIndex((p) => p.id === activePage.id) + 1;

  const updateSplitFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(pct);
  };

  const handleForge = async () => {
    setForging(true);
    await vaultIpc.forgePdf("The Sounding Sea · field plates", scanPages.length, outputDpi);
    setForging(false);
    openModal("forged-pdf");
  };

  const cleanedFilter = `${liftShadows ? "brightness(1.06) contrast(1.08)" : "brightness(0.95)"} ${
    sharpenPrint ? "saturate(0.92)" : ""
  }`;

  return (
    <div className="flex-1 h-full overflow-y-auto px-9 py-8">
      <div className="max-w-[1180px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              PHYSICAL BOOK SCANNER
            </div>
            <h1 className="font-serif font-semibold text-[40px] leading-[1.08] text-ink mt-1">
              Scanner Studio
            </h1>
            <p className="text-[14px] text-muted mt-1">
              Turn photographed pages into a volume of your own.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => openModal("import-capture")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-panel border border-line text-[13px] font-medium text-ink hover:border-gold/60 transition-colors"
            >
              <Upload className="w-4 h-4 text-teal-ink" />
              <span>Import photos</span>
            </button>

            <button
              onClick={handleForge}
              disabled={forging}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[11px] bg-gold text-on-gold text-[13px] font-semibold hover:brightness-105 active:scale-[0.99] transition-all shadow-md disabled:opacity-70"
            >
              <Sparkles className="w-4 h-4" />
              <span>{forging ? "Forging PDF…" : "Forge PDF"}</span>
            </button>
          </div>
        </header>

        {/* Cloud AI & Physical Book Backend Pipeline */}
        <AiScannerPanel />

        {/* Main Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
          {/* Capture Preview Stage with Interactive Before/After Slider */}
          <div className="rounded-[18px] bg-panel border border-line p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between text-[12px]">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-ink">Capture preview</span>
                <span className="px-2.5 py-0.5 rounded-full bg-canvas border border-line text-[11px] font-medium text-gold-ink">
                  PAGE {String(activeIdx).padStart(2, "0")} / {String(scanPages.length).padStart(2, "0")}
                </span>
              </div>
              <div className="flex items-center gap-3 text-faint">
                <span>Split view</span>
                <span className="px-2 py-0.5 rounded bg-canvas border border-line text-[11px] text-teal-ink font-semibold">
                  {outputDpi} DPI
                </span>
              </div>
            </div>

            {/* Interactive Split Stage */}
            <div
              ref={stageRef}
              onPointerMove={(e) => {
                if (draggingSplit) updateSplitFromClientX(e.clientX);
              }}
              onPointerUp={() => setDraggingSplit(false)}
              onPointerLeave={() => setDraggingSplit(false)}
              className="relative w-full h-[430px] rounded-[12px] overflow-hidden bg-canvas border border-line select-none"
            >
              {/* Cleaned Layer (Right / Full background) */}
              <img
                src={activePage.cleanedImage}
                alt="Cleaned folio"
                style={{ filter: cleanedFilter }}
                className="absolute inset-0 w-full h-full object-contain bg-[#111d29] p-4 transition-all"
              />

              {/* Original Layer (Left clipped) */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <img
                  src={activePage.originalImage}
                  alt="Original capture"
                  className="w-full h-full object-contain bg-[#0c1622] p-4"
                />
              </div>

              {/* 4 Teal Corner Detection Handles */}
              {[
                "top-5 left-10",
                "top-5 right-10",
                "bottom-5 left-10",
                "bottom-5 right-10",
              ].map((pos, i) => (
                <div
                  key={i}
                  className={`absolute ${pos} w-4 h-4 rounded-full border-2 border-[#86d9d7] bg-[#0b1f3a]/80 shadow-md pointer-events-none`}
                />
              ))}

              {/* Labels */}
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/65 text-[#f4efe6] text-[10.5px] font-semibold tracking-[0.16em] uppercase backdrop-blur-sm">
                ORIGINAL
              </span>
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#193b48]/90 text-[#86d9d7] text-[10.5px] font-semibold tracking-[0.16em] uppercase backdrop-blur-sm">
                CLEANED
              </span>

              {/* Draggable Vertical Divider */}
              <div
                onPointerDown={(e) => {
                  setDraggingSplit(true);
                  updateSplitFromClientX(e.clientX);
                }}
                style={{ left: `${splitPercent}%` }}
                className="absolute inset-y-0 -translate-x-1/2 w-8 cursor-ew-resize flex items-center justify-center group z-20"
              >
                <div className="w-[2px] h-full bg-[#e8b84a] shadow-[0_0_12px_rgba(232,184,74,0.8)]" />
                <div className="absolute w-8 h-8 rounded-full bg-[#e8b84a] text-[#112438] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <GripVertical className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Page Treatment Controls */}
          <div className="rounded-[18px] bg-panel border border-line p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-serif font-semibold text-[22px] text-ink">
                <Sliders className="w-4 h-4 text-gold-ink" />
                <span>Page treatment</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-ink">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {activePage.edgesDetected} edges detected
              </span>
            </div>

            {/* Toggle: Lift shadows */}
            <div className="flex items-start justify-between gap-3 p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div>
                <div className="text-[13.5px] font-medium text-ink">Lift shadows</div>
                <div className="text-[11.5px] text-muted mt-0.5">
                  Even out the light on the page.
                </div>
              </div>
              <button
                onClick={toggleLiftShadows}
                role="switch"
                aria-checked={liftShadows}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  liftShadows ? "bg-gold" : "bg-line"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    liftShadows ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Toggle: Sharpen print */}
            <div className="flex items-start justify-between gap-3 p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div>
                <div className="text-[13.5px] font-medium text-ink">Sharpen print</div>
                <div className="text-[11.5px] text-muted mt-0.5">
                  Keep fine lines and lettering crisp.
                </div>
              </div>
              <button
                onClick={toggleSharpenPrint}
                role="switch"
                aria-checked={sharpenPrint}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  sharpenPrint ? "bg-gold" : "bg-line"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    sharpenPrint ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Output resolution */}
            <div className="p-3.5 rounded-[12px] bg-canvas border border-line/80">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-medium text-ink">Output resolution</span>
                <span className="text-[12px] font-semibold text-gold-ink">{outputDpi} dpi</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {([300, 600] as const).map((dpi) => (
                  <button
                    key={dpi}
                    onClick={() => setOutputDpi(dpi)}
                    className={`py-1.5 rounded-[8px] text-[12px] font-medium border transition-colors ${
                      outputDpi === dpi
                        ? "bg-active-tab border-gold/60 text-ink"
                        : "bg-panel border-line text-muted hover:text-ink"
                    }`}
                  >
                    {dpi} dpi
                  </button>
                ))}
              </div>
            </div>

            {/* How to compare tip */}
            <div className="p-3.5 rounded-[12px] bg-active-tab/40 border border-line/70">
              <div className="text-[10px] font-semibold tracking-[0.18em] text-teal-ink uppercase">
                HOW TO COMPARE
              </div>
              <p className="text-[12px] leading-relaxed text-muted mt-1">
                Drag the divider to compare treatments, or a teal corner to refine the page boundary.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Page Batch Strip */}
        <section className="rounded-[18px] bg-panel border border-line p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif font-semibold text-[22px] text-ink">Page batch</h2>
              <span className="text-[12.5px] text-muted">
                {scanPages.length} pages in reading order
              </span>
            </div>
            <span className="text-[11.5px] text-faint inline-flex items-center gap-1.5">
              <ScanLine className="w-3.5 h-3.5 text-teal-ink" />
              Processed offline · Original photos untouched
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
            {scanPages.map((pg) => {
              const selected = pg.id === activePage.id;
              return (
                <button
                  key={pg.id}
                  onClick={() => selectScanPage(pg.id)}
                  className={`text-left p-2.5 rounded-[12px] border transition-all ${
                    selected
                      ? "bg-active-tab border-gold shadow-sm"
                      : "bg-canvas border-line/80 hover:border-gold/50"
                  }`}
                >
                  <div className="relative h-[108px] rounded-[8px] overflow-hidden bg-panel border border-line/60 mb-2">
                    <img
                      src={pg.previewImage}
                      alt={pg.label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[#fff5d9] text-[10px] font-semibold">
                      {pg.index}
                    </span>
                  </div>
                  <div className="text-[12.5px] font-medium text-ink truncate">{pg.label}</div>
                  <div className="text-[10.5px] text-faint truncate">
                    {pg.sectionTitle ?? "Field plate"}
                  </div>
                </button>
              );
            })}

            {/* Drop / Browse Zone */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-[12px] border border-dashed border-line hover:border-gold/70 bg-canvas/50 text-muted hover:text-ink transition-colors min-h-[158px]"
            >
              <Plus className="w-5 h-5 text-gold-ink" />
              <div className="text-[12px] font-medium text-center">Drop page photos here</div>
              <span className="text-[11px] text-gold-ink underline">Browse</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    addScanPage(f.name.replace(/.[^.]+$/, ""));
                    showToast(`Added "${f.name}" to Scanner Studio batch`);
                  }
                }}
              />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
