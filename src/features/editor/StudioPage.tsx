import { lazy, Suspense, useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { MeyuMascot, preloadMeyuPoses } from "@/components/common/MeyuMascot";
import { isAllowedUploadImageFile } from "@/domain/security/sanitizers";
import { PortfolioCanvas } from "@/engines/canvas/PortfolioCanvas";
import { collectAssetIdsFromValue } from "@/services/assets/assetResolver";
import { useAuth } from "@/features/auth/AuthContext";
import { SelectionFloatBar } from "@/features/editor/SelectionFloatBar";
import { StudioInspector } from "@/features/editor/StudioInspector";
import { StudioLauncher } from "@/features/editor/StudioLauncher";
import { StudioLeftDrawer } from "@/features/editor/StudioLeftDrawer";
import { StudioTopbar } from "@/features/editor/StudioTopbar";
import { useStudioCloud } from "@/features/editor/useStudioCloud";

const VersionHistoryModal = lazy(() =>
  import("@/features/editor/VersionHistoryModal").then((m) => ({ default: m.VersionHistoryModal }))
);
const AuditModal = lazy(() =>
  import("@/features/editor/AuditModal").then((m) => ({ default: m.AuditModal }))
);
const AssetLibraryModal = lazy(() =>
  import("@/features/editor/AssetLibraryModal").then((m) => ({ default: m.AssetLibraryModal }))
);
import {
  isR2AssetEngineEnabled,
  uploadFileToAssetEngine,
} from "@/services/assets/assetClient";
import { slugifyHandle } from "@/services/supabase/auth";
import { useEditorStore } from "@/stores/editorStore";
import "@/styles/studio.css";

export function StudioPage() {
  const { user } = useAuth();
  const {
    saveToCloud,
    pendingConflict,
    resolveConflictKeepLocal,
    resolveConflictReloadRemote,
    resolveConflictSaveAsCopy,
    dismissConflict,
  } = useStudioCloud();
  const viewportRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadCbRef = useRef<((dataUrl: string) => void) | null>(null);
  const [vpWidth, setVpWidth] = useState<number>(1080);
  const [canvasNaturalH, setCanvasNaturalH] = useState<number>(760);
  const [zoomMode, setZoomMode] = useState<"fit" | "custom">("fit");
  const [customZoom, setCustomZoom] = useState<number>(0.68);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [assetLibraryOpen, setAssetLibraryOpen] = useState(false);
  const [zipExportState, setZipExportState] = useState<{
    busy: boolean;
    percent: number;
    detail: string;
    pendingDownload?: {
      bytes: Uint8Array;
      filename: string;
      warnings: string[];
      failedCount: number;
      oversizedCount: number;
    };
  } | null>(null);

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

  // Sync html[data-embed="true"] attribute so embedded preview CSS rules always apply
  useEffect(() => {
    if (!isEmbed) {
      delete document.documentElement.dataset.embed;
      return;
    }
    document.documentElement.dataset.embed = "true";
    return () => {
      delete document.documentElement.dataset.embed;
    };
  }, [isEmbed]);

  // Listen for iframe device sync & ready-ping when embedded in Marketing InspectModal (same-origin verified)
  useEffect(() => {
    if (!isEmbed) return;
    const params = new URLSearchParams(window.location.search);
    const inspectToken = params.get("inspectToken") || "";
    const templateParam = params.get("template") || "";

    const notifyParentReady = () => {
      if (!window.parent || window.parent === window) return;
      const count = useEditorStore.getState().sections.length;
      if (count <= 0) return;
      window.parent.postMessage(
        {
          type: "pf-embed-ready",
          inspectToken,
          templateId: templateParam,
          sectionCount: count,
        },
        window.location.origin
      );
    };

    if (sections.length > 0) {
      const raf = window.requestAnimationFrame(notifyParentReady);
      const onMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (!event.data || typeof event.data !== "object") return;
        if (event.data.type === "pf-embed-device") {
          setDevice(event.data.device === "mobile" ? "mobile" : "desktop");
        } else if (event.data.type === "pf-embed-ping") {
          notifyParentReady();
        }
      };
      window.addEventListener("message", onMessage);
      return () => {
        window.cancelAnimationFrame(raf);
        window.removeEventListener("message", onMessage);
      };
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || typeof event.data !== "object") return;
      if (event.data.type === "pf-embed-device") {
        setDevice(event.data.device === "mobile" ? "mobile" : "desktop");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isEmbed, sections.length, setDevice]);

  // Standard Desktop Editing Keyboard Shortcuts (Figma / Canva / Framer conventions)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // Save: Ctrl/Cmd + S (single canonical handler across Studio, works even while editing text)
      if (mod && key === "s") {
        e.preventDefault();
        void saveToCloud();
        return;
      }

      if (e.isComposing) return;

      const target = e.target as HTMLElement | null;
      const isEditingTextOrControl =
        Boolean(target) &&
        (target!.tagName === "INPUT" ||
          target!.tagName === "TEXTAREA" ||
          target!.tagName === "SELECT" ||
          target!.isContentEditable ||
          Boolean(
            target!.closest(
              "[contenteditable='true'], [role='textbox'], [role='combobox'], [role='dialog'], .meyu-panel, .modal-backdrop"
            )
          ));
      if (isEditingTextOrControl) {
        return;
      }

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

      if (
        store.editMode !== "edit" ||
        store.launcherOpen ||
        store.publishModalOpen ||
        store.shortcutsModalOpen
      ) {
        return;
      }

      // Delete / Backspace: Delete selected component(s) or section
      if (e.key === "Delete" || e.key === "Backspace") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.deleteSelectedElements();
        } else if (store.selectedSectionId) {
          e.preventDefault();
          const sec = store.sections.find((s) => s.id === store.selectedSectionId);
          if (sec?.data?.locked) {
            showToast({
              pose: "confused",
              tone: "info",
              title: "Section is locked",
              message: "Unlock this section in the Inspector before deleting it.",
              duration: 2400,
            });
          } else {
            store.deleteSection(store.selectedSectionId);
          }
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

      // Duplicate: Ctrl/Cmd + D (supports both selected elements and selected section)
      if (mod && key === "d") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.duplicateSelectedElements();
        } else if (store.selectedSectionId) {
          e.preventDefault();
          store.duplicateSection(store.selectedSectionId);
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

      // Lock / Unlock: Ctrl/Cmd + L (elements or selected section)
      if (mod && key === "l") {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.toggleLockSelectedElements();
        } else if (store.selectedSectionId) {
          e.preventDefault();
          const sec = store.sections.find((s) => s.id === store.selectedSectionId);
          if (sec) {
            store.updateSectionData(sec.id, { locked: !Boolean(sec.data?.locked) }, true);
          }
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
    if (editMode === "preview") {
      if (viewportRef.current) {
        viewportRef.current.scrollTop = 0;
      }
      // Dismiss editor-only notifications when entering Preview so the preview canvas stays clean
      if (useEditorStore.getState().toast?.editorOnly !== false) {
        dismissToast();
      }
    }
  }, [editMode, dismissToast]);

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

    if (!isAllowedUploadImageFile(file.type, file.name)) {
      const isSvg =
        file.type.toLowerCase() === "image/svg+xml" ||
        file.name.toLowerCase().endsWith(".svg");
      showToast({
        pose: "confused",
        tone: "error",
        title: isSvg ? "SVG uploads are disabled for security" : "Unsupported image format",
        message: isSvg
          ? "Please upload a raster image (PNG, JPG, WebP, AVIF, or GIF) instead of raw SVG."
          : "Meyu supports PNG, JPG, WebP, AVIF, and GIF images in your portfolio.",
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

    if (isR2AssetEngineEnabled() && user) {
      void uploadFileToAssetEngine(file, "image")
        .then((uploaded) => {
          cb(uploaded.assetRef);
        })
        .catch((err) => {
          showToast({
            pose: "confused",
            tone: "error",
            title: "Image upload failed",
            message:
              err instanceof Error
                ? err.message
                : "Meyu couldn't upload that image to cloud storage. Please try again.",
          });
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

  const handlePublish = async () => {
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
    const saved = await saveToCloud({ statusOverride: "published", silent: true });
    if (!saved) return;
    setPublishModalOpen(true);
  };

  const handleExportZip = () => {
    if (sections.length === 0 && freeElements.length === 0) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Your canvas is empty",
        message: "Add a section or starter template before exporting a ZIP bundle.",
      });
      return;
    }
    const snap = useEditorStore.getState().serializeSnapshot();
    setZipExportState({ busy: true, percent: 5, detail: "Loading offline ZIP exporter..." });
    void import("@/engines/export/zipExporter")
      .then(async ({ buildOfflineZipBundle, triggerBinaryDownload }) => {
        const res = await buildOfflineZipBundle(snap, {
          packageOfflineFonts: true,
          onProgress: (p) => {
            setZipExportState({ busy: true, percent: p.percent, detail: p.detail });
          },
        });
        const hasBlockingWarnings =
          res.failedAssetIds.length > 0 || res.oversizedAssetIds.length > 0;
        if (hasBlockingWarnings) {
          // Never silently download an incomplete portfolio — require explicit confirmation
          setZipExportState({
            busy: false,
            percent: 100,
            detail: "Review export warnings before downloading.",
            pendingDownload: {
              bytes: res.zipBytes,
              filename: res.filename,
              warnings: res.warnings,
              failedCount: res.failedAssetIds.length,
              oversizedCount: res.oversizedAssetIds.length,
            },
          });
          return;
        }
        triggerBinaryDownload(res.zipBytes, res.filename, "application/zip");
        setZipExportState(null);
        showToast({
          pose: "celebrating",
          tone: "success",
          title: "Offline ZIP exported!",
          message:
            res.warnings.length > 0
              ? `Saved ${res.filename} (${res.warnings[0]})`
              : `Saved ${res.filename} — ready for file:// or any static host.`,
          duration: 4200,
        });
      })
      .catch(() => {
        setZipExportState(null);
        showToast({
          pose: "confused",
          tone: "error",
          title: "ZIP export failed",
          message: "Could not package the offline ZIP archive. Please try again.",
        });
      });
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
    void import("@/engines/export/standaloneExporter")
      .then(({ downloadStandaloneHtml, downloadStandaloneHtmlWithAssets }) => {
        if (collectAssetIdsFromValue(snap).size > 0) {
          return downloadStandaloneHtmlWithAssets(snap).then(({ filename, failedAssetIds }) => {
            showToast({
              pose: failedAssetIds.length > 0 ? "confused" : "celebrating",
              tone: failedAssetIds.length > 0 ? "info" : "success",
              title:
                failedAssetIds.length > 0
                  ? `Portfolio exported (${failedAssetIds.length} asset skipped)`
                  : "Portfolio exported!",
              message:
                failedAssetIds.length > 0
                  ? `Saved ${filename}. Re-open Studio online and retry if any private assets were skipped.`
                  : `Saved ${filename} — self-contained HTML/CSS/JS with inlined assets ready to host anywhere.`,
              duration: 3800,
            });
          });
        }
        const filename = downloadStandaloneHtml(snap);
        showToast({
          pose: "celebrating",
          tone: "success",
          title: "Portfolio exported!",
          message: `Saved ${filename} — standalone HTML/CSS/JS ready to host anywhere.`,
          duration: 3600,
        });
      })
      .catch(() => {
        showToast({
          pose: "confused",
          tone: "error",
          title: "Export failed to load",
          message: "Could not load the standalone exporter bundle. Please try again.",
        });
      });
  };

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

  const isEditZoomable = !isEmbed && editMode === "edit";
  const isDesktopEditScale = isEditZoomable && device === "desktop";
  const fullDesktopWidth = 1440;
  // Comfortable Canva-style default fit with generous visual margin around the artboard
  const fitScale = isDesktopEditScale
    ? Math.min(0.82, Math.max(0.32, Number(((Math.max(320, vpWidth - 76)) / fullDesktopWidth).toFixed(4))))
    : 1;
  const canvasScale = isEditZoomable
    ? zoomMode === "fit"
      ? fitScale
      : Math.min(2, Math.max(0.25, customZoom))
    : 1;

  // Independent Canva-style canvas zoom via Ctrl/Cmd + Wheel (or Trackpad pinch) without changing browser zoom!
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !isEditZoomable) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const base = zoomMode === "fit" ? fitScale : customZoom;
      const step = -e.deltaY * 0.0016;
      const next = Math.min(2, Math.max(0.25, Number((base + step).toFixed(3))));
      setZoomMode("custom");
      setCustomZoom(next);
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, [isEditZoomable, zoomMode, fitScale, customZoom]);

  // Keyboard Ctrl/Cmd + / - / 0 for independent canvas zoom
  useEffect(() => {
    if (!isEditZoomable) return;
    const onZoomKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === "=" || e.key === "+") {
        e.preventDefault();
        const cur = zoomMode === "fit" ? fitScale : customZoom;
        setZoomMode("custom");
        setCustomZoom(Math.min(2, Number((cur + 0.1).toFixed(2))));
      } else if (e.key === "-") {
        e.preventDefault();
        const cur = zoomMode === "fit" ? fitScale : customZoom;
        setZoomMode("custom");
        setCustomZoom(Math.max(0.25, Number((cur - 0.1).toFixed(2))));
      } else if (e.key === "0") {
        e.preventDefault();
        setZoomMode("fit");
      }
    };
    window.addEventListener("keydown", onZoomKey);
    return () => window.removeEventListener("keydown", onZoomKey);
  }, [isEditZoomable, zoomMode, fitScale, customZoom]);

  const activeArtboardW = isDesktopEditScale ? fullDesktopWidth : 396;
  const scaledArtboardW = Math.round(activeArtboardW * canvasScale);
  const overflowsHorizontally = isEditZoomable && scaledArtboardW > vpWidth - 36;

  const siteShellStyle: CSSProperties | undefined = isDesktopEditScale
    ? {
        width: scaledArtboardW,
        height: Math.max(460, Math.round(canvasNaturalH * canvasScale)),
        marginTop: 52,
        position: "relative",
        flexShrink: 0,
      }
    : isEditZoomable && zoomMode === "custom"
      ? {
          transform: `scale(${canvasScale})`,
          transformOrigin: "top center",
          marginTop: 52,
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
        accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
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
          style={
            isEditZoomable
              ? {
                  padding: "10px 24px 72px",
                  overflowX: overflowsHorizontally ? "auto" : "hidden",
                  alignItems: overflowsHorizontally ? "flex-start" : "center",
                }
              : undefined
          }
        >
          {!isEmbed && <SelectionFloatBar />}
          <div className="site-shell" id="siteShell" style={siteShellStyle}>
            <PortfolioCanvas
              canvasRef={canvasRef}
              previewViewportRef={viewportRef}
              onRequestImageUpload={requestImageUpload}
              canvasScale={isDesktopEditScale ? canvasScale : 1}
              desktopWidth={isDesktopEditScale ? fullDesktopWidth : undefined}
            />
          </div>

          {/* Canva-style Independent Canvas Zoom Bar (Does Not Affect Browser Zoom) */}
          {isEditZoomable && (
            <div
              className="canvas-zoom-dock"
              role="group"
              aria-label="Canvas zoom controls"
              style={{
                position: "sticky",
                bottom: 12,
                marginTop: "auto",
                alignSelf: "center",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 10px",
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.94)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(30, 34, 38, 0.14)",
                boxShadow: "0 6px 20px -6px rgba(15, 23, 42, 0.18)",
                zIndex: 75,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                title="Zoom out canvas (Ctrl -)"
                onClick={() => {
                  const next = Math.max(0.25, Number((canvasScale - 0.1).toFixed(2)));
                  setZoomMode("custom");
                  setCustomZoom(next);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1E2226",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                −
              </button>
              <input
                type="range"
                aria-label="Canvas zoom percentage"
                min={25}
                max={200}
                step={5}
                value={Math.round(canvasScale * 100)}
                onChange={(e) => {
                  setZoomMode("custom");
                  setCustomZoom(Number(e.target.value) / 100);
                }}
                style={{ width: 88, accentColor: "#1E2226", cursor: "pointer" }}
              />
              <button
                type="button"
                title="Zoom in canvas (Ctrl +)"
                onClick={() => {
                  const next = Math.min(2, Number((canvasScale + 0.1).toFixed(2)));
                  setZoomMode("custom");
                  setCustomZoom(next);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1E2226",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                +
              </button>
              <span
                style={{
                  minWidth: 38,
                  textAlign: "center",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#1E2226",
                }}
              >
                {Math.round(canvasScale * 100)}%
              </span>
              <button
                type="button"
                title="Reset zoom to Fit (Ctrl 0)"
                onClick={() => setZoomMode("fit")}
                style={{
                  border: "1px solid rgba(30,34,38,0.16)",
                  background: zoomMode === "fit" ? "#1E2226" : "#F8FAFC",
                  color: zoomMode === "fit" ? "#FFFFFF" : "#1E2226",
                  borderRadius: 999,
                  padding: "2px 9px",
                  fontSize: "0.69rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Fit
              </button>
            </div>
          )}
        </main>

        {!isEmbed && editMode === "edit" && (
          <StudioInspector
            onOpenVersionHistory={() => setVersionHistoryOpen(true)}
            onOpenAssetLibrary={() => setAssetLibraryOpen(true)}
          />
        )}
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
            <h2 style={{ margin: "12px 0 6px" }}>Saved & Ready to Share!</h2>
            <p style={{ opacity: 0.78, margin: "0 0 12px", fontSize: 13.5, lineHeight: 1.5 }}>
              Your portfolio is synced to your account with reserved handle:
            </p>
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(0,0,0,0.06)",
                fontFamily: "monospace",
                marginBottom: 10,
                wordBreak: "break-all",
              }}
            >
              {publishedUrl}
            </div>
            <p style={{ opacity: 0.68, margin: "0 0 16px", fontSize: 12, lineHeight: 1.45 }}>
              Hosted public URLs are launching in a future update. Download your standalone HTML file
              now to host anywhere immediately.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => {
                  void navigator.clipboard?.writeText(publishedUrl);
                  showToast({
                    pose: "celebrating",
                    tone: "success",
                    title: "Copied reserved handle",
                    message: publishedUrl,
                  });
                }}
              >
                Copy Handle
              </button>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => {
                  setPublishModalOpen(false);
                  setAuditModalOpen(true);
                }}
              >
                Run Audit
              </button>
              <button type="button" className="btn-deploy" onClick={handleExportZip}>
                Download ZIP
              </button>
              <button type="button" className="btn-topbar" onClick={handleExportHtml}>
                Download HTML
              </button>
              <button
                type="button"
                className="btn-topbar"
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

      {zipExportState && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Offline ZIP export status"
        >
          <div className="publish-dialog" style={{ maxWidth: 480 }}>
            <MeyuMascot
              pose={zipExportState.busy ? "working" : "confused"}
              width={84}
              shadow="soft"
            />
            <h2 style={{ margin: "10px 0 6px" }}>
              {zipExportState.busy ? "Packaging Offline ZIP..." : "Export Warnings Detected"}
            </h2>
            <p style={{ opacity: 0.78, margin: "0 0 12px", fontSize: 13 }}>
              {zipExportState.detail}
            </p>
            {zipExportState.busy ? (
              <div
                style={{
                  width: "100%",
                  height: 8,
                  borderRadius: 999,
                  background: "rgba(0,0,0,0.08)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${zipExportState.percent}%`,
                    height: "100%",
                    background: "#4E7276",
                    transition: "width 160ms ease",
                  }}
                />
              </div>
            ) : zipExportState.pendingDownload ? (
              <>
                <ul
                  style={{
                    textAlign: "left",
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    margin: "0 0 16px",
                    paddingLeft: 18,
                    maxHeight: 160,
                    overflowY: "auto",
                  }}
                >
                  {zipExportState.pendingDownload.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  <button
                    type="button"
                    className="btn-deploy"
                    onClick={() => {
                      const pending = zipExportState.pendingDownload;
                      if (!pending) return;
                      void import("@/engines/export/zipExporter").then(
                        ({ triggerBinaryDownload }) => {
                          triggerBinaryDownload(pending.bytes, pending.filename, "application/zip");
                          setZipExportState(null);
                        }
                      );
                    }}
                  >
                    Download Anyway
                  </button>
                  <button
                    type="button"
                    className="btn-topbar"
                    onClick={() => setZipExportState(null)}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {versionHistoryOpen && (
        <Suspense fallback={null}>
          <VersionHistoryModal
            open={versionHistoryOpen}
            portfolioId={useEditorStore.getState().activePortfolioId}
            onClose={() => setVersionHistoryOpen(false)}
          />
        </Suspense>
      )}

      {auditModalOpen && (
        <Suspense fallback={null}>
          <AuditModal open={auditModalOpen} onClose={() => setAuditModalOpen(false)} />
        </Suspense>
      )}

      {assetLibraryOpen && (
        <Suspense fallback={null}>
          <AssetLibraryModal
            open={assetLibraryOpen}
            onClose={() => setAssetLibraryOpen(false)}
            onInsertAsset={(assetRef, item) => {
              const isVideo = item.mimeType.startsWith("video/");
              useEditorStore.getState().addFreeElement({
                id: `free-${Date.now()}`,
                kind: isVideo ? "video" : "image",
                x: 80,
                y: 96,
                width: isVideo ? 360 : 240,
                height: isVideo ? 204 : undefined,
                src: assetRef,
                videoSource: isVideo ? "direct" : undefined,
                title: item.originalFilename,
              });
            }}
          />
        </Suspense>
      )}

      {pendingConflict && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Save conflict detected"
        >
          <div className="publish-dialog" style={{ maxWidth: 460 }}>
            <button
              type="button"
              className="modal-close"
              aria-label="Dismiss conflict dialog"
              onClick={dismissConflict}
            >
              ✕
            </button>
            <MeyuMascot pose="confused" width={92} shadow="soft" />
            <h2 style={{ margin: "12px 0 6px" }}>Newer Cloud Version Found</h2>
            <p style={{ opacity: 0.78, margin: "0 0 16px", fontSize: 13.5, lineHeight: 1.5 }}>
              This portfolio was saved in another tab or session. Choose how you want to resolve the
              conflict without losing your work:
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-deploy"
                onClick={() => void resolveConflictKeepLocal()}
              >
                Keep Local
              </button>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => void resolveConflictReloadRemote()}
              >
                Reload Remote
              </button>
              <button
                type="button"
                className="btn-topbar"
                onClick={() => void resolveConflictSaveAsCopy()}
              >
                Save as Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`meyu-toast is-${toast.tone}`} role="status" aria-live="polite">
          <MeyuMascot pose={toast.pose} width={44} height={44} decorative />
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{toast.title}</strong>
            <p style={{ margin: "2px 0 0", fontSize: 13 }}>{toast.message}</p>
          </div>
          {toast.action && (
            <button
              type="button"
              className="btn-topbar"
              data-toast-action="true"
              style={{
                background: "#1E2226",
                color: "#FFFFFF",
                borderColor: "#1E2226",
                padding: "5px 11px",
                fontSize: "0.75rem",
              }}
              onClick={() => {
                toast.action?.onAction();
                dismissToast();
              }}
            >
              {toast.action.label}
            </button>
          )}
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
