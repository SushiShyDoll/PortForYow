import { useEffect, useMemo, type CSSProperties } from "react";
import { MeyuMascot, preloadMeyuPoses } from "@/components/common/MeyuMascot";
import { StudioInspector } from "@/features/editor/StudioInspector";
import { StudioLauncher } from "@/features/editor/StudioLauncher";
import { StudioLeftDrawer } from "@/features/editor/StudioLeftDrawer";
import { StudioTopbar } from "@/features/editor/StudioTopbar";
import { computeCanvasCssVars } from "@/features/editor/themeUtils";
import { useStudioCloud } from "@/features/editor/useStudioCloud";
import { slugifyHandle } from "@/services/supabase/auth";
import { useEditorStore } from "@/stores/editorStore";
import "@/styles/studio.css";

export function StudioPage() {
  const { saveToCloud } = useStudioCloud();

  const title = useEditorStore((s) => s.title);
  const handle = useEditorStore((s) => s.handle);
  const setHandle = useEditorStore((s) => s.setHandle);
  const theme = useEditorStore((s) => s.theme);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectSection = useEditorStore((s) => s.selectSection);
  const device = useEditorStore((s) => s.device);
  const setDevice = useEditorStore((s) => s.setDevice);
  const editMode = useEditorStore((s) => s.editMode);
  const isEmbed = useEditorStore((s) => s.isEmbed);
  const publishModalOpen = useEditorStore((s) => s.publishModalOpen);
  const setPublishModalOpen = useEditorStore((s) => s.setPublishModalOpen);
  const shortcutsModalOpen = useEditorStore((s) => s.shortcutsModalOpen);
  const setShortcutsModalOpen = useEditorStore((s) => s.setShortcutsModalOpen);
  const openLauncher = useEditorStore((s) => s.openLauncher);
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

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismissToast, toast.duration ?? 3400);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  const canvasVars = useMemo(
    () => computeCanvasCssVars(theme) as CSSProperties,
    [theme]
  );

  const handlePublish = () => {
    if (sections.length === 0 && freeElements.length === 0) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Nothing to publish yet",
        message: "Add at least one section or choose a starter template so visitors have something to see.",
      });
      return;
    }
    const clean = slugifyHandle(handle, "your-name");
    setHandle(clean);
    setPublishModalOpen(true);
    void saveToCloud({ statusOverride: "published", silent: true });
  };

  const handleExportPlaceholder = () => {
    showToast({
      pose: "working",
      tone: "info",
      title: "Standalone Export in Milestone 8",
      message: "Standalone React-free HTML/CSS/JS export will be wired in Milestone 8 after M6 canvas renderers complete.",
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
      {!isEmbed && (
        <StudioTopbar
          onSave={() => void saveToCloud()}
          onPublish={handlePublish}
          onExport={handleExportPlaceholder}
        />
      )}

      <div className="workspace" id="workspace">
        {!isEmbed && editMode === "edit" && <StudioLeftDrawer />}

        <main className="canvas-stage" aria-label="Portfolio Canvas">
          <div className={`canvas-frame ${device === "mobile" ? "is-mobile" : ""}`}>
            <div
              className="pf-canvas"
              data-shell={theme.shell}
              data-font={theme.font}
              data-surface={theme.surfaceStyle}
              data-heading-style={theme.headingStyle || "clean"}
              style={canvasVars}
            >
              {sections.length === 0 ? (
                <div
                  style={{
                    minHeight: "65vh",
                    display: "grid",
                    placeItems: "center",
                    padding: 40,
                    textAlign: "center",
                  }}
                >
                  <div>
                    <MeyuMascot pose="welcome" width={112} animation="float" />
                    <h2 style={{ margin: "16px 0 8px" }}>Your blank canvas is ready</h2>
                    <p style={{ opacity: 0.72, maxWidth: 420, margin: "0 auto 18px" }}>
                      Add sections from the left drawer, or load one of the 15 starter worlds.
                    </p>
                    <button
                      type="button"
                      className="btn-deploy"
                      onClick={() => openLauncher("templates")}
                    >
                      Browse 15 Templates
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 24, display: "grid", gap: 14 }}>
                  {sections.map((sec, idx) => {
                    const isSelected = sec.id === selectedSectionId;
                    return (
                      <div
                        key={sec.id}
                        className={`pf-section-wrap ${isSelected ? "is-selected" : ""}`}
                        onClick={() => selectSection(sec.id)}
                        style={{
                          padding: "20px 24px",
                          borderRadius: "var(--pf-radius)",
                          background: "var(--pf-surface)",
                          border: isSelected
                            ? "2px solid var(--pf-accent)"
                            : "1px solid var(--pf-border)",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 12,
                            opacity: 0.75,
                            marginBottom: 6,
                          }}
                        >
                          <span>
                            {String(idx + 1).padStart(2, "0")} · {sec.type.toUpperCase()}
                          </span>
                          <span>Span {Number(sec.data.colSpan || 12)}/12</span>
                        </div>
                        <strong style={{ fontFamily: "var(--pf-font-heading)", fontSize: 18 }}>
                          {String(
                            sec.data.heading ||
                              sec.data.title ||
                              sec.data.name ||
                              sec.data.firstName ||
                              sec.type
                          )}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>

        {!isEmbed && editMode === "edit" && <StudioInspector />}
      </div>

      <StudioLauncher />

      {/* Publish Modal */}
      {publishModalOpen && (
        <div
          className="launcher-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Publish portfolio"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPublishModalOpen(false);
          }}
        >
          <div className="launcher-card" style={{ maxWidth: 480, textAlign: "center" }}>
            <MeyuMascot pose="celebrating" width={104} animation="celebrate" />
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

      {/* Shortcuts Modal */}
      {shortcutsModalOpen && (
        <div
          className="launcher-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShortcutsModalOpen(false);
          }}
        >
          <div className="launcher-card" style={{ maxWidth: 440 }}>
            <div className="launcher-head">
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Studio Shortcuts</h2>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => setShortcutsModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <ul style={{ margin: "12px 0 0", paddingLeft: 18, lineHeight: 1.9, fontSize: 14 }}>
              <li>
                <strong>Ctrl / Cmd + S</strong> — Save portfolio to cloud
              </li>
              <li>
                <strong>Ctrl / Cmd + Z</strong> — Undo last change
              </li>
              <li>
                <strong>Ctrl / Cmd + Y</strong> (or Shift+Z) — Redo
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Meyu Toast */}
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
