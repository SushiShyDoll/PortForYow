import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import type { MotionBinding } from "@/domain/motion/types";
import { useEditorStore } from "@/stores/editorStore";

export interface CanvasOriginPickerOverlayProps {
  binding: MotionBinding;
  secId: string;
}

export default function CanvasOriginPickerOverlay({
  binding,
  secId,
}: CanvasOriginPickerOverlayProps) {
  const updateMotionBinding = useEditorStore((s) => s.updateMotionBinding);
  const requestMotionPreview = useEditorStore((s) => s.requestMotionPreview);
  const activeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      activeCleanupRef.current?.();
    };
  }, []);

  const ox =
    typeof binding.effectParams?.originX === "number"
      ? Math.max(0, Math.min(100, binding.effectParams.originX))
      : 50;
  const oy =
    typeof binding.effectParams?.originY === "number"
      ? Math.max(0, Math.min(100, binding.effectParams.originY))
      : 50;

  const updateOriginFromEvent = (
    ev: PointerEvent | ReactPointerEvent,
    overlayEl: HTMLDivElement,
    record: boolean
  ) => {
    const r = overlayEl.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = Math.round(Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100)));
    const ny = Math.round(Math.max(0, Math.min(100, ((ev.clientY - r.top) / r.height) * 100)));
    updateMotionBinding(
      binding.id,
      { effectParams: { ...(binding.effectParams ?? {}), originX: nx, originY: ny } },
      record
    );
  };

  return (
    <div
      role="region"
      aria-label="Canvas effect origin picker"
      data-canvas-origin-picker={binding.id}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        activeCleanupRef.current?.();

        const overlayEl = e.currentTarget;
        let finished = false;
        useEditorStore.getState().beginTransaction("Pick Effect Origin on Canvas", "inspector");
        updateOriginFromEvent(e, overlayEl, false);

        const detach = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onCancel);
          window.removeEventListener("keydown", onEscDuringDrag, true);
          activeCleanupRef.current = null;
        };

        const cancelDrag = () => {
          if (finished) return;
          finished = true;
          detach();
          useEditorStore.getState().cancelTransaction();
        };

        const onMove = (mv: PointerEvent) => {
          if (finished) return;
          updateOriginFromEvent(mv, overlayEl, false);
        };
        const onUp = (up: PointerEvent) => {
          if (finished) return;
          finished = true;
          detach();
          updateOriginFromEvent(up, overlayEl, true);
          useEditorStore.getState().commitTransaction("Pick Effect Origin on Canvas", "inspector");
          requestMotionPreview({
            targetId: secId,
            targetType: "section",
            bindingIds: [binding.id],
          });
        };
        const onCancel = () => cancelDrag();
        const onEscDuringDrag = (ev: KeyboardEvent) => {
          if (ev.key === "Escape" && !finished) {
            ev.preventDefault();
            ev.stopPropagation();
            cancelDrag();
          }
        };

        activeCleanupRef.current = cancelDrag;
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onCancel);
        window.addEventListener("keydown", onEscDuringDrag, true);
      }}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "auto",
        cursor: "crosshair",
        background: "rgba(78, 114, 118, 0.05)",
      }}
      title="Click or drag anywhere on this section to set the effect origin (Esc to finish)"
    >
      <div
        style={{
          position: "absolute",
          left: `${ox}%`,
          top: `${oy}%`,
          transform: "translate(-50%, -50%)",
          width: 24,
          height: 24,
          borderRadius: "50%",
          border: "2px solid #4E7276",
          background: "rgba(255, 255, 255, 0.92)",
          boxShadow: "0 2px 10px rgba(30, 34, 38, 0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#4E7276",
          }}
        />
      </div>
      <span
        style={{
          position: "absolute",
          left: `${Math.min(82, Math.max(18, ox))}%`,
          top: `${oy > 80 ? oy - 12 : oy + 10}%`,
          transform: "translate(-50%, -50%)",
          padding: "2px 7px",
          borderRadius: 999,
          background: "#1E2226",
          color: "#FFFFFF",
          fontSize: "0.62rem",
          fontWeight: 700,
          letterSpacing: "0.02em",
          whiteSpace: "nowrap",
          pointerEvents: "none",
          boxShadow: "0 2px 8px rgba(0,0,0,0.22)",
        }}
      >
        Origin {Math.round(ox)}%, {Math.round(oy)}%
      </span>
    </div>
  );
}
