import React, { useRef, useState } from "react";
import {
  Sparkles,
  Wand2,
  Image as ImageIcon,
  FileCheck2,
  Upload,
  ExternalLink,
  Server,
} from "lucide-react";
import {
  api,
  BackendBookRecord,
  BackendScanSession,
  getAuthToken,
  resolveMediaUrl,
} from "../../lib/api";
import { useStudyStore } from "../../store/useStudyStore";

export const AiScannerPanel: React.FC = () => {
  const { liftShadows, sharpenPrint, outputDpi, showToast, navigate } = useStudyStore();

  const [title, setTitle] = useState("Field Notes of Taprobane");
  const [author, setAuthor] = useState("Personal Archive");
  const [coverStyle, setCoverStyle] = useState("classic clothbound literary edition with gold foil");
  const [provider, setProvider] = useState<"" | "openai" | "gemini" | "replicate" | "local">("");
  const [session, setSession] = useState<BackendScanSession | null>(null);
  const [forgedBook, setForgedBook] = useState<BackendBookRecord | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const multiFileRef = useRef<HTMLInputElement>(null);
  const signedIn = Boolean(getAuthToken());

  const ensureSession = async (): Promise<BackendScanSession> => {
    if (session) return session;
    const created = await api.scanner.createSession({
      title: title.trim() || "Untitled Scanned Book",
      author: author.trim() || "Unknown Author",
      description: "Digitized via ReadingLife Physical Book Scanner",
    });
    setSession(created);
    return created;
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy("Uploading scanned pages…");
    try {
      const active = await ensureSession();
      const updated = await api.scanner.uploadPages(active.id, Array.from(files));
      setSession(updated);
      showToast(`Uploaded ${files.length} physical page image(s) to backend`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed (check backend connection)");
    } finally {
      setBusy(null);
    }
  };

  const handleEnhance = async () => {
    if (!session || session.pages.length === 0) {
      showToast("Upload physical page photos first");
      return;
    }
    setBusy("Enhancing pages with AI…");
    try {
      const updated = await api.scanner.enhance(session.id, {
        lift_shadows: liftShadows,
        sharpen_print: sharpenPrint,
        provider: provider || undefined,
      });
      setSession(updated);
      showToast(`Enhanced ${updated.pages.length} page(s)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "AI enhancement failed");
    } finally {
      setBusy(null);
    }
  };

  const handleGenerateCover = async () => {
    setBusy("Generating AI book cover…");
    try {
      const active = await ensureSession();
      const updated = await api.scanner.generateCover(active.id, {
        style: coverStyle,
        provider: provider || undefined,
      });
      setSession(updated);
      showToast(`Generated book cover (${updated.cover_provider || "studio"})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cover generation failed");
    } finally {
      setBusy(null);
    }
  };

  const handleForgeRealPdf = async () => {
    if (!session || session.pages.length === 0) {
      showToast("Upload at least one page before forging PDF");
      return;
    }
    setBusy("Forging real PDF into library…");
    try {
      const book = await api.scanner.forgePdf(session.id, {
        title,
        author,
        use_enhanced: true,
        dpi: outputDpi,
      });
      setForgedBook(book);
      showToast(`Forged "${book.title}" (${book.total_pages} pages) into PostgreSQL library!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "PDF forging failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-[18px] bg-panel border border-gold/35 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
            CLOUD AI SCANNER PIPELINE · OPENAI / GEMINI / REPLICATE
          </div>
          <h2 className="font-serif font-semibold text-[22px] text-ink mt-0.5">
            Physical Book Digitizer &amp; AI Cover Studio
          </h2>
        </div>

        {!signedIn ? (
          <button
            onClick={() => navigate("members")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-canvas border border-gold/50 text-[12px] font-medium text-gold-ink hover:bg-active-tab transition-colors"
          >
            <Server className="w-3.5 h-3.5" />
            Sign in to Backend API
          </button>
        ) : (
          <span className="text-[12px] px-3 py-1 rounded-full bg-active-tab text-teal-ink font-medium">
            {busy || (session ? `Session: ${session.pages.length} pages (${session.status})` : "Ready to scan")}
          </span>
        )}
      </div>

      {/* Metadata + Provider Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Physical book title"
          className="px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
        />
        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Author"
          className="px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
        />
        <input
          value={coverStyle}
          onChange={(e) => setCoverStyle(e.target.value)}
          placeholder="AI cover style prompt"
          className="px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
        />
        <select
          value={provider}
          onChange={(e) =>
            setProvider(e.target.value as "" | "openai" | "gemini" | "replicate" | "local")
          }
          className="px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink"
        >
          <option value="">AI Provider: App Default</option>
          <option value="openai">OpenAI (GPT-Image / DALL-E)</option>
          <option value="gemini">Google Gemini / Imagen</option>
          <option value="replicate">Replicate</option>
          <option value="local">Local Pillow Studio (Offline)</option>
        </select>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={!signedIn || Boolean(busy)}
          onClick={() => multiFileRef.current?.click()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-canvas border border-line text-[12.5px] font-medium text-ink hover:border-gold/60 disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5 text-teal-ink" />
          Upload Physical Pages
        </button>
        <input
          ref={multiFileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleUploadFiles(e.target.files)}
        />

        <button
          type="button"
          disabled={!signedIn || Boolean(busy) || !session?.pages.length}
          onClick={handleEnhance}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-canvas border border-line text-[12.5px] font-medium text-ink hover:border-gold/60 disabled:opacity-50"
        >
          <Wand2 className="w-3.5 h-3.5 text-gold-ink" />
          AI Enhance Pages
        </button>

        <button
          type="button"
          disabled={!signedIn || Boolean(busy)}
          onClick={handleGenerateCover}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-canvas border border-line text-[12.5px] font-medium text-ink hover:border-gold/60 disabled:opacity-50"
        >
          <ImageIcon className="w-3.5 h-3.5 text-gold-ink" />
          Generate AI Cover
        </button>

        <button
          type="button"
          disabled={!signedIn || Boolean(busy) || !session?.pages.length}
          onClick={handleForgeRealPdf}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-gold text-[#14202b] text-[12.5px] font-semibold hover:brightness-105 disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Forge Real PDF &amp; Save to Library
        </button>
      </div>

      {/* Live Preview of Generated Cover & Enhanced Pages */}
      {(session?.cover_url || (session?.pages.length ?? 0) > 0 || forgedBook) && (
        <div className="pt-3 border-t border-line/60 flex flex-wrap items-start gap-5">
          {session?.cover_url && (
            <div className="space-y-1.5">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted">
                AI Generated Cover ({session.cover_provider})
              </div>
              <img
                src={resolveMediaUrl(session.cover_url) || ""}
                alt="Generated cover"
                className="w-28 h-40 object-cover rounded-[8px] border border-gold/50 shadow-md"
              />
            </div>
          )}

          {session && session.pages.length > 0 && (
            <div className="flex-1 min-w-[220px] space-y-1.5">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted">
                Uploaded &amp; Enhanced Pages ({session.pages.length})
              </div>
              <div className="flex flex-wrap gap-2.5">
                {session.pages.map((p) => (
                  <div
                    key={p.id}
                    className="w-20 rounded-[8px] bg-canvas border border-line p-1 text-center"
                  >
                    <img
                      src={resolveMediaUrl(p.enhanced_url || p.original_url) || ""}
                      alt={`Page ${p.page_order}`}
                      className="w-full h-24 object-cover rounded-[5px]"
                    />
                    <div className="text-[10px] text-muted mt-1 truncate">
                      P{p.page_order} · {p.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {forgedBook && (
            <div className="p-3.5 rounded-[12px] bg-active-tab border border-teal-ink/40 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-teal-ink">
                <FileCheck2 className="w-4 h-4" />
                Forged PDF Added to Library
              </div>
              <div className="text-[12px] text-ink">
                {forgedBook.title} · {forgedBook.total_pages} pages
              </div>
              {forgedBook.file_url && (
                <a
                  href={resolveMediaUrl(forgedBook.file_url) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-gold-ink underline"
                >
                  Open Forged PDF <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
