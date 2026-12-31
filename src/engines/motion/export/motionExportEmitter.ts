import { resolveMotionDependencies } from "@/domain/motion/dependencyGraph";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import { resolveCssEasing, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import { serializeMotionCoreKernelSource } from "@/engines/motion/runtime/sharedMotionKernel";
import type { EditorDocumentSnapshot } from "@/types/editor";

function serializeSafeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Emits a self-contained, zero-dependency vanilla JS motion runtime for
 * Standalone HTML and Offline ZIP exports (Amendments 4 & 7).
 *
 * Runtime Sharing Architecture:
 * - Embeds `serializeMotionCoreKernelSource()` — the EXACT same `createMotionCoreKernel()`
 *   implementation executed by Studio Preview (`motionRuntime.ts`) — so easing curves,
 *   keyframe interpolation, direction/iteration math, channel composition, conflict resolution,
 *   and CSS Individual Transform Property writes can never diverge between Preview and Export.
 * - Emits 0 bytes when the portfolio has zero active motion bindings.
 * - Enforces `prefers-reduced-motion: reduce`, off-screen loop pausing, touch fallbacks,
 *   and an accessible Pause Motion toggle whenever continuous loops exist.
 */
export function buildMotionExportJs(snapshot: EditorDocumentSnapshot): string {
  const merged = mergeLegacyAnimationsWithMotionSlice(
    snapshot.motions,
    snapshot.elementOverrides,
    "desktop"
  );
  const { slice } = sanitizeMotionDocumentSlice({ version: 1, bindings: merged });
  const activeBindings = slice.bindings.filter((b) => b.enabled && b.kind !== "procedural");
  if (activeBindings.length === 0) return "";

  const graph = resolveMotionDependencies(activeBindings);
  const compactPayload = graph.orderedBindings.map((b, idx) => ({
    id: b.id,
    tt: b.targetType,
    tid: b.targetId,
    pri: b.priority,
    ord: idx,
    trig: graph.effectiveTriggerById[b.id] ?? b.trigger,
    deps: graph.dependentsById[b.id] ?? [],
    tim: {
      dur: b.timing.durationMs,
      del: b.timing.delayMs,
      ease: resolveCssEasing(b.timing.easing),
      dir: b.timing.direction,
      iter: b.timing.iterations,
      fill: b.timing.fillMode,
      ori: b.timing.transformOrigin || "",
    },
    rm: b.reducedMotion,
    mob: b.responsive?.mobile ?? null,
    tr: b.tracks
      .filter((t) => t.enabled !== false)
      .map((t) => ({
        property: t.property,
        keyframes: t.keyframes.map((kf) => [
          kf.offset,
          kf.value,
          kf.easing ? resolveCssEasing(kf.easing) : "",
        ]),
      })),
  }));

  const payloadJson = serializeSafeInlineJson(compactPayload);
  const kernelExpr = serializeMotionCoreKernelSource();

  return `
  // 3. PortForYow Shared Motion Runtime (Single-Source Kernel, Channel-Composited & Reduced-Motion Safe)
  (() => {
    const MOTION_DATA = ${payloadJson};
    if (!Array.isArray(MOTION_DATA) || MOTION_DATA.length === 0) return;
    const root = document.querySelector(".pf-canvas");
    if (!root) return;

    const K = ${kernelExpr};
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia && window.matchMedia("(hover: none)").matches;
    let continuousPaused = false;

    const savedMap = new Map();
    const runsByEl = new Map();
    const elById = new Map();
    const itemById = new Map();
    const offscreen = new Set();
    let rafId = null;

    const ensureSaved = (el) => {
      let s = savedMap.get(el);
      if (!s) {
        s = K.captureInlineStyles(el);
        savedMap.set(el, s);
      }
      return s;
    };

    const renderEl = (el) => {
      const s = savedMap.get(el);
      if (!s) return;
      const runs = runsByEl.get(el);
      if (!runs || runs.length === 0) {
        K.restoreInlineStyles(el, s);
        return;
      }
      const kernelRuns = runs.map((r) => ({
        bindingId: r.it.id,
        triggerType: r.it.trig.type,
        priority: r.it.pri,
        orderIndex: r.it.ord,
        progress: r.prog,
        defaultEasingCss: r.it.tim.ease,
        intensityScale: r.int,
        transformOrigin: r.it.tim.ori || undefined,
        tracks: r.tracks,
      }));
      const composed = K.composeRuns(kernelRuns);
      K.applyComposedStyles(el, composed, s);
    };

    const sched = () => { if (rafId === null) rafId = requestAnimationFrame(tick); };
    const tick = (now) => {
      rafId = null;
      let more = false;
      for (const [el, runs] of runsByEl.entries()) {
        const off = offscreen.has(el);
        const done = [];
        for (let i = runs.length - 1; i >= 0; i--) {
          const r = runs[i];
          if (r.done) continue;
          if (r.cont && (continuousPaused || off)) { if (r.pausedAt === null) r.pausedAt = now; continue; }
          if (r.pausedAt !== null) { r.t0 += now - r.pausedAt; r.pausedAt = null; }
          const res = K.resolveProgress(now - r.t0, r.dur, r.del, r.iter, r.dir);
          r.prog = res.progress;
          if (res.finished) { r.done = true; done.push(r.it); if (r.fill === "none" || r.fill === "backwards") runs.splice(i, 1); }
          else more = true;
        }
        renderEl(el);
        for (const d of done) { for (const cid of d.deps) startById(cid); }
      }
      if (more) sched();
    };

    const startById = (id) => {
      const it = itemById.get(id), el = elById.get(id);
      if (!it || !el) return;
      const mob = isMobile ? it.mob : null;
      if (mob && mob.enabled === false) { for (const cid of it.deps) startById(cid); return; }
      let dur = (mob && mob.timing && mob.timing.durationMs) || it.tim.dur;
      let del = (mob && mob.timing && mob.timing.delayMs != null) ? mob.timing.delayMs : it.tim.del;
      let iter = (mob && mob.timing && mob.timing.iterations) || it.tim.iter;
      let intr = (mob && mob.intensityScale != null) ? mob.intensityScale : 1;
      let tracks = it.tr;
      const cont = it.trig.type === "loop" || iter === "infinite";
      if (reduced) {
        if (it.rm === "disable" || cont || it.trig.type === "scrollProgress") { for (const cid of it.deps) startById(cid); return; }
        if (it.rm === "instant") { dur = 1; del = 0; iter = 1; intr = 0; tracks = tracks.filter((t) => t.property === "opacity"); }
        else { dur = Math.min(180, dur); del = Math.min(120, del); iter = 1; intr = 0; tracks = [{ property: "opacity", keyframes: [[0, 0, ""], [1, 100, ""]] }]; }
      }
      const now = performance.now();
      const run = { it, tracks, t0: now, dur, del, iter, dir: it.tim.dir, fill: it.tim.fill, int: intr, cont, pausedAt: cont && continuousPaused ? now : null, done: false, prog: (it.tim.dir === "reverse" || it.tim.dir === "alternate-reverse") ? 1 : 0 };
      ensureSaved(el);
      const list = runsByEl.get(el) || [];
      const ex = list.findIndex((x) => x.it.id === id);
      if (ex >= 0) list.splice(ex, 1);
      list.push(run);
      runsByEl.set(el, list);
      if (dur <= 1 && del === 0) { run.prog = 1; run.done = true; renderEl(el); for (const cid of it.deps) startById(cid); return; }
      renderEl(el);
      sched();
    };

    const stopById = (id) => {
      const el = elById.get(id); if (!el) return;
      const list = runsByEl.get(el); if (!list) return;
      const i = list.findIndex((x) => x.it.id === id);
      if (i >= 0) { list.splice(i, 1); renderEl(el); }
    };

    const vpItems = [];
    const scrollItems = [];
    const loopEls = new Set();
    let hasContinuous = false;

    const esc = (s) => (typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(s) : String(s).replace(/["\\\\]/g, "\\\\$&"));
    const registered = [];
    for (const it of MOTION_DATA) {
      const sel = it.tt === "section" ? '.pf-section-wrap[data-sec-id="' + esc(it.tid) + '"]' : '[data-el-id="' + esc(it.tid) + '"]';
      const el = root.querySelector(sel);
      if (!el) continue;
      itemById.set(it.id, it);
      elById.set(it.id, el);
      ensureSaved(el);
      registered.push({ it, el });
    }
    for (const { it, el } of registered) {
      if (it.trig.type === "loop" || it.tim.iter === "infinite") { hasContinuous = true; loopEls.add(el); }
      if (it.trig.type === "onLoad" || it.trig.type === "loop") startById(it.id);
      else if (it.trig.type === "scrollProgress") scrollItems.push({ it, el });
      else if (it.trig.type === "onEnterViewport" || it.trig.type === "onLeaveViewport") vpItems.push({ it, el });
      else if (it.trig.type === "onHover") {
        if (isTouch) {
          if (it.trig.touchFallback === "onEnterViewport") vpItems.push({ it: Object.assign({}, it, { trig: { type: "onEnterViewport", once: true } }), el });
          else if (it.trig.touchFallback !== "none") { let on = false; el.addEventListener("click", () => { on = !on; if (on) startById(it.id); else stopById(it.id); }); }
        } else {
          el.addEventListener("pointerenter", () => startById(it.id));
          el.addEventListener("pointerleave", () => stopById(it.id));
        }
      } else if (it.trig.type === "onClick") el.addEventListener("click", () => startById(it.id));
      else if (it.trig.type === "onFocus") { el.addEventListener("focusin", () => startById(it.id)); el.addEventListener("focusout", () => stopById(it.id)); }
    }

    if (typeof IntersectionObserver !== "undefined" && (vpItems.length > 0 || loopEls.size > 0)) {
      const seen = new Set();
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          const t = en.target;
          if (loopEls.has(t)) { if (en.isIntersecting) { offscreen.delete(t); sched(); } else offscreen.add(t); }
          for (const v of vpItems) {
            if (v.el !== t) continue;
            if (v.it.trig.type === "onEnterViewport" && en.isIntersecting) {
              if (v.it.trig.once !== false && seen.has(v.it.id)) continue;
              seen.add(v.it.id); startById(v.it.id);
            } else if (v.it.trig.type === "onLeaveViewport" && !en.isIntersecting) {
              if (v.it.trig.once !== false && seen.has(v.it.id)) continue;
              seen.add(v.it.id); startById(v.it.id);
            }
          }
        }
      }, { threshold: [0, 0.15, 0.35] });
      const obs = new Set([...vpItems.map((v) => v.el), ...loopEls]);
      obs.forEach((el) => io.observe(el));
    } else {
      for (const v of vpItems) if (v.it.trig.type === "onEnterViewport") startById(v.it.id);
    }

    if (scrollItems.length > 0 && !reduced) {
      let sRaf = null;
      const updateScroll = () => {
        sRaf = null;
        const vh = window.innerHeight || 800;
        for (const s of scrollItems) {
          const mob = isMobile ? s.it.mob : null;
          if (mob && mob.enabled === false) continue;
          const intr = (mob && mob.intensityScale != null) ? mob.intensityScale : 1;
          const r = s.el.getBoundingClientRect();
          const rng = Array.isArray(s.it.trig.scrollRange) ? s.it.trig.scrollRange : [0.1, 0.85];
          const p = K.computeScrollProgress(r.top, r.height, vh, rng[0], rng[1]);
          ensureSaved(s.el);
          const list = runsByEl.get(s.el) || [];
          const ex = list.findIndex((x) => x.it.id === s.it.id);
          const run = { it: s.it, tracks: s.it.tr, t0: 0, dur: s.it.tim.dur, del: 0, iter: 1, dir: s.it.tim.dir, fill: "both", int: intr, cont: false, pausedAt: 0, done: true, prog: s.it.tim.dir === "reverse" ? 1 - p : p };
          if (ex >= 0) list[ex] = run; else list.push(run);
          runsByEl.set(s.el, list);
          renderEl(s.el);
        }
      };
      const onScroll = () => { if (sRaf === null) sRaf = requestAnimationFrame(updateScroll); };
      updateScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
    }

    if (hasContinuous && !reduced) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Pause Motion";
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("data-pf-motion-toggle", "true");
      btn.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:900;padding:6px 11px;border-radius:999px;border:1px solid rgba(128,128,128,0.35);background:rgba(17,17,17,0.82);color:#fff;font:600 11px/1 system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(6px)";
      btn.addEventListener("click", () => {
        continuousPaused = !continuousPaused;
        btn.setAttribute("aria-pressed", String(continuousPaused));
        btn.textContent = continuousPaused ? "Resume Motion" : "Pause Motion";
        if (!continuousPaused) sched();
      });
      document.body.appendChild(btn);
    }
  })();`;
}
