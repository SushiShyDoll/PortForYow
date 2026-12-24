import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { getUserDisplayName } from "@/services/supabase/auth";
import { useEditorStore } from "@/stores/editorStore";

interface StudioTopbarProps {
  onSave: () => void;
  onPublish: () => void;
  onExport: () => void;
}

export function StudioTopbar({ onSave, onPublish, onExport }: StudioTopbarProps) {
  const { user } = useAuth();
  const mode = useEditorStore((s) => s.mode);
  const modeLabel = useEditorStore((s) => s.modeLabel);
  const handle = useEditorStore((s) => s.handle);
  const setHandle = useEditorStore((s) => s.setHandle);
  const device = useEditorStore((s) => s.device);
  const setDevice = useEditorStore((s) => s.setDevice);
  const editMode = useEditorStore((s) => s.editMode);
  const setEditMode = useEditorStore((s) => s.setEditMode);
  const touchSelectMode = useEditorStore((s) => s.touchSelectMode);
  const setTouchSelectMode = useEditorStore((s) => s.setTouchSelectMode);
  const openLauncher = useEditorStore((s) => s.openLauncher);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const historyIndex = useEditorStore((s) => s.historyIndex);
  const historyLen = useEditorStore((s) => s.historyStack.length);
  const syncStatus = useEditorStore((s) => s.syncStatus);
  const setShortcutsModalOpen = useEditorStore((s) => s.setShortcutsModalOpen);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex >= 0 && historyIndex < historyLen - 1;

  const saveLabels: Record<typeof syncStatus, string> = {
    idle: user ? "Save" : "Sign in to Save",
    saving: "Saving...",
    saved: "Saved ✓",
    dirty: "Save*",
    error: "Retry Save",
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link to="/" className="brand-link" title="Back to PortForYow Home">
          <span className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="4"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M7.5 8.5H16.5M12 8.5V16.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="square"
              />
              <circle cx="15.8" cy="15.5" r="1.4" fill="#4E7276" />
            </svg>
          </span>
          <span className="brand-text">PortForYow</span>
        </Link>

        <Link
          to={user ? "/portfolios" : "/login?next=%2Fportfolios"}
          className="topbar-portfolios-link"
          title={
            user
              ? `Open Your PortForYows (${getUserDisplayName(user)})`
              : "Sign in to view Your PortForYows"
          }
        >
          <span>← Your PortForYows</span>
        </Link>

        <button
          type="button"
          className="btn-topbar"
          title="Switch between Blank, Templates, or Surprise Me"
          onClick={() => openLauncher("choices")}
        >
          <span>+ New</span>
        </button>

        <div className="history-btns" role="group" aria-label="Undo and Redo">
          <button
            type="button"
            className="icon-tb-btn"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={() => undo()}
          >
            ↶
          </button>
          <button
            type="button"
            className="icon-tb-btn"
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onClick={() => redo()}
          >
            ↷
          </button>
        </div>

        <span className="mode-indicator">{modeLabel}</span>

        {mode === "surprise" && (
          <button
            type="button"
            className="btn-reroll"
            title="Remix layout and style with your preferences"
            onClick={() => openLauncher("surprise")}
          >
            ✦ Remix
          </button>
        )}
      </div>

      <div className="topbar-center">
        <div className="url-pill">
          <span className="url-prefix">portforyow.com/</span>
          <input
            type="text"
            id="studioHandle"
            value={handle}
            maxLength={24}
            aria-label="Portfolio URL handle"
            onChange={(e) => setHandle(e.target.value)}
          />
        </div>

        <div className="viewport-tabs" role="group" aria-label="Device canvas">
          <button
            type="button"
            className={`vp-tab ${device === "desktop" ? "active" : ""}`}
            title="Edit Desktop Layout"
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </button>
          <button
            type="button"
            className={`vp-tab ${device === "mobile" ? "active" : ""}`}
            title="Edit Mobile Layout (independent positions)"
            onClick={() => setDevice("mobile")}
          >
            Mobile
          </button>
        </div>

        <div className="viewport-tabs" role="group" aria-label="Edit or Preview">
          <button
            type="button"
            className={`vp-tab ${editMode === "edit" ? "active" : ""}`}
            onClick={() => setEditMode("edit")}
          >
            Edit
          </button>
          <button
            type="button"
            className={`vp-tab ${editMode === "preview" ? "active" : ""}`}
            onClick={() => setEditMode("preview")}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className={`icon-tb-btn ${touchSelectMode ? "active" : ""}`}
          title="Toggle Multi-Select Mode (same as holding Ctrl)"
          aria-pressed={touchSelectMode}
          onClick={() => setTouchSelectMode(!touchSelectMode)}
        >
          ☑
        </button>
        <button
          type="button"
          className="icon-tb-btn"
          title="Keyboard & Touch Controls"
          onClick={() => setShortcutsModalOpen(true)}
        >
          ?
        </button>
        <button
          type="button"
          className="btn-topbar btn-cloud-save"
          data-sync={syncStatus}
          disabled={syncStatus === "saving"}
          title="Save to Your PortForYows (Ctrl+S)"
          onClick={onSave}
        >
          <span className="save-dot" aria-hidden="true" />
          <span>{saveLabels[syncStatus]}</span>
        </button>
        <button
          type="button"
          className="btn-topbar"
          title="Download working standalone HTML portfolio"
          onClick={onExport}
        >
          Export
        </button>
        <button type="button" className="btn-deploy" onClick={onPublish}>
          <span className="live-dot" />
          <span>Publish</span>
        </button>
      </div>
    </header>
  );
}
