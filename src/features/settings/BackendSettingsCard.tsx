import React, { useEffect, useState } from "react";
import { Server, Sparkles, Save, CheckCircle2, AlertCircle } from "lucide-react";
import {
  api,
  BackendAppSettings,
  getAuthToken,
  getBackendUrl,
  setBackendUrl,
} from "../../lib/api";
import { useStudyStore } from "../../store/useStudyStore";

export const BackendSettingsCard: React.FC = () => {
  const { showToast, navigate } = useStudyStore();

  const [urlInput, setUrlInput] = useState(getBackendUrl());
  const [status, setStatus] = useState<"idle" | "online" | "offline">("idle");
  const [cfg, setCfg] = useState<BackendAppSettings | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable key inputs (blank = keep existing saved key)
  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [replicateKey, setReplicateKey] = useState("");

  const loadSettings = async () => {
    try {
      await api.health();
      setStatus("online");
      if (getAuthToken()) {
        const data = await api.settings.get();
        setCfg(data);
      }
    } catch {
      setStatus("offline");
      setCfg(null);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveUrl = async () => {
    setBackendUrl(urlInput);
    await loadSettings();
    showToast(`Backend URL set to ${getBackendUrl()}`);
  };

  const handleSaveAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg) return;
    setSaving(true);
    try {
      const payload: Parameters<typeof api.settings.update>[0] = {
        library_name: cfg.library_name,
        default_membership_plan: cfg.default_membership_plan,
        auto_expire_memberships: cfg.auto_expire_memberships,
        progress_calculation_mode: cfg.progress_calculation_mode,
        scanner_default_dpi: cfg.scanner_default_dpi,
        scanner_auto_enhance: cfg.scanner_auto_enhance,
        scanner_output_format: cfg.scanner_output_format,
        ai_provider: cfg.ai_provider,
        ai_enhance_model: cfg.ai_enhance_model,
        ai_cover_model: cfg.ai_cover_model,
        ai_cover_style: cfg.ai_cover_style,
      };
      if (openaiKey.trim()) payload.openai_api_key = openaiKey.trim();
      if (geminiKey.trim()) payload.gemini_api_key = geminiKey.trim();
      if (replicateKey.trim()) payload.replicate_api_key = replicateKey.trim();

      const updated = await api.settings.update(payload);
      setCfg(updated);
      setOpenaiKey("");
      setGeminiKey("");
      setReplicateKey("");
      showToast("Saved ReadingLife backend & AI settings");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save backend settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[18px] bg-panel border border-line p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-[12px] bg-canvas border border-gold/40 flex items-center justify-center shrink-0">
            <Server className="w-5 h-5 text-gold-ink" />
          </div>
          <div>
            <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
              BACKEND, DATABASE &amp; CLOUD AI
            </div>
            <h2 className="font-serif font-semibold text-[25px] leading-tight text-ink">
              FastAPI &amp; AI Scanner Settings
            </h2>
            <p className="text-[13px] text-muted mt-0.5">
              Configure your PostgreSQL backend, accurate progress calculation mode, and Cloud AI API keys.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium ${
            status === "online"
              ? "bg-active-tab text-teal-ink"
              : "bg-canvas border border-line text-muted"
          }`}
        >
          {status === "online" ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" /> API Online
            </>
          ) : (
            <>
              <AlertCircle className="w-3.5 h-3.5" /> API Offline
            </>
          )}
        </span>
      </div>

      {/* Backend URL */}
      <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-line/60">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-[12px] text-muted mb-1">FastAPI Backend URL</label>
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://127.0.0.1:8000"
            className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
          />
        </div>
        <button
          type="button"
          onClick={handleSaveUrl}
          className="px-4 py-2 rounded-[10px] bg-canvas border border-line text-[13px] font-medium text-ink hover:border-gold/60"
        >
          Test &amp; Save URL
        </button>
        {!getAuthToken() && status === "online" && (
          <button
            type="button"
            onClick={() => navigate("members")}
            className="px-4 py-2 rounded-[10px] bg-gold text-[#14202b] text-[13px] font-semibold"
          >
            Sign in to Edit App Settings
          </button>
        )}
      </div>

      {/* Full App Settings Form when connected & signed in */}
      {cfg && (
        <form onSubmit={handleSaveAppSettings} className="space-y-4 pt-3 border-t border-line/60">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] text-muted mb-1">Library Name</label>
              <input
                value={cfg.library_name}
                onChange={(e) => setCfg({ ...cfg, library_name: e.target.value })}
                className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
              />
            </div>

            <div>
              <label className="block text-[12px] text-muted mb-1">Default Membership Plan</label>
              <select
                value={cfg.default_membership_plan}
                onChange={(e) => setCfg({ ...cfg, default_membership_plan: e.target.value })}
                className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
              >
                <option value="free">Free Reader</option>
                <option value="standard">Standard Member</option>
                <option value="scholar">Scholar Study</option>
                <option value="premium">Archivist Premium</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-muted mb-1">
                Accurate Reading Progress Mode
              </label>
              <select
                value={cfg.progress_calculation_mode}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    progress_calculation_mode: e.target.value as "highest_page" | "unique_pages",
                  })
                }
                className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
              >
                <option value="highest_page">Highest Page Reached (highest_page / total_pages)</option>
                <option value="unique_pages">Unique Pages Read (unique_visited / total_pages)</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-muted mb-1">Scanner Default DPI</label>
              <select
                value={cfg.scanner_default_dpi}
                onChange={(e) => setCfg({ ...cfg, scanner_default_dpi: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
              >
                <option value={300}>300 DPI (Standard Archival)</option>
                <option value={600}>600 DPI (High-Resolution Print)</option>
              </select>
            </div>
          </div>

          {/* Cloud AI Provider Settings */}
          <div className="p-4 rounded-[14px] bg-canvas border border-line space-y-3">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-gold-ink">
              <Sparkles className="w-4 h-4" />
              Cloud AI Scanner &amp; Book Cover Provider
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Active Provider</label>
                <select
                  value={cfg.ai_provider}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      ai_provider: e.target.value as "openai" | "gemini" | "replicate",
                    })
                  }
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                >
                  <option value="openai">OpenAI (GPT-Image-1 / DALL-E 3)</option>
                  <option value="gemini">Google Gemini / Imagen</option>
                  <option value="replicate">Replicate</option>
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Scan Enhance Model</label>
                <input
                  value={cfg.ai_enhance_model}
                  onChange={(e) => setCfg({ ...cfg, ai_enhance_model: e.target.value })}
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Book Cover Model</label>
                <input
                  value={cfg.ai_cover_model}
                  onChange={(e) => setCfg({ ...cfg, ai_cover_model: e.target.value })}
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] text-muted mb-1">Default AI Cover Style</label>
              <input
                value={cfg.ai_cover_style}
                onChange={(e) => setCfg({ ...cfg, ai_cover_style: e.target.value })}
                className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">
                  OpenAI Key {cfg.has_openai_key ? `(${cfg.openai_api_key_masked})` : "(not set)"}
                </label>
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="Enter new sk-… key"
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[12.5px] text-ink"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">
                  Gemini Key {cfg.has_gemini_key ? `(${cfg.gemini_api_key_masked})` : "(not set)"}
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Enter new Gemini API key"
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[12.5px] text-ink"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">
                  Replicate Key {cfg.has_replicate_key ? `(${cfg.replicate_api_key_masked})` : "(not set)"}
                </label>
                <input
                  type="password"
                  value={replicateKey}
                  onChange={(e) => setReplicateKey(e.target.value)}
                  placeholder="Enter new r8_… token"
                  className="w-full px-3 py-2 rounded-[9px] bg-panel border border-line text-[12.5px] text-ink"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-5 text-[12.5px] text-ink">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.auto_expire_memberships}
                  onChange={(e) => setCfg({ ...cfg, auto_expire_memberships: e.target.checked })}
                />
                Auto-expire overdue memberships
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.scanner_auto_enhance}
                  onChange={(e) => setCfg({ ...cfg, scanner_auto_enhance: e.target.checked })}
                />
                Auto-enhance physical scans
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-gold text-[#14202b] text-[13px] font-semibold hover:brightness-105 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving…" : "Save Backend Settings"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
