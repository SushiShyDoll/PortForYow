import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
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
  const viewportRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadCbRef = useRef<((dataUrl: string) => void) | null>(null);
  const [vpWidth, setVpWidth] = useState<number>(1080);
  const [winWidth, setWinWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1440
  );
  const [canvasNaturalH, setCanvasNaturalH] = useState<number>(820);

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
  const clipboardIdsRef = useRef<string[]>([]);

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

  // Standard Desktop Editing Keyboard Shortcuts (Figma / Canva / Framer conventions)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const store = useEditorStore.getState();

      // Undo: Ctrl/Cmd + Z
      if (mod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
      if (mod && (key === "y" || (key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
        return;
      }
      // Save: Ctrl/Cmd + S
      if (mod && key === "s") {
        e.preventDefault();
        void saveToCloud();
        return;
      }

      if (store.editMode !== "edit" || store.launcherOpen) return;

      // Delete / Backspace: Delete selected component(s) or section
      if (e.key === "Delete" || e.key === "Backspace") {
        if (store.selectedElementIds.length > 0 || store.selectedSectionId) {
          e.preventDefault();
          store.deleteSelectedElements();
        }
        return;
      }

      // Escape: Clear selection / close modals
      if (e.key === "Escape") {
        if (store.shortcutsModalOpen) {
          store.setShortcutsModalOpen(false);
        } else if (store.publishModalOpen) {
          store.setPublishModalOpen(false);
        } else if (store.selectedElementIds.length > 0 || store.selectedSectionId) {
          store.clearSelection();
        }
        return;
      }

      // Duplicate: Ctrl/Cmd + D
      if (mod && key === "d") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.duplicateSelectedElements();
        }
        return;
      }

      // Copy / Paste freeform components: Ctrl/Cmd + C / V
      if (mod && key === "c") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          clipboardIdsRef.current = [...store.selectedElementIds];
        }
        return;
      }
      if (mod && key === "v") {
        if (clipboardIdsRef.current.length > 0) {
          e.preventDefault();
          store.selectElements(clipboardIdsRef.current);
          store.duplicateSelectedElements();
        }
        return;
      }

      // Group / Ungroup: Ctrl/Cmd + G
      if (mod && key === "g") {
        if (store.selectedElementIds.length >= 2) {
          e.preventDefault();
          store.toggleGroupSelectedElements();
        }
        return;
      }

      // Lock / Unlock: Ctrl/Cmd + L
      if (mod && key === "l") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.toggleLockSelectedElements();
        }
        return;
      }

      // Select All visible components: Ctrl/Cmd + A
      if (mod && key === "a") {
        e.preventDefault();
        const canvasEl = canvasRef.current;
        if (!canvasEl) return;
        const allIds = Array.from(canvasEl.querySelectorAll<HTMLElement>("[data-el-id]"))
          .filter((el) => el.style.display !== "none")
          .map((el) => el.dataset.elId!)
          .filter(Boolean);
        store.selectElements(allIds);
        return;
      }

      // Arrow Nudge (1px, or 10px with Shift)
      if (
        store.selectedElementIds.length > 0 &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowUp") store.nudgeSelectedElements(0, -step);
        if (e.key === "ArrowDown") store.nudgeSelectedElements(0, step);
        if (e.key === "ArrowLeft") store.nudgeSelectedElements(-step, 0);
        if (e.key === "ArrowRight") store.nudgeSelectedElements(step, 0);
        return;
      }

      // Keyboard shortcuts cheat sheet: ?
      if (e.key === "?" && !mod) {
        e.preventDefault();
        store.setShortcutsModalOpen(!store.shortcutsModalOpen);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, saveToCloud]);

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

  useEffect(() => {
    const onResize = () => setWinWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setVpWidth(w);
    });
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (c.offsetHeight > 0) setCanvasNaturalH(c.offsetHeight);
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [sections.length, freeElements.length, editMode, device]);

  const isDesktopEditScale = !isEmbed && editMode === "edit" && device === "desktop";
  const fullDesktopWidth = Math.max(1280, winWidth);
  const availableVpWidth = Math.max(320, vpWidth - 28);
  const canvasScale = isDesktopEditScale
    ? Math.min(1, Number((availableVpWidth / fullDesktopWidth).toFixed(4)))
    : 1;

  const siteShellStyle: CSSProperties | undefined = isDesktopEditScale
    ? {
        width: Math.round(fullDesktopWidth * canvasScale),
        height: Math.max(520, Math.round(canvasNaturalH * canvasScale)),
        marginTop: 54,
        position: "relative",
        flexShrink: 0,
      }
    : undefined;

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

        <main
          ref={viewportRef}
          className="canvas-viewport"
          id="canvasViewport"
          aria-label="Portfolio Canvas"
          style={isDesktopEditScale ? { padding: "10px 14px 48px" } : undefined}
        >
          {!isEmbed && <SelectionFloatBar />}
          <div className="site-shell" id="siteShell" style={siteShellStyle}>
            <PortfolioCanvas
              canvasRef={canvasRef}
              onRequestImageUpload={requestImageUpload}
              canvasScale={canvasScale}
              desktopWidth={isDesktopEditScale ? fullDesktopWidth : undefined}
            />
          </div>
          {isDesktopEditScale && canvasScale < 0.99 && (
            <div
              aria-hidden="true"
              style={{
                position: "fixed",
                left: 338,
                bottom: 14,
                padding: "4px 10px",
                borderRadius: 999,
                background: "rgba(30, 34, 38, 0.82)",
                color: "#FFFFFF",
                fontSize: "0.7rem",
                fontWeight: 600,
                letterSpacing: "0.02em",
                pointerEvents: "none",
                zIndex: 60,
              }}
            >
              Full Screen · {Math.round(canvasScale * 100)}%
            </div>
          )}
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
                <span>Move any text, card, button, icon, or photo</span>
              </div>
              <div>
                <strong>Double-Click</strong>
                <span>Edit text inline (Esc to finish)</span>
              </div>
              <div>
                <strong>Delete / Backspace</strong>
                <span>Delete or hide selected component(s)</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + Z / Shift+Z</strong>
                <span>Undo &amp; Redo (Ctrl+Y also redoes)</span>
              </div>
              <div>
                <strong>Arrow Keys / Shift+Arrow</strong>
                <span>Nudge by 1px or 10px</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + D / C / V</strong>
                <span>Duplicate, Copy &amp; Paste elements</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + G / L</strong>
                <span>Group/Ungroup &amp; Lock/Unlock</span>
              </div>
              <div>
                <strong>Shift / Ctrl + Click &amp; Marquee</strong>
                <span>Multi-select or drag canvas box</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + A / Esc</strong>
                <span>Select all components / Clear selection</span>
              </div>
              <div>
                <strong>Ctrl / Cmd + S / Touch Toggle</strong>
                <span>Save to cloud &amp; Mobile multi-select</span>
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
