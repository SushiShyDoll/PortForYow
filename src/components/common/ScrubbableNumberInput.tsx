import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export interface NumericScrubOptions {
  value: number | "";
  min?: number;
  max?: number;
  step?: number;
  /** Multiplier when holding Shift (faster adjustment). Default: 10 */
  shiftMultiplier?: number;
  /** Multiplier when holding Alt (finer adjustment). Default: 0.25 */
  altMultiplier?: number;
  /** Horizontal pointer pixels per 1 base step. Default: 2.5 */
  pixelsPerStep?: number;
  /** Movement threshold in px to distinguish drag from click-to-type. Default: 4 */
  dragThreshold?: number;
  disabled?: boolean;
  onScrubStart?: () => void;
  onChange: (nextValue: number, isFinal: boolean) => void;
  onScrubEnd?: (committed: boolean, finalValue: number) => void;
  onScrubCancel?: () => void;
  onClickWithoutDrag?: () => void;
}

export interface NumericScrubReturn {
  isScrubbing: boolean;
  handlePointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
}

function clampNumeric(raw: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(raw)) return min;
  const clamped = Math.max(min, Math.min(max, raw));
  if (step >= 1) {
    return Math.round(clamped / step) * step;
  }
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  return Number((Math.round(clamped / step) * step).toFixed(decimals));
}

/**
 * Reusable horizontal pointer-scrubbing hook for numeric visual-editor controls
 * (corners, width/height, X/Y, rotation, opacity, font size, spacing, border width, etc.).
 *
 * Features:
 * - Click vs. drag threshold (no sudden jumps when drag activates)
 * - Incremental Shift (fast) & Alt (fine) modifier scaling (no jumps when toggling modifiers mid-drag)
 * - Pointer capture + RAF throttling for smooth real-time updates
 * - Escape key cancellation (restores pre-drag baseline without polluting undo history)
 */
export function useNumericScrub({
  value,
  min = 0,
  max = 999,
  step = 1,
  shiftMultiplier = 10,
  altMultiplier = 0.25,
  pixelsPerStep = 2.5,
  dragThreshold = 4,
  disabled = false,
  onScrubStart,
  onChange,
  onScrubEnd,
  onScrubCancel,
  onClickWithoutDrag,
}: NumericScrubOptions): NumericScrubReturn {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || e.button !== 0) return;

      const targetEl = e.currentTarget;
      const pointerId = e.pointerId;
      const startX = e.clientX;
      const baseValue = typeof value === "number" && Number.isFinite(value) ? value : min;

      let active = false;
      let lastClientX = startX;
      let accumFloat = baseValue;
      let lastEmitted = baseValue;
      let rafId: number | null = null;
      let pendingVal: number | null = null;
      let finished = false;

      const prevBodyCursor = document.body.style.cursor;
      const prevBodyUserSelect = document.body.style.userSelect;

      try {
        targetEl.setPointerCapture(pointerId);
      } catch {
        // Synthetic or detached pointer events may not support capture
      }

      const flushPending = () => {
        rafId = null;
        if (pendingVal === null || finished) return;
        const valToEmit = pendingVal;
        pendingVal = null;
        if (valToEmit !== lastEmitted) {
          lastEmitted = valToEmit;
          onChange(valToEmit, false);
        }
      };

      const teardown = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKeyDown, true);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        document.body.style.cursor = prevBodyCursor;
        document.body.style.userSelect = prevBodyUserSelect;
        try {
          if (targetEl.hasPointerCapture(pointerId)) {
            targetEl.releasePointerCapture(pointerId);
          }
        } catch {
          // ignore
        }
        setIsScrubbing(false);
        cleanupRef.current = null;
      };

      const onMove = (ev: PointerEvent) => {
        if (finished) return;
        if (!active) {
          if (Math.abs(ev.clientX - startX) < dragThreshold) return;
          active = true;
          lastClientX = ev.clientX;
          if (
            document.activeElement instanceof HTMLInputElement ||
            document.activeElement instanceof HTMLTextAreaElement
          ) {
            document.activeElement.blur();
          }
          setIsScrubbing(true);
          document.body.style.cursor = "ew-resize";
          document.body.style.userSelect = "none";
          window.getSelection()?.removeAllRanges();
          onScrubStart?.();
          return;
        }

        const dx = ev.clientX - lastClientX;
        lastClientX = ev.clientX;
        if (dx === 0) return;

        const modMult = ev.shiftKey ? shiftMultiplier : ev.altKey ? altMultiplier : 1;
        const deltaSteps = (dx / pixelsPerStep) * step * modMult;
        accumFloat = Math.max(min, Math.min(max, accumFloat + deltaSteps));
        pendingVal = clampNumeric(accumFloat, min, max, step);

        if (rafId === null) {
          rafId = window.requestAnimationFrame(flushPending);
        }
      };

      const onUp = () => {
        if (finished) return;
        finished = true;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (pendingVal !== null && pendingVal !== lastEmitted) {
          lastEmitted = pendingVal;
          onChange(pendingVal, false);
        }
        teardown();
        if (!active) {
          onClickWithoutDrag?.();
        } else {
          onScrubEnd?.(true, lastEmitted);
        }
      };

      const onCancel = () => {
        if (finished) return;
        finished = true;
        teardown();
        if (active) {
          onScrubCancel?.();
          onScrubEnd?.(false, baseValue);
        }
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape" && active && !finished) {
          ev.preventDefault();
          ev.stopPropagation();
          onCancel();
        }
      };

      cleanupRef.current = teardown;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKeyDown, true);
    },
    [
      disabled,
      value,
      min,
      max,
      step,
      shiftMultiplier,
      altMultiplier,
      pixelsPerStep,
      dragThreshold,
      onScrubStart,
      onChange,
      onScrubEnd,
      onScrubCancel,
      onClickWithoutDrag,
    ]
  );

  return { isScrubbing, handlePointerDown };
}

export interface ScrubbableNumberInputProps {
  value: number | "";
  min?: number;
  max?: number;
  step?: number;
  shiftMultiplier?: number;
  altMultiplier?: number;
  pixelsPerStep?: number;
  unit?: string;
  prefix?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
  compact?: boolean;
  style?: CSSProperties;
  inputStyle?: CSSProperties;
  onActivate?: () => void;
  onScrubStart?: () => void;
  onChange: (nextValue: number, isFinal: boolean) => void;
  onScrubEnd?: (committed: boolean, finalValue: number) => void;
  onScrubCancel?: () => void;
}

/**
 * Reusable scrubbable numeric input control.
 * - Drag horizontally over the prefix/unit or unfocused value to scrub (Shift = fast, Alt = fine).
 * - Click to enter normal keyboard typing mode with full text selection and Enter/Escape support.
 */
export function ScrubbableNumberInput({
  value,
  min = 0,
  max = 999,
  step = 1,
  shiftMultiplier = 10,
  altMultiplier = 0.25,
  pixelsPerStep = 2.5,
  unit,
  prefix,
  placeholder = "0",
  disabled = false,
  ariaLabel,
  title,
  compact = false,
  style,
  inputStyle,
  onActivate,
  onScrubStart,
  onChange,
  onScrubEnd,
  onScrubCancel,
}: ScrubbableNumberInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isEditingText, setIsEditingText] = useState(false);
  const [draftText, setDraftText] = useState<string>(value === "" ? "" : String(value));
  const preEditValueRef = useRef<number | "">(value);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    if (!isEditingText || !isDirtyRef.current) {
      setDraftText(value === "" ? "" : String(value));
    }
  }, [value, isEditingText]);

  const enterTypingMode = useCallback(() => {
    if (disabled) return;
    onActivate?.();
    preEditValueRef.current = value;
    isDirtyRef.current = false;
    setDraftText(value === "" ? "" : String(value));
    setIsEditingText(true);
    window.requestAnimationFrame(() => {
      const inp = inputRef.current;
      if (inp) {
        inp.focus();
        inp.select();
      }
    });
  }, [disabled, onActivate, value]);

  const { isScrubbing, handlePointerDown } = useNumericScrub({
    value,
    min,
    max,
    step,
    shiftMultiplier,
    altMultiplier,
    pixelsPerStep,
    disabled,
    onScrubStart: () => {
      onActivate?.();
      onScrubStart?.();
    },
    onChange,
    onScrubEnd,
    onScrubCancel,
    onClickWithoutDrag: enterTypingMode,
  });

  const commitDraft = useCallback(
    (rawStr: string) => {
      isDirtyRef.current = false;
      const trimmed = rawStr.trim();
      if (trimmed === "") {
        setDraftText(value === "" ? "" : String(value));
        return;
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) {
        setDraftText(value === "" ? "" : String(value));
        return;
      }
      const clamped = clampNumeric(parsed, min, max, step);
      setDraftText(String(clamped));
      onChange(clamped, true);
    },
    [value, min, max, step, onChange]
  );

  const defaultTooltip =
    title || "Drag horizontally to scrub (Shift: fast, Alt: fine) · Click to type";

  return (
    <div
      className={`pf-scrub-field${isScrubbing ? " is-scrubbing" : ""}${isEditingText ? " is-typing" : ""}${compact ? " is-compact" : ""}`}
      title={disabled ? undefined : defaultTooltip}
      style={{
        display: "flex",
        alignItems: "center",
        gap: compact ? 3 : 5,
        padding: compact ? "2px 5px" : "4px 7px",
        borderRadius: compact ? 5 : 7,
        border: isScrubbing
          ? "1px solid #4E7276"
          : isEditingText
            ? "1px solid #4E7276"
            : "1px solid rgba(30, 34, 38, 0.16)",
        background: disabled ? "rgba(148, 163, 184, 0.1)" : "#FFFFFF",
        boxShadow: isScrubbing ? "0 0 0 2px rgba(78, 114, 118, 0.2)" : "none",
        transition: "border-color 0.12s ease, box-shadow 0.12s ease",
        opacity: disabled ? 0.55 : 1,
        ...style,
      }}
    >
      {prefix && (
        <span
          data-scrub-zone="prefix"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (!isEditingText) e.preventDefault();
            handlePointerDown(e);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
            fontSize: compact ? "0.64rem" : "0.7rem",
            fontWeight: 700,
            color: isScrubbing ? "#4E7276" : "#64748B",
            cursor: disabled ? "not-allowed" : "ew-resize",
            userSelect: "none",
            touchAction: "none",
            flexShrink: 0,
          }}
        >
          {prefix}
        </span>
      )}

      <input
        ref={inputRef}
        type="number"
        aria-label={ariaLabel}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        placeholder={placeholder}
        value={isEditingText ? draftText : value === "" ? "" : String(value)}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (isEditingText || disabled) return;
          // Prevent focus until we know it's a click rather than a scrub drag
          e.preventDefault();
          handlePointerDown(e);
        }}
        onFocus={() => {
          onActivate?.();
          preEditValueRef.current = value;
          isDirtyRef.current = false;
          setDraftText(value === "" ? "" : String(value));
          setIsEditingText(true);
        }}
        onChange={(e) => {
          const nextStr = e.target.value;
          setDraftText(nextStr);
          if (nextStr.trim() === "") {
            isDirtyRef.current = true;
            return;
          }
          const parsed = Number(nextStr);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            isDirtyRef.current = false;
            onChange(clampNumeric(parsed, min, max, step), true);
          } else {
            isDirtyRef.current = true;
          }
        }}
        onBlur={(e) => {
          setIsEditingText(false);
          if (isDirtyRef.current) {
            commitDraft(e.target.value);
          } else {
            setDraftText(value === "" ? "" : String(value));
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitDraft(draftText);
            inputRef.current?.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            isDirtyRef.current = false;
            const restore = preEditValueRef.current;
            setDraftText(restore === "" ? "" : String(restore));
            if (typeof restore === "number") {
              onChange(restore, false);
            }
            setIsEditingText(false);
            inputRef.current?.blur();
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            isDirtyRef.current = false;
            const dir = e.key === "ArrowUp" ? 1 : -1;
            const cur = typeof value === "number" ? value : min;
            const mult = e.shiftKey ? shiftMultiplier : 1;
            const next = clampNumeric(cur + dir * step * mult, min, max, step);
            setDraftText(String(next));
            onChange(next, true);
          }
        }}
        style={{
          width: "100%",
          minWidth: 0,
          border: "none",
          outline: "none",
          background: "transparent",
          padding: 0,
          fontSize: compact ? "0.72rem" : "0.75rem",
          fontWeight: 600,
          color: "#1E2226",
          cursor: disabled ? "not-allowed" : isEditingText ? "text" : "ew-resize",
          touchAction: isEditingText ? "auto" : "none",
          ...inputStyle,
        }}
      />

      {unit && (
        <span
          data-scrub-zone="unit"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            handlePointerDown(e);
          }}
          style={{
            fontSize: compact ? "0.62rem" : "0.66rem",
            fontWeight: 600,
            color: isScrubbing ? "#4E7276" : "#64748B",
            cursor: disabled ? "not-allowed" : "ew-resize",
            userSelect: "none",
            touchAction: "none",
            flexShrink: 0,
          }}
        >
          {unit}
        </span>
      )}
    </div>
  );
}
