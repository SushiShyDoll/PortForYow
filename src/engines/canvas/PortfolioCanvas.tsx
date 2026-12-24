import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import { tagCanvasElements } from "@/engines/canvas/elementTargets";
import {
  applyOverrideToDom,
  getAppIconMeta,
  normalizeUserUrl,
  resolveAppIconVisual,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import {
  renderSectionContent,
  renderStickySidebarInnerHtml,
  type RenderContext,
} from "@/engines/canvas/sectionRenderer";
import { computeCanvasCssVars } from "@/features/editor/themeUtils";
import { useEditorStore } from "@/stores/editorStore";
import type { FreeElement, SectionInstance } from "@/types/editor";

const SNAP_THRESHOLD = 6;

interface MarqueeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SelectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
  locked: boolean;
}

function groupSectionsIntoRows(sections: SectionInstance[]): SectionInstance[][] {
  const rows: SectionInstance[][] = [];
  let i = 0;
  while (i < sections.length) {
    const cur = sections[i];
    const span = Number(cur.data.colSpan || 12);
    if (span < 12 && i + 1 < sections.length) {
      const next = sections[i + 1];
      const nextSpan = Number(next.data.colSpan || 12);
      if (span + nextSpan <= 12) {
        rows.push([cur, next]);
        i += 2;
        continue;
      }
    }
    rows.push([cur]);
    i += 1;
  }
  return rows;
}

export function PortfolioCanvas({
  canvasRef,
  onRequestImageUpload,
  canvasScale = 1,
  desktopWidth,
}: {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onRequestImageUpload: (callback: (dataUrl: string) => void) => void;
  canvasScale?: number;
  desktopWidth?: number;
}) {
  const theme = useEditorStore((s) => s.theme);
  const sidebarData = useEditorStore((s) => s.sidebarData);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const inlineTextMap = useEditorStore((s) => s.inlineTextMap);
  const groups = useEditorStore((s) => s.groups);
  const device = useEditorStore((s) => s.device);
  const editMode = useEditorStore((s) => s.editMode);
  const touchSelectMode = useEditorStore((s) => s.touchSelectMode);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);

  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const updateFreeElement = useEditorStore((s) => s.updateFreeElement);
  const addFreeElement = useEditorStore((s) => s.addFreeElement);
  const addSection = useEditorStore((s) => s.addSection);
  const deleteSelectedElements = useEditorStore((s) => s.deleteSelectedElements);
  const duplicateSelectedElements = useEditorStore((s) => s.duplicateSelectedElements);
  const toggleLockSelectedElements = useEditorStore((s) => s.toggleLockSelectedElements);
  const commitBatchMove = useEditorStore((s) => s.commitBatchMove);
  const setInlineText = useEditorStore((s) => s.setInlineText);
  const openLauncher = useEditorStore((s) => s.openLauncher);

  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [selRect, setSelRect] = useState<SelectionRect | null>(null);
  const selOverlayRef = useRef<HTMLDivElement | null>(null);
  const quickBarRef = useRef<HTMLDivElement | null>(null);
  const rotHandleRef = useRef<HTMLButtonElement | null>(null);
  const guideXRef = useRef<HTMLDivElement | null>(null);

  const isEdit = editMode === "edit";
  const activeOverrides = elementOverrides[device] ?? {};

  const renderCtx: RenderContext = useMemo(
    () => ({ sections, theme, sidebarData, isEdit }),
    [sections, theme, sidebarData, isEdit]
  );

  const canvasVars = useMemo(() => computeCanvasCssVars(theme) as CSSProperties, [theme]);
  const rows = useMemo(() => groupSectionsIntoRows(sections), [sections]);

  // Expand selection to include group members
  const expandWithGroups = useCallback(
    (id: string): string[] => {
      const grp = groups.find((g) => g.memberIds.includes(id));
      return grp ? [...grp.memberIds] : [id];
    },
    [groups]
  );

  const scale = canvasScale > 0 ? canvasScale : 1;

  // Compute selection overlay bounding box (in unscaled canvas coordinates)
  const recomputeSelectionBox = useCallback(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit || selectedElementIds.length === 0) {
      setSelRect(null);
      return;
    }
    const cRect = canvasEl.getBoundingClientRect();
    let minL = Infinity;
    let minT = Infinity;
    let maxR = -Infinity;
    let maxB = -Infinity;
    let anyLocked = false;
    let found = 0;

    selectedElementIds.forEach((id) => {
      const node = canvasEl.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
      if (!node || node.style.display === "none") return;
      const r = node.getBoundingClientRect();
      minL = Math.min(minL, (r.left - cRect.left) / scale + canvasEl.scrollLeft);
      minT = Math.min(minT, (r.top - cRect.top) / scale + canvasEl.scrollTop);
      maxR = Math.max(maxR, (r.right - cRect.left) / scale + canvasEl.scrollLeft);
      maxB = Math.max(maxB, (r.bottom - cRect.top) / scale + canvasEl.scrollTop);
      if (activeOverrides[id]?.locked) anyLocked = true;
      found++;
    });

    if (found === 0) {
      setSelRect(null);
      return;
    }
    setSelRect({
      left: minL,
      top: minT,
      width: Math.max(16, maxR - minL),
      height: Math.max(16, maxB - minT),
      locked: anyLocked,
    });
  }, [canvasRef, isEdit, selectedElementIds, activeOverrides, scale]);

  // Tag manipulable elements, apply active device overrides, restore inline text, and bind interactive preview widgets
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    // 1. Tag every manipulable element across all sections + sticky sidebar (all 15 templates)
    const taggedNodes = tagCanvasElements(canvasEl);
    taggedNodes.forEach((node) => {
      const elId = node.dataset.elId;
      if (!elId) return;
      if (inlineTextMap[elId] !== undefined && node.childElementCount === 0) {
        node.textContent = inlineTextMap[elId];
      }
      applyOverrideToDom(node, activeOverrides[elId]);
      node.classList.toggle("is-el-selected", isEdit && selectedElementIds.includes(elId));
    });

    // Convert static contenteditable="true" in edit mode to double-click activation so
    // single-click dragging is smooth and Edit mode renders identically to Preview mode
    if (isEdit) {
      canvasEl.querySelectorAll<HTMLElement>("[contenteditable='true']").forEach((node) => {
        if (document.activeElement === node) return;
        node.dataset.ceReady = "true";
        node.setAttribute("contenteditable", "false");
      });
    }

    // 2. Apply overrides to freeform elements
    canvasEl.querySelectorAll<HTMLElement>(".free-el").forEach((node) => {
      const elId = node.dataset.elId;
      if (!elId) return;
      applyOverrideToDom(node, activeOverrides[elId]);
      node.classList.toggle("is-el-selected", isEdit && selectedElementIds.includes(elId));
    });

    recomputeSelectionBox();
  }, [
    canvasRef,
    sections,
    freeElements,
    activeOverrides,
    inlineTextMap,
    selectedElementIds,
    isEdit,
    device,
    theme.shell,
    recomputeSelectionBox,
  ]);

  // Interactive widgets inside canvas (Typewriter loop, FAQ accordion, Terminal commands, Swiss Archive filter)
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    // Typewriter loop
    let twTimer: number | null = null;
    const wordEl = canvasEl.querySelector<HTMLElement>(".tw-word");
    if (wordEl) {
      const words = (wordEl.dataset.twWords || "Creator").split("|").filter(Boolean);
      if (words.length > 1) {
        let wordIdx = 0;
        let charIdx = words[0].length;
        let deleting = false;
        let pauseTicks = 14;
        twTimer = window.setInterval(() => {
          if (pauseTicks > 0) {
            pauseTicks--;
            return;
          }
          const cur = words[wordIdx];
          if (!deleting) {
            charIdx++;
            wordEl.textContent = cur.slice(0, charIdx);
            if (charIdx >= cur.length) {
              deleting = true;
              pauseTicks = 16;
            }
          } else {
            charIdx--;
            wordEl.textContent = cur.slice(0, charIdx);
            if (charIdx <= 0) {
              deleting = false;
              wordIdx = (wordIdx + 1) % words.length;
              pauseTicks = 4;
            }
          }
        }, 70);
      }
    }

    // Delegated click for FAQ accordion, Terminal CLI tabs, Swiss filter buttons
    const onCanvasClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const faqBtn = target.closest<HTMLElement>(".pf-faq-q, .faq-q-btn");
      if (faqBtn) {
        const item = faqBtn.closest(".pf-faq-item, .faq-item");
        item?.classList.toggle("is-open");
      }

      const termBtn = target.closest<HTMLElement>("[data-term-cmd]");
      if (termBtn) {
        const termRoot = termBtn.closest(".pf-terminal-shell, .pf-section-wrap");
        const cmdIdx = termBtn.dataset.termCmd;
        termRoot?.querySelectorAll("[data-term-cmd]").forEach((b) => b.classList.remove("is-active"));
        termBtn.classList.add("is-active");
        termRoot?.querySelectorAll<HTMLElement>("[data-term-out]").forEach((out) => {
          out.hidden = out.dataset.termOut !== cmdIdx;
        });
      }

      const filterBtn = target.closest<HTMLElement>("[data-idx-filter]");
      if (filterBtn) {
        const cat = filterBtn.dataset.idxFilter || "all";
        const root = filterBtn.closest(".pf-section-wrap");
        root?.querySelectorAll("[data-idx-filter]").forEach((b) => b.classList.remove("is-active"));
        filterBtn.classList.add("is-active");
        root?.querySelectorAll<HTMLElement>(".pf-index-row").forEach((row) => {
          row.style.display = cat === "all" || row.dataset.cat === cat ? "" : "none";
        });
      }
    };

    canvasEl.addEventListener("click", onCanvasClick);
    return () => {
      if (twTimer) window.clearInterval(twTimer);
      canvasEl.removeEventListener("click", onCanvasClick);
    };
  }, [canvasRef, sections]);

  // Dragging selected element(s) with zero-lag RAF GPU transforms + single atomic commit on drop
  const startDragSelected = (e: ReactPointerEvent, idsToDrag: string[]) => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit) return;
    const unlocked = idsToDrag.filter((id) => !activeOverrides[id]?.locked);
    if (unlocked.length === 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const cRect = canvasEl.getBoundingClientRect();
    const canvasCenterX = canvasEl.offsetWidth / 2;

    const initial = unlocked.map((id) => {
      const ov = activeOverrides[id] ?? {};
      const node = canvasEl.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
      const free = freeElements.find((f) => f.id === id);
      const baseCx = free
        ? free.cx !== undefined
          ? free.cx
          : Math.round(free.x - canvasCenterX)
        : 0;
      const rot = ov.rot ?? 0;
      const sc = ov.scale ?? 1;
      const sx = sc * (ov.flipX ? -1 : 1);
      const sy = sc * (ov.flipY ? -1 : 1);
      const suffix =
        rot || sx !== 1 || sy !== 1 ? ` rotate(${rot}deg) scale(${sx}, ${sy})` : "";
      return {
        id,
        node,
        free,
        baseX: free ? free.x : (ov.x ?? 0),
        baseCx,
        baseY: free ? free.y : (ov.y ?? 0),
        suffix,
      };
    });

    // Measure first element center ONCE before drag starts (zero getBoundingClientRect inside pointermove!)
    const firstNode = initial[0]?.node;
    const firstStartCenterX = firstNode
      ? (() => {
          const r = firstNode.getBoundingClientRect();
          return (r.left - cRect.left) / scale + r.width / (2 * scale);
        })()
      : null;

    let moved = false;
    let lastDx = 0;
    let lastDy = 0;
    let pendingClientX = startX;
    let pendingClientY = startY;
    let rafId: number | null = null;

    const flushFrame = () => {
      rafId = null;
      let dx = (pendingClientX - startX) / scale;
      const dy = (pendingClientY - startY) / scale;
      if (!moved) {
        if (Math.hypot(dx, dy) < 3) return;
        moved = true;
        // Disable CSS transitions & promote to GPU composite layer for zero lag on multi-select
        initial.forEach((item) => {
          if (!item.node) return;
          item.node.style.transition = "none";
          item.node.style.willChange = "transform";
          item.node.classList.add("is-el-dragging");
        });
      }

      let snapped = false;
      if (firstStartCenterX !== null) {
        const projectedCenter = firstStartCenterX + dx;
        if (Math.abs(projectedCenter - canvasCenterX) <= SNAP_THRESHOLD) {
          dx = canvasCenterX - firstStartCenterX;
          snapped = true;
        }
      }

      lastDx = Math.round(dx);
      lastDy = Math.round(dy);

      if (guideXRef.current) {
        guideXRef.current.style.display = snapped ? "block" : "none";
        if (snapped) guideXRef.current.style.left = `${canvasCenterX}px`;
      }

      // Pure GPU translate3d on every dragged item — zero React re-renders, zero layout reflow!
      for (let i = 0; i < initial.length; i++) {
        const item = initial[i];
        if (!item.node) continue;
        if (item.free) {
          item.node.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)${item.suffix}`;
        } else {
          const nx = Math.round(item.baseX + lastDx);
          const ny = Math.round(item.baseY + lastDy);
          item.node.style.transform = `translate3d(${nx}px, ${ny}px, 0)${item.suffix}`;
        }
      }

      // Smoothly translate selection overlay & handles directly in DOM without setSelRect
      if (selOverlayRef.current) {
        selOverlayRef.current.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
      if (quickBarRef.current) {
        quickBarRef.current.style.transform = `translate3d(calc(-50% + ${lastDx}px), ${lastDy}px, 0)`;
      }
      if (rotHandleRef.current) {
        rotHandleRef.current.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
    };

    let finished = false;
    const onMove = (ev: PointerEvent) => {
      if (finished) return;
      // Never move if primary mouse button is no longer held (prevents stuck drag!)
      if (ev.pointerType === "mouse" && (ev.buttons & 1) === 0) {
        onUp();
        return;
      }
      pendingClientX = ev.clientX;
      pendingClientY = ev.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushFrame);
      }
    };

    const onUp = () => {
      if (finished) return;
      finished = true;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        flushFrame();
      }
      if (guideXRef.current) guideXRef.current.style.display = "none";
      if (selOverlayRef.current) selOverlayRef.current.style.transform = "";
      if (quickBarRef.current) quickBarRef.current.style.transform = "translateX(-50%)";
      if (rotHandleRef.current) rotHandleRef.current.style.transform = "";

      initial.forEach((item) => {
        if (!item.node) return;
        item.node.style.transition = "";
        item.node.style.willChange = "";
        item.node.classList.remove("is-el-dragging");
        if (item.free) {
          item.node.style.transform = item.suffix.trim();
        }
      });

      if (!moved) return;

      // Single atomic commit for ALL moved elements (1 Zustand update, 1 Undo step)
      commitBatchMove(
        initial.map((item) => ({
          id: item.id,
          isFree: Boolean(item.free),
          x: Math.round(item.baseX + lastDx),
          y: Math.round(item.baseY + lastDy),
          ...(item.free ? { cx: Math.round(item.baseCx + lastDx) } : {}),
        }))
      );
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
  };

  // Pointer down on canvas: select element, start drag, or start marquee selection
  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isEdit || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (
      target.closest(
        ".pf-sel-overlay, .el-quick-bar, .el-rot-float, .selection-float-bar, .pf-float-bar, [contenteditable='true']:focus"
      )
    ) {
      return;
    }

    const elNode = target.closest<HTMLElement>("[data-el-id]");
    const secWrap = target.closest<HTMLElement>(".pf-section-wrap");

    if (secWrap?.dataset.secId) {
      if (secWrap.dataset.secId !== selectedSectionId) {
        selectSection(secWrap.dataset.secId);
      }
    }

    if (elNode?.dataset.elId) {
      // Prevent browser native text-selection highlight & HTML5 ghost drag on Shift/Ctrl-click + drag
      e.preventDefault();
      window.getSelection()?.removeAllRanges();

      const clickedId = elNode.dataset.elId;
      const expanded = expandWithGroups(clickedId);
      const additive = e.ctrlKey || e.metaKey || e.shiftKey || touchSelectMode;

      let nextSelection: string[];
      if (additive) {
        const already = selectedElementIds.includes(clickedId);
        nextSelection = already
          ? selectedElementIds.filter((id) => !expanded.includes(id))
          : Array.from(new Set([...selectedElementIds, ...expanded]));
      } else {
        nextSelection = selectedElementIds.includes(clickedId) ? selectedElementIds : expanded;
      }

      selectElements(nextSelection);
      if (nextSelection.length > 0) {
        startDragSelected(e, nextSelection);
      }
      return;
    }

    // Clicked empty canvas background -> Marquee drag or clear selection
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const cRect = canvasEl.getBoundingClientRect();
    const originX = (e.clientX - cRect.left) / scale + canvasEl.scrollLeft;
    const originY = (e.clientY - cRect.top) / scale + canvasEl.scrollTop;
    let dragged = false;

    const onMove = (ev: PointerEvent) => {
      const curX = (ev.clientX - cRect.left) / scale + canvasEl.scrollLeft;
      const curY = (ev.clientY - cRect.top) / scale + canvasEl.scrollTop;
      const w = Math.abs(curX - originX);
      const h = Math.abs(curY - originY);
      if (!dragged && Math.max(w, h) < 6) return;
      dragged = true;
      setMarquee({
        x: Math.min(originX, curX),
        y: Math.min(originY, curY),
        w,
        h,
      });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!dragged) {
        clearSelection();
        return;
      }
      const curX = (ev.clientX - cRect.left) / scale + canvasEl.scrollLeft;
      const curY = (ev.clientY - cRect.top) / scale + canvasEl.scrollTop;
      const left = Math.min(originX, curX);
      const top = Math.min(originY, curY);
      const right = left + Math.abs(curX - originX);
      const bottom = top + Math.abs(curY - originY);

      const hits: string[] = [];
      canvasEl.querySelectorAll<HTMLElement>("[data-el-id]").forEach((node) => {
        if (node.style.display === "none") return;
        const r = node.getBoundingClientRect();
        const nl = (r.left - cRect.left) / scale + canvasEl.scrollLeft;
        const nt = (r.top - cRect.top) / scale + canvasEl.scrollTop;
        const nr = nl + r.width / scale;
        const nb = nt + r.height / scale;
        if (nl < right && nr > left && nt < bottom && nb > top && node.dataset.elId) {
          hits.push(node.dataset.elId);
        }
      });
      setMarquee(null);
      selectElements(hits);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Double-click for inline text editing
  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    const target = e.target as HTMLElement | null;
    const elNode = target?.closest<HTMLElement>("[data-el-id]");
    if (!elNode || !elNode.dataset.elId || elNode.tagName === "IMG") return;

    const elId = elNode.dataset.elId;
    if (activeOverrides[elId]?.locked) return;

    elNode.setAttribute("contenteditable", "true");
    elNode.classList.add("is-inline-editing");
    elNode.focus();

    const finishEdit = () => {
      elNode.setAttribute("contenteditable", "false");
      elNode.classList.remove("is-inline-editing");
      elNode.removeEventListener("blur", finishEdit);
      elNode.removeEventListener("keydown", onEditKey);
      const free = freeElements.find((f) => f.id === elId);
      if (free) {
        updateFreeElement(elId, { text: elNode.textContent ?? "" }, true);
      } else {
        setInlineText(elId, elNode.textContent ?? "", false);
      }
    };
    const onEditKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        elNode.blur();
      }
    };
    elNode.addEventListener("blur", finishEdit);
    elNode.addEventListener("keydown", onEditKey);
  };

  // Pixel Resize Handle (adjusts actual px width/height or iconSize)
  const handleResizePointerDown = (e: ReactPointerEvent) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const targets = selectedElementIds.filter((id) => !activeOverrides[id]?.locked);
    if (!targets.length) return;

    const initial = targets.map((id) => {
      const node = canvasRef.current?.querySelector<HTMLElement>(
        `[data-el-id="${CSS.escape(id)}"]`
      );
      const rect = node?.getBoundingClientRect();
      const free = freeElements.find((f) => f.id === id);
      return {
        id,
        node,
        free,
        baseW: rect ? Math.round(rect.width / scale) : (free?.width ?? 120),
        baseH: rect ? Math.round(rect.height / scale) : (free?.height ?? 48),
        baseIconSize: free?.kind === "icon" ? Number(free.iconSize) || 48 : 48,
      };
    });

    const onMove = (ev: PointerEvent) => {
      const dx = Math.round((ev.clientX - startX) / scale);
      const dy = Math.round((ev.clientY - startY) / scale);
      initial.forEach(({ id, node, free, baseW, baseH, baseIconSize }) => {
        if (!node) return;
        if (free?.kind === "icon") {
          const nextSize = Math.max(24, Math.min(160, baseIconSize + Math.round((dx + dy) / 2)));
          const link = node.querySelector<HTMLElement>(".pf-app-icon-link");
          if (link) link.style.setProperty("--icon-box-size", `${nextSize}px`);
        } else {
          const nextW = Math.max(24, baseW + dx);
          const nextH = Math.max(20, baseH + dy);
          if (free) {
            node.style.width = `${nextW}px`;
            if (free.kind !== "divider") node.style.height = `${nextH}px`;
          } else {
            applyOverrideToDom(node, { ...(activeOverrides[id] ?? {}), width: nextW, height: nextH });
          }
        }
      });
      recomputeSelectionBox();
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const dx = Math.round((ev.clientX - startX) / scale);
      const dy = Math.round((ev.clientY - startY) / scale);
      if (Math.hypot(dx, dy) < 2) return;
      initial.forEach(({ id, free, baseW, baseH, baseIconSize }, idx) => {
        const isLast = idx === initial.length - 1;
        if (free?.kind === "icon") {
          const nextSize = Math.max(24, Math.min(160, baseIconSize + Math.round((dx + dy) / 2)));
          updateFreeElement(id, { iconSize: nextSize }, isLast);
        } else if (free) {
          updateFreeElement(
            id,
            {
              width: Math.max(24, baseW + dx),
              ...(free.kind !== "divider" ? { height: Math.max(20, baseH + dy) } : {}),
            },
            isLast
          );
        } else {
          setElementOverride(
            id,
            { width: Math.max(24, baseW + dx), height: Math.max(20, baseH + dy) },
            isLast
          );
        }
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Rotation Handle
  const handleRotatePointerDown = (e: ReactPointerEvent) => {
    e.stopPropagation();
    if (!selRect || !canvasRef.current) return;
    const cRect = canvasRef.current.getBoundingClientRect();
    const cx = cRect.left + (selRect.left + selRect.width / 2 - canvasRef.current.scrollLeft) * scale;
    const cy = cRect.top + (selRect.top + selRect.height / 2 - canvasRef.current.scrollTop) * scale;
    const targets = selectedElementIds.filter((id) => !activeOverrides[id]?.locked);
    if (!targets.length) return;

    const angleFromEvent = (ev: PointerEvent) =>
      Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);

    const onMove = (ev: PointerEvent) => {
      const deg = angleFromEvent(ev);
      targets.forEach((id) => {
        const node = canvasRef.current?.querySelector<HTMLElement>(
          `[data-el-id="${CSS.escape(id)}"]`
        );
        if (node) applyOverrideToDom(node, { ...(activeOverrides[id] ?? {}), rot: deg });
      });
      recomputeSelectionBox();
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const deg = angleFromEvent(ev);
      targets.forEach((id, idx) => {
        setElementOverride(id, { rot: deg }, idx === targets.length - 1);
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Quick Action Bar helpers (atomic single-step undo)
  const toggleLockSelected = () => toggleLockSelectedElements();
  const duplicateSelected = () => duplicateSelectedElements();
  const deleteSelected = () => deleteSelectedElements();

  const renderFreeElement = (el: FreeElement) => {
    const useCenterAnchor = theme.shell !== "sidebar" && el.cx !== undefined;
    const baseStyle: CSSProperties = {
      position: "absolute",
      left: useCenterAnchor ? `calc(50% + ${el.cx}px)` : el.x,
      top: el.y,
      width: el.width,
      height: el.height,
      zIndex: 25,
    };

    if (el.kind === "icon") {
      const meta = getAppIconMeta(String(el.appKey || "website"));
      const shape = (el.iconShape as IconShape) || "circle";
      const colorMode = (String(el.iconColorMode || "brand") as IconColorMode);
      const size = Math.max(24, Math.min(96, Number(el.iconSize) || 48));
      const showLabel = Boolean(el.showLabel) || shape === "pill";
      const labelText = String(el.label || meta.name).trim();
      const vis = resolveAppIconVisual(
        meta,
        shape,
        colorMode,
        el.iconBg ? String(el.iconBg) : undefined,
        el.iconFg ? String(el.iconFg) : undefined
      );
      const safeUrl = normalizeUserUrl(el.href, meta.key);
      const classes = ["pf-app-icon-link"];
      if (shape === "rounded") classes.push("shape-rounded");
      else if (shape === "pill") classes.push("shape-pill");
      else if (shape === "bare") classes.push("shape-bare");
      if (showLabel && labelText) classes.push("has-label");

      return (
        <div
          key={el.id}
          className="free-el free-el-icon"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: "auto",
            cursor: isEdit ? "move" : "pointer",
          }}
        >
          <a
            className={classes.join(" ")}
            href={isEdit ? undefined : safeUrl || undefined}
            target={!isEdit && safeUrl && !safeUrl.startsWith("mailto:") ? "_blank" : undefined}
            rel="noopener noreferrer"
            onClick={(ev) => {
              if (isEdit) ev.preventDefault();
            }}
            title={
              safeUrl
                ? `${meta.name} — ${safeUrl}`
                : `${meta.name} — Select to edit link in Inspector`
            }
            style={
              {
                "--icon-box-size": `${size}px`,
                "--icon-bg": vis.bg,
                "--icon-fg": vis.fg,
                ...(vis.border ? { border: vis.border } : {}),
              } as CSSProperties
            }
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                lineHeight: 0,
              }}
              dangerouslySetInnerHTML={{ __html: vis.svg }}
            />
            {showLabel && labelText && <span className="pf-app-icon-label">{labelText}</span>}
          </a>
        </div>
      );
    }

    if (el.kind === "image") {
      return (
        <div
          key={el.id}
          className="free-el free-el-image"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 220,
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
          }}
        >
          {el.src ? (
            <img src={el.src} alt={el.title || "Uploaded"} style={{ width: "100%", display: "block" }} />
          ) : (
            <button
              type="button"
              style={{
                width: "100%",
                padding: "32px 16px",
                background: "transparent",
                color: "var(--pf-text)",
                border: "none",
                cursor: "pointer",
              }}
              onClick={(ev) => {
                ev.stopPropagation();
                onRequestImageUpload((dataUrl) => {
                  updateFreeElement(el.id, { src: dataUrl }, true);
                });
              }}
            >
              + Click to Upload Image
            </button>
          )}
        </div>
      );
    }

    if (el.kind === "button") {
      return (
        <div
          key={el.id}
          className="free-el free-el-button"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            padding: "10px 20px",
            borderRadius: 999,
            background: "var(--pf-accent)",
            color: "var(--pf-on-accent)",
            fontWeight: 600,
            fontSize: 14,
            cursor: isEdit ? "move" : "pointer",
          }}
        >
          {el.text || "Explore Work →"}
        </div>
      );
    }

    if (el.kind === "badge") {
      return (
        <div
          key={el.id}
          className="free-el free-el-badge"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            padding: "6px 14px",
            borderRadius: 999,
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
            color: "var(--pf-text)",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {el.text || "✦ Available for Q2"}
        </div>
      );
    }

    if (el.kind === "card") {
      return (
        <div
          key={el.id}
          className="free-el free-el-card"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 240,
            padding: 18,
            borderRadius: "var(--pf-radius)",
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
            color: "var(--pf-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>
            {el.title || "Floating Card"}
          </strong>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.78 }}>
            {el.body || "Double-click to edit this callout or drag it anywhere on the canvas."}
          </p>
        </div>
      );
    }

    if (el.kind === "divider") {
      return (
        <div
          key={el.id}
          className="free-el free-el-divider"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 280,
            height: 2,
            background: "var(--pf-border)",
          }}
        />
      );
    }

    return (
      <div
        key={el.id}
        className="free-el free-el-text"
        data-el-id={el.id}
        style={{
          ...baseStyle,
          fontSize: 22,
          fontWeight: 700,
          fontFamily: "var(--pf-font-heading)",
          color: "var(--pf-text)",
        }}
      >
        {el.text || "Double-click to edit text"}
      </div>
    );
  };

  const renderSectionWrap = (sec: SectionInstance, inSplitRow: boolean) => {
    const span = Number(sec.data.colSpan || 12);
    const isSelected = isEdit && sec.id === selectedSectionId;
    const html = renderSectionContent(sec, renderCtx);
    return (
      <div
        key={sec.id}
        className={`pf-section-wrap${isSelected ? " is-selected" : ""}${inSplitRow ? " is-split-col" : ""}`}
        data-sec-id={sec.id}
        data-sec-type={sec.type}
        style={
          {
            "--pf-col-span": String(span),
            ...(sec.data.bgColor ? { background: String(sec.data.bgColor) } : {}),
          } as CSSProperties
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  };

  const renderRows = () =>
    rows.map((row, rowIdx) => {
      if (row.length === 2) {
        return (
          <div key={`row-${rowIdx}-${row[0].id}`} className="pf-split-row">
            {row.map((sec) => renderSectionWrap(sec, true))}
          </div>
        );
      }
      return renderSectionWrap(row[0], false);
    });

  // Drag-and-drop from Left Drawer (Elements, Icons, Sections) directly onto canvas
  const handleCanvasDragOver = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    if (e.dataTransfer.types.includes("application/x-pf-drop")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const handleCanvasDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    const raw = e.dataTransfer.getData("application/x-pf-drop");
    if (!raw || !canvasRef.current) return;
    e.preventDefault();
    try {
      const payload = JSON.parse(raw) as {
        dropType: "free" | "section" | "split";
        kind?: string;
        sectionType?: string;
        splitPreset?: [string, string, number, number];
        props?: Record<string, unknown>;
      };
      const cRect = canvasRef.current.getBoundingClientRect();
      const dropHalfW = payload.kind === "icon" ? (Number(payload.props?.iconSize) || 48) / 2 : 36;
      const dropHalfH = payload.kind === "icon" ? (Number(payload.props?.iconSize) || 48) / 2 : 24;
      const x = Math.max(12, Math.round((e.clientX - cRect.left) / scale + canvasRef.current.scrollLeft - dropHalfW));
      const cx = Math.round(x - canvasRef.current.offsetWidth / 2);
      const y = Math.max(12, Math.round((e.clientY - cRect.top) / scale + canvasRef.current.scrollTop - dropHalfH));

      if (payload.dropType === "free" && payload.kind) {
        addFreeElement({
          id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          kind: payload.kind,
          x,
          cx,
          y,
          ...(payload.props ?? {}),
        });
      } else if (payload.dropType === "section" && payload.sectionType) {
        addSection(payload.sectionType);
      } else if (payload.dropType === "split" && payload.splitPreset) {
        useEditorStore.getState().addSplitRowPreset(...payload.splitPreset);
      }
    } catch {
      // ignore malformed drop payload
    }
  };

  const scaledCanvasStyle: CSSProperties = {
    ...canvasVars,
    position: "relative",
    ...(desktopWidth
      ? {
          width: desktopWidth,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: "top left",
        }
      : {}),
  };

  return (
    <div
      ref={canvasRef}
      id="portfolioCanvas"
      className="pf-canvas"
      data-shell={theme.shell}
      data-font={theme.font}
      data-surface={theme.surfaceStyle}
      data-heading-style={theme.headingStyle || "clean"}
      data-canvas-scale={String(scale)}
      style={scaledCanvasStyle}
      onPointerDown={handleCanvasPointerDown}
      onDoubleClick={handleCanvasDoubleClick}
      onDragStart={(e) => {
        if (isEdit) e.preventDefault();
      }}
      onDragOver={handleCanvasDragOver}
      onDrop={handleCanvasDrop}
    >
      {sections.length === 0 && freeElements.length === 0 ? (
        <div className="blank-state" id="blankState">
          <div className="blank-mascot-wrap">
            <MeyuMascot
              id="blankStateMeyu"
              pose="encouraging"
              width="136px"
              height="136px"
              animation="breathe"
              shadow="soft"
              alt="Meyu encouraging you to start building your portfolio"
            />
          </div>
          <div className="blank-badge">Blank Portfolio Page</div>
          <h2>
            Start building from a <em>blank canvas.</em>
          </h2>
          <p>
            Add full sections from <strong>Sections</strong>, drop freeform blocks from{" "}
            <strong>Elements</strong>, or ask <strong>Meyu</strong> in the bottom right to design
            your portfolio for you.
          </p>
          <div className="blank-quick-actions">
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => addSection("bento")}
            >
              + Add Bento Grid
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => addSection("hero")}
            >
              + Add Editorial Hero
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() =>
                addFreeElement({
                  id: `free-${Date.now()}`,
                  kind: "card",
                  x: 80,
                  y: 96,
                  title: "Featured Highlight",
                  body: "Double-click to edit or drag anywhere on your portfolio.",
                })
              }
            >
              + Drop Free Card
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => openLauncher("choices")}
            >
              Switch Start Mode
            </button>
          </div>
        </div>
      ) : theme.shell === "sidebar" ? (
        <div className="pf-shell-layout">
          <aside
            className="pf-sticky-aside"
            dangerouslySetInnerHTML={{ __html: renderStickySidebarInnerHtml(renderCtx) }}
          />
          <div className="pf-main-scroll" id="sectionsRoot" style={{ minWidth: 0 }}>
            {renderRows()}
          </div>
        </div>
      ) : (
        <div id="sectionsRoot">{renderRows()}</div>
      )}

      {/* Freeform Elements Layer */}
      <div id="freeLayer" className="free-layer" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {freeElements.map((el) => (
          <div key={el.id} style={{ pointerEvents: "auto" }}>
            {renderFreeElement(el)}
          </div>
        ))}
      </div>

      {/* Live Snap Center Guide (DOM-driven during drag for zero React re-renders) */}
      <div
        ref={guideXRef}
        style={{
          display: "none",
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: 1,
          background: "#38BDF8",
          pointerEvents: "none",
          zIndex: 80,
        }}
      />

      {/* Marquee Multi-Select Box */}
      {marquee && (
        <div
          style={{
            position: "absolute",
            left: marquee.x,
            top: marquee.y,
            width: marquee.w,
            height: marquee.h,
            border: "1.5px dashed #38BDF8",
            background: "rgba(56, 189, 248, 0.12)",
            pointerEvents: "none",
            zIndex: 90,
          }}
        />
      )}

      {/* Selection Bounding Box + Resize/Rotate Handles + Clean White Quick Bar (matches Image 6 & 10) */}
      {isEdit && selRect && (
        <>
          <div
            ref={selOverlayRef}
            className="pf-sel-overlay"
            style={{
              position: "absolute",
              left: selRect.left - 3,
              top: selRect.top - 3,
              width: selRect.width + 6,
              height: selRect.height + 6,
              border: selRect.locked ? "1.5px dashed #F59E0B" : "1.5px solid #4E7276",
              borderRadius: 10,
              pointerEvents: "none",
              willChange: "transform",
              zIndex: 85,
            }}
          >
            {!selRect.locked && (
              <button
                type="button"
                title="Drag to resize / scale"
                onPointerDown={handleResizePointerDown}
                style={{
                  position: "absolute",
                  right: -6,
                  bottom: -6,
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  border: "2px solid #4E7276",
                  background: "#FFFFFF",
                  cursor: "nwse-resize",
                  pointerEvents: "auto",
                }}
              />
            )}
          </div>

          {/* Crisp White Quick Actions Pill (Lock / Duplicate / Delete) centered above selected element */}
          <div
            ref={quickBarRef}
            className="el-quick-bar"
            style={{
              position: "absolute",
              left: Math.max(58, selRect.left + selRect.width / 2),
              top: Math.max(6, selRect.top - 42),
              transform: "translateX(-50%)",
              willChange: "transform",
              zIndex: 95,
            }}
          >
            <button
              type="button"
              className="el-quick-btn"
              title="Lock / Unlock"
              onClick={toggleLockSelected}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d={selRect.locked ? "M7 11V7a5 5 0 0 1 10 0v4" : "M7 11V7a5 5 0 0 1 9.9-1"} />
              </svg>
            </button>
            <button
              type="button"
              className="el-quick-btn"
              title="Duplicate"
              onClick={duplicateSelected}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
            <button
              type="button"
              className="el-quick-btn"
              title="Delete / Hide"
              onClick={deleteSelected}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          </div>

          {/* Side Circular Rotate Handle (matches Image 6 & 10) */}
          {!selRect.locked && (
            <button
              ref={rotHandleRef}
              type="button"
              className="el-rot-float"
              title="Drag to rotate"
              aria-label="Rotate component"
              onPointerDown={handleRotatePointerDown}
              style={{
                position: "absolute",
                left: selRect.left + selRect.width + 14,
                top: selRect.top + selRect.height / 2 - 15,
                willChange: "transform",
                zIndex: 95,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
              </svg>
            </button>
          )}
        </>
      )}
    </div>
  );
}
