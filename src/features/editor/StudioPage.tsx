import { useEffect, useRef, type ChangeEvent, type CSSProperties } from "react";
import { MeyuMascot, preloadMeyuPoses } from "@/components/common/MeyuMascot";
import { PortfolioCanvas } from "@/engines/canvas/PortfolioCanvas";
import { downloadStandaloneHtml } from "@/engines/export/standaloneExporter";
import { SelectionFloatBar } from "@/features/editor/SelectionFloatBar";
import { StudioInspector } from "@/features/editor/StudioInspector";
import { StudioLauncher } from "@/features/editor/StudioLauncher";
import { StudioLeftDrawer } from "@/features/editor/StudioLeftDrawer";
import { StudioTopbar } from "@/features/editor/StudioTopbar";
import { useStudioCloud } from "@/features/editor/useStudioCloud";
import { slugifyHandle } from "@/services/supabase/auth";
import { useEditorStore } from "@/stores/editorStore";
import "@/styles/studio.css";

export function StudioPage() {
  const { saveToCloud } = useStudioCloud();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadCbRef = useRef<((dataUrl: string) => void) | null>(null);

  const title = useEditorStore((s) => s.title);
  const handle = useEditorStore((s) => s.handle);
  const setHandle = useEditorStore((s) => s.setHandle);
  const theme = useEditorStore((s) => s.theme);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const device = useEditorStore((s) => s.device);
  const setDevice = useEditorStore((s) => s.setDevice);
  const editMode = useEditorStore((s) => s.editMode);
  const isEmbed = useEditorStore((s) => s.isEmbed);
  const publishModalOpen = useEditorStore((s) => s.publishModalOpen);
  const setPublishModalOpen = useEditorStore((s) => s.setPublishModalOpen);
  const shortcutsModalOpen = useEditorStore((s) => s.shortcutsModalOpen);
  const setShortcutsModalOpen = useEditorStore((s) => s.setShortcutsModalOpen);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const toast = useEditorStore((s) => s.toast);
  const showToast = useEditorStore((s) => s.showToast);
  const dismissToast = useEditorStore((s) => s.dismissToast);

  useEffect(() => {
    document.title = title ? `${title} — PortForYow Studio` : "PortForYow Web Studio";
  }, [title]);

  useEffect(() => {
    preloadMeyuPoses([
      "welcome",
      "presenting",
      "working",
      "encouraging",
      "celebrating",
      "thinking",
      "confused",
      "sleeping",
    ]);
  }, []);

  // Listen for iframe device sync when embedded in Marketing InspectModal
  useEffect(() => {
    if (!isEmbed) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "pf-embed-device") {
        setDevice(event.data.device === "mobile" ? "mobile" : "desktop");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isEmbed, setDevice]);

  // Global Undo/Redo keyboard shortcuts (ignoring active text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismissToast, toast.duration ?? 3400);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  const requestImageUpload = (cb: (dataUrl: string) => void) => {
    pendingUploadCbRef.current = cb;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const cb = pendingUploadCbRef.current;
    pendingUploadCbRef.current = null;
    if (!file || !cb) return;

    if (!file.type.startsWith("image/")) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "That doesn't look like an image",
        message: "Meyu can place PNG, JPG, WebP, GIF, or SVG images in your portfolio.",
      });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Image file is a bit too large",
        message: "Please choose an image under 10 MB so your portfolio stays fast.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") cb(reader.result);
    };
    reader.onerror = () => {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Couldn't read that file",
        message: "Meyu ran into an issue loading that image. Please try another file.",
      });
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = () => {
    if (sections.length === 0 && freeElements.length === 0) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Nothing to publish yet",
        message:
          "Add at least one section or choose a starter template so visitors have something to see.",
      });
      return;
    }
    const clean = slugifyHandle(handle, "your-name");
    setHandle(clean);
    setPublishModalOpen(true);
    void saveToCloud({ statusOverride: "published", silent: true });
  };

  const handleExportHtml = () => {
    if (sections.length === 0 && freeElements.length === 0) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Your canvas is empty",
        message: "Add a section, load a starter template, or ask Meyu to build a layout before exporting.",
      });
      return;
    }
    const snap = useEditorStore.getState().serializeSnapshot();
    const filename = downloadStandaloneHtml(snap);
    showToast({
      pose: "celebrating",
      tone: "success",
      title: "Portfolio exported!",
      message: `Saved ${filename} — standalone HTML/CSS/JS ready to host anywhere.`,
      duration: 3600,
    });
  };

  const publishedUrl = `https://portforyow.com/${slugifyHandle(handle, "your-name")}`;

  return (
    <div
      className="studio-app"
      id="studioApp"
      data-device={device}
      data-mode={editMode}
      data-viewport={editMode === "preview" ? device : "edit"}
      data-embed={isEmbed ? "true" : undefined}
      style={{ "--pf-outer-bg": theme.bg } as CSSProperties}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleImageFileChange}
      />

      {!isEmbed && (
        <StudioTopbar
          onSave={() => void saveToCloud()}
          onPublish={handlePublish}
          onExport={handleExportHtml}
        />
      )}

      <div className="workspace" id="workspace">
        {!isEmbed && editMode === "edit" && <StudioLeftDrawer />}

        <main className="canvas-viewport" id="canvasViewport" aria-label="Portfolio Canvas">
          {!isEmbed && <SelectionFloatBar />}
          <div className="site-shell" id="siteShell">
            <PortfolioCanvas
              canvasRef={canvasRef}
              onRequestImageUpload={requestImageUpload}
            />
          </div>
        </main>

        {!isEmbed && editMode === "edit" && <StudioInspector />}
      </div>

      <StudioLauncher />

      {publishModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Publish portfolio"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPublishModalOpen(false);
          }}
        >
          <div className="publish-dialog">
            <button
              type="button"
              className="modal-close"
              aria-label="Close publish dialog"
              onClick={() => setPublishModalOpen(false)}
            >
              ✕
            </button>
            <MeyuMascot pose="celebrating" width={104} animation="celebrate" shadow="soft" />
            <h2 style={{ margin: "12px 0 6px" }}>Your PortForYow is marked Published!</h2>
            <p style={{ opacity: 0.75, margin: "0 0 16px" }}>
              Synced to your account with handle:
            </p>
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(0,0,0,0.06)",
                fontFamily: "monospace",
                marginBottom: 16,
                wordBreak: "break-all",
              }}
            >
              {publishedUrl}
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => {
                  void navigator.clipboard?.writeText(publishedUrl);
                  showToast({
                    pose: "celebrating",
                    tone: "success",
                    title: "Copied link",
                    message: publishedUrl,
                  });
                }}
              >
                Copy Link
              </button>
              <button type="button" className="btn-topbar" onClick={handleExportHtml}>
                Download HTML
              </button>
              <button
                type="button"
                className="btn-deploy"
                onClick={() => setPublishModalOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {shortcutsModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShortcutsModalOpen(false);
          }}
        >
          <div className="publish-dialog" style={{ textAlign: "left", maxWidth: 520 }}>
            <button
              type="button"
              className="modal-close"
              aria-label="Close shortcuts"
              onClick={() => setShortcutsModalOpen(false)}
            >
              ✕
            </button>
            <span className="eyebrow-pill">Studio Controls</span>
            <h2 style={{ marginBottom: 14 }}>Desktop &amp; Mobile Controls</h2>
            <div className="shortcuts-grid">
              <div>
                <strong>Drag Element</strong>
                <span>Move any text, card, button, or photo</span>
              </div>
              <div>
                <strong>Double-Click</strong>
                <span>Edit text inline</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + Click</strong>
                <span>Toggle multi-select elements</span>
              </div>
              <div>
                <strong>Drag Empty Canvas</strong>
                <span>Marquee box multi-select</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + S</strong>
                <span>Save portfolio to cloud</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + Z / Y</strong>
                <span>Undo &amp; Redo history</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`meyu-toast is-${toast.tone}`} role="status" aria-live="polite">
          <MeyuMascot pose={toast.pose} width={44} height={44} decorative />
          <div>
            <strong>{toast.title}</strong>
            <p style={{ margin: "2px 0 0", fontSize: 13 }}>{toast.message}</p>
          </div>
          <button
            type="button"
            className="btn-topbar"
            aria-label="Dismiss"
            onClick={dismissToast}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
