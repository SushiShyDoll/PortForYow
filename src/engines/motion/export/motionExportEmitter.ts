import { resolveMotionDependencies } from "@/domain/motion/dependencyGraph";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import { resolveCssEasing, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import {
  isSupportedProceduralEffect,
  serializeProceduralEffectSource,
  serializeProceduralMathKernelSource,
} from "@/engines/motion/procedural/proceduralRuntime";
import { serializeMotionCoreKernelSource } from "@/engines/motion/runtime/sharedMotionKernel";
import { buildSectionStaggerMap } from "@/features/editor/sectionManager";
import type { EditorDocumentSnapshot } from "@/types/editor";

function serializeProceduralFactoryForExport(effectId: string): string | null {
  return serializeProceduralEffectSource(effectId);
}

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
  const activeBindings = slice.bindings.filter((b) => {
    if (!(b.enabled || b.responsive?.mobile?.enabled === true)) return false;
    if (b.kind === "procedural") return isSupportedProceduralEffect(b.effectId);
    return true;
  });
  if (activeBindings.length === 0) return "";

  const usedProceduralIds = new Set<string>();
  for (const b of activeBindings) {
    if (b.kind === "procedural" && b.effectId && isSupportedProceduralEffect(b.effectId)) {
      usedProceduralIds.add(b.effectId);
    }
  }

  const graph = resolveMotionDependencies(activeBindings);
  const compactPayload = graph.orderedBindings.map((b, idx) => ({
    id: b.id,
    en: b.enabled,
    k: b.kind,
    tt: b.targetType,
    sc: b.sectionCategory || "",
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
    ...(b.kind === "procedural"
      ? {
          eid: b.effectId,
          seed: typeof b.effectSeed === "number" ? b.effectSeed : 42,
          ep: b.effectParams ?? {},
        }
      : {}),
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
  const staggerJson = serializeSafeInlineJson(buildSectionStaggerMap(snapshot.sections ?? []));
  const kernelExpr = serializeMotionCoreKernelSource();

  let proceduralBootstrapCode = `
    const procRender = () => {};
    const procComplete = () => {};
    const procUnmount = () => {};`;

  if (usedProceduralIds.size > 0) {
    const factoryEntries: string[] = [];
    for (const eid of usedProceduralIds) {
      const src = serializeProceduralFactoryForExport(eid);
      if (src) {
        factoryEntries.push(`${JSON.stringify(eid)}: (${src})(PM)`);
      }
    }
    proceduralBootstrapCode = `
    const PM = ${serializeProceduralMathKernelSource()};
    const PF_FACTORIES = { ${factoryEntries.join(", ")} };
    const procEntries = new Map();
    const procSavedPos = new Map();
    const procMetrics = (w, h) => {
      const cw = Math.max(1, Math.round(Number.isFinite(w) ? w : 1));
      const ch = Math.max(1, Math.round(Number.isFinite(h) ? h : 1));
      const maxDpr = isMobile ? 1.5 : 2;
      const maxPx = isMobile ? 900000 : 2400000;
      const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), maxDpr);
      const effDpr = Math.max(0.5, Math.min(dpr, Math.sqrt(maxPx / Math.max(1, cw * ch))));
      return { cssW: cw, cssH: ch, dpr: effDpr, pxW: Math.max(1, Math.round(cw * effDpr)), pxH: Math.max(1, Math.round(ch * effDpr)) };
    };
    const procReleasePos = (el) => {
      const s = procSavedPos.get(el);
      if (!s) return;
      s.c -= 1;
      if (s.c <= 0) { el.style.position = s.p; procSavedPos.delete(el); }
    };
    const procUnmount = (id) => {
      const en = procEntries.get(id);
      if (!en) return;
      procEntries.delete(id);
      try { if (en.ro) en.ro.disconnect(); } catch {}
      try { en.inst.destroy(); } catch {}
      try { en.canvas.width = 0; en.canvas.height = 0; en.canvas.remove(); } catch {}
      procReleasePos(en.el);
    };
    const procComplete = (id) => procUnmount(id);
    const procEvalProgress = (it, rawP) => {
      const fx = it.tr.find((t) => t.property === "effectProgress");
      if (fx && fx.keyframes && fx.keyframes.length) {
        const v = K.evalTrack(fx.keyframes, rawP, it.tim.ease);
        if (typeof v === "number" && Number.isFinite(v)) return Math.max(0, Math.min(1, v));
      }
      return Math.max(0, Math.min(1, K.evalEase(it.tim.ease, rawP)));
    };
    const procRender = (it, el, rawP) => {
      if (reduced && (it.rm === "disable" || it.rm === "instant")) return;
      const p = procEvalProgress(it, rawP);
      let en = procEntries.get(it.id);
      if (!en) {
        const fac = PF_FACTORIES[it.eid];
        if (!fac) { failOpen(it.id); return; }
        const r = el.getBoundingClientRect();
        const m = procMetrics(r.width || el.clientWidth || 320, r.height || el.clientHeight || 240);
        const canvas = document.createElement("canvas");
        canvas.className = "pf-motion-fx-canvas";
        canvas.setAttribute("aria-hidden", "true");
        canvas.setAttribute("data-pf-fx-binding", it.id);
        canvas.width = m.pxW;
        canvas.height = m.pxH;
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:30;display:block;";
        const ctx = canvas.getContext("2d");
        if (!ctx) { failOpen(it.id); return; }
        try {
          const mob = isMobile ? it.mob : null;
          const params = Object.assign({}, it.ep || {}, (mob && mob.effectParams) || {});
          const inst = fac.createInstance({ ctx, width: m.cssW, height: m.cssH, dpr: m.dpr, device: isMobile ? "mobile" : "desktop", seed: typeof it.seed === "number" ? it.seed : 42, params, reducedMotion: reduced });
          const exPos = procSavedPos.get(el);
          if (exPos) exPos.c += 1;
          else {
            const cp = getComputedStyle(el).position;
            if (!cp || cp === "static") { procSavedPos.set(el, { p: el.style.position || "", c: 1 }); el.style.position = "relative"; }
          }
          el.appendChild(canvas);
          en = { el, canvas, inst, ro: null, lastP: p };
          if (typeof ResizeObserver !== "undefined") {
            const ro = new ResizeObserver(() => {
              const live = procEntries.get(it.id);
              if (!live) return;
              const nr = el.getBoundingClientRect();
              if (!nr.width || !nr.height) return;
              const nm = procMetrics(nr.width, nr.height);
              if (live.canvas.width === nm.pxW && live.canvas.height === nm.pxH) return;
              try { live.canvas.width = nm.pxW; live.canvas.height = nm.pxH; live.inst.resize(nm.cssW, nm.cssH, nm.dpr); live.inst.render(live.lastP); }
              catch { procUnmount(it.id); failOpen(it.id); }
            });
            ro.observe(el);
            en.ro = ro;
          }
          procEntries.set(it.id, en);
        } catch {
          try { canvas.remove(); } catch {}
          procReleasePos(el);
          failOpen(it.id);
          return;
        }
      }
      en.lastP = p;
      const keepVis = it.trig.type === "loop" || it.tim.iter === "infinite";
      try {
        if (!keepVis && p >= 0.998) {
          if (en.canvas.style.visibility !== "hidden") { en.inst.render(1); en.canvas.style.visibility = "hidden"; }
        } else {
          if (en.canvas.style.visibility === "hidden") en.canvas.style.visibility = "visible";
          en.inst.render(p);
        }
      } catch { procUnmount(it.id); failOpen(it.id); }
    };`;
  }

  return `
  // 3. PortForYow Shared Motion Runtime (Single-Source Kernel, Channel-Composited & Reduced-Motion Safe)
  (() => {
    const MOTION_DATA = ${payloadJson};
    const STAGGER_MAP = ${staggerJson};
    if (!Array.isArray(MOTION_DATA) || MOTION_DATA.length === 0) return;
    const root = document.querySelector(".pf-canvas");
    if (!root) return;

    const K = ${kernelExpr};
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 768px)").matches;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia && window.matchMedia("(hover: none)").matches;
    let continuousPaused = false;
    const isClipProp = (p) => p === "clipInsetTop" || p === "clipInsetRight" || p === "clipInsetBottom" || p === "clipInsetLeft";
    const isEnabledNow = (it) => { const mob = isMobile ? it.mob : null; return mob && mob.enabled !== undefined ? !!mob.enabled : it.en !== false; };

    const savedMap = new Map();
    const runsByEl = new Map();
    const elById = new Map();
    const itemById = new Map();
    const staggerDelayById = new Map();
    const pendingSecReveals = new Set();
    const revealedSecs = new Set();
    const waitingBySec = new Map();
    const offscreen = new Set();
    let rafId = null;
${proceduralBootstrapCode}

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
      const cssRuns = [];
      for (const r of [...runs]) {
        if (r.it.k === "procedural") procRender(r.it, el, r.prog);
        else cssRuns.push(r);
      }
      if (cssRuns.length === 0) return;
      const kernelRuns = cssRuns.map((r) => ({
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
        let dirty = false;
        for (let i = runs.length - 1; i >= 0; i--) {
          const r = runs[i];
          if (r.done) continue;
          if (r.cont && (continuousPaused || off)) { if (r.pausedAt === null) r.pausedAt = now; continue; }
          if (r.pausedAt !== null) { r.t0 += now - r.pausedAt; r.pausedAt = null; }
          const res = K.resolveProgress(now - r.t0, r.dur, r.del, r.iter, r.dir);
          r.prog = res.progress;
          dirty = true;
          if (res.finished) { r.done = true; done.push(r.it); if (r.it.k === "procedural") { runs.splice(i, 1); procComplete(r.it.id); } else if (r.fill === "none" || r.fill === "backwards") runs.splice(i, 1); }
          else more = true;
        }
        if (dirty) renderEl(el);
        for (const d of done) { for (const cid of d.deps) startById(cid); }
      }
      if (more) sched();
    };

    const failOpen = (id) => {
      procUnmount(id);
      const it = itemById.get(id), el = elById.get(id);
      if (el) {
        const list = runsByEl.get(el);
        if (list) { const idx = list.findIndex((x) => x.it.id === id); if (idx >= 0) list.splice(idx, 1); }
        const s = savedMap.get(el);
        if (s) { try { if (!list || !list.length) K.restoreInlineStyles(el, s); else renderEl(el); } catch { K.restoreInlineStyles(el, s); } }
      }
      if (it && it.tt === "section") releaseSecChildren(it.tid);
      if (it) { for (const cid of it.deps) startById(cid); }
    };

    const applyPrePose = (id) => {
      const it = itemById.get(id), el = elById.get(id);
      if (!it || !el || !isEnabledNow(it)) return;
      try {
        if (it.tim.fill === "none" || it.tim.fill === "forwards") return;
        const mob = isMobile ? it.mob : null;
        const iter = (mob && mob.timing && mob.timing.iterations) || it.tim.iter;
        if (reduced && (it.rm === "disable" || it.rm === "instant" || iter === "infinite" || it.trig.type === "loop")) return;
        const initProg = (it.tim.dir === "reverse" || it.tim.dir === "alternate-reverse") ? 1 : 0;
        if (it.k === "procedural") {
          const r = el.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          if (r.height > 0 && r.top > vh * 1.5) return;
          procRender(it, el, initProg);
          return;
        }
        let intr = (mob && mob.intensityScale != null) ? mob.intensityScale : 1;
        let tracks = it.tr.filter((t) => !isClipProp(t.property));
        if (!tracks.some((t) => t.property === "opacity")) tracks = tracks.concat([{ property: "opacity", keyframes: [[0, 0, ""], [1, 100, ""]] }]);
        if (reduced) { intr = 0; tracks = [{ property: "opacity", keyframes: [[0, 0, ""], [1, 100, ""]] }]; }
        const hold = { it, tracks, t0: 0, dur: it.tim.dur, del: 0, iter: 1, dir: it.tim.dir, fill: it.tim.fill, int: intr, cont: false, pausedAt: 0, done: true, prog: (it.tim.dir === "reverse" || it.tim.dir === "alternate-reverse") ? 1 : 0 };
        ensureSaved(el);
        const list = runsByEl.get(el) || [];
        const ex = list.findIndex((x) => x.it.id === id);
        if (ex >= 0) list[ex] = hold; else list.push(hold);
        runsByEl.set(el, list);
        renderEl(el);
      } catch { failOpen(id); }
    };

    const releaseSecChildren = (secId) => {
      pendingSecReveals.delete(secId);
      revealedSecs.add(secId);
      const q = waitingBySec.get(secId);
      if (!q || !q.length) return;
      waitingBySec.delete(secId);
      for (const cid of q) startById(cid);
    };

    const startById = (id) => {
      const it = itemById.get(id), el = elById.get(id);
      if (!it || !el) return;
      try {
        const isSecEnt = it.tt === "section" && it.trig.type === "onEnterViewport";
        if (!isEnabledNow(it)) { if (isSecEnt) releaseSecChildren(it.tid); for (const cid of it.deps) startById(cid); return; }
        const mob = isMobile ? it.mob : null;
        let dur = (mob && mob.timing && mob.timing.durationMs) || it.tim.dur;
        let del = ((mob && mob.timing && mob.timing.delayMs != null) ? mob.timing.delayMs : it.tim.del) + (staggerDelayById.get(id) || 0);
        let iter = (mob && mob.timing && mob.timing.iterations) || it.tim.iter;
        let intr = (mob && mob.intensityScale != null) ? mob.intensityScale : 1;
        let tracks = it.tr;
        const cont = it.trig.type === "loop" || iter === "infinite";
        if (reduced) {
          if (it.rm === "disable" || cont || it.trig.type === "scrollProgress" || (it.k === "procedural" && it.rm === "instant")) { procUnmount(id); if (isSecEnt) releaseSecChildren(it.tid); for (const cid of it.deps) startById(cid); return; }
          if (it.k === "procedural") { dur = Math.min(260, dur); del = Math.min(120, del); iter = 1; intr = 0; }
          else if (it.rm === "instant") { dur = 1; del = 0; iter = 1; intr = 0; tracks = tracks.filter((t) => t.property === "opacity"); }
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
        if (isSecEnt) releaseSecChildren(it.tid);
        if (dur <= 1 && del === 0) { run.prog = 1; run.done = true; if (it.k === "procedural") { const ri = list.indexOf(run); if (ri >= 0) list.splice(ri, 1); procComplete(id); } else renderEl(el); for (const cid of it.deps) startById(cid); return; }
        renderEl(el);
        sched();
      } catch { failOpen(id); }
    };

    const stopById = (id) => {
      procUnmount(id);
      const el = elById.get(id); if (!el) return;
      const list = runsByEl.get(el); if (!list) return;
      const i = list.findIndex((x) => x.it.id === id);
      if (i >= 0) { list.splice(i, 1); renderEl(el); }
    };
    const reverseById = (id) => {
      const it = itemById.get(id), el = elById.get(id);
      if (!it || !el || reduced || it.k === "procedural") { stopById(id); return; }
      const list = runsByEl.get(el); if (!list) return;
      const i = list.findIndex((x) => x.it.id === id); if (i < 0) return;
      const r = list[i], cp = Math.max(0, Math.min(1, r.prog));
      if (cp <= 0.01) { stopById(id); return; }
      const rd = Math.max(60, Math.min(220, Math.round(r.dur * cp)));
      r.t0 = performance.now() - (1 - cp) * rd; r.dur = rd; r.del = 0; r.iter = 1; r.dir = "reverse"; r.fill = "none"; r.pausedAt = null; r.done = false; r.cont = false;
      sched();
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
    if (STAGGER_MAP && Object.keys(STAGGER_MAP).length > 0 && !reduced) {
      const domIdx = new Map();
      root.querySelectorAll("[data-el-id]").forEach((n, idx) => domIdx.set(n, idx));
      const bySec = new Map();
      for (const { it, el } of registered) {
        if (it.tt === "section") continue;
        const cont = it.trig.type === "loop" || it.tim.iter === "infinite";
        if (cont || (it.trig.type !== "onEnterViewport" && it.trig.type !== "onLoad")) continue;
        const secWrap = el.closest(".pf-section-wrap[data-sec-id]");
        const sid = secWrap ? secWrap.getAttribute("data-sec-id") : null;
        if (!sid || !STAGGER_MAP[sid] || !STAGGER_MAP[sid].enabled) continue;
        const arr = bySec.get(sid) || [];
        arr.push({ it, idx: domIdx.get(el) || 0 });
        bySec.set(sid, arr);
      }
      for (const [sid, arr] of bySec.entries()) {
        const iv = Math.min(600, Math.max(20, Math.round(STAGGER_MAP[sid].intervalMs || 90)));
        arr.sort((a, b) => a.idx - b.idx || a.it.ord - b.it.ord);
        const elStep = new Map();
        let step = 0;
        for (const x of arr) {
          if (!elStep.has(x.it.tid)) { elStep.set(x.it.tid, step); step++; }
          staggerDelayById.set(x.it.id, elStep.get(x.it.tid) * iv);
        }
      }
    }

    for (const { it } of registered) {
      if (it.tt === "section" && it.trig.type === "onEnterViewport" && isEnabledNow(it)) pendingSecReveals.add(it.tid);
    }

    for (const { it, el } of registered) {
      if (!isEnabledNow(it)) continue;
      const pSec = it.tt === "section" ? null : (el.closest(".pf-section-wrap[data-sec-id]")?.getAttribute("data-sec-id") || null);
      if (it.trig.type === "loop" || it.tim.iter === "infinite") { hasContinuous = true; loopEls.add(el); }
      if (it.trig.type === "onLoad" || it.trig.type === "loop") {
        if (it.trig.type === "onLoad" && pSec && pendingSecReveals.has(pSec) && !revealedSecs.has(pSec)) {
          applyPrePose(it.id);
          const q = waitingBySec.get(pSec) || []; q.push(it.id); waitingBySec.set(pSec, q);
        } else startById(it.id);
      }
      else if (it.trig.type === "scrollProgress") scrollItems.push({ it, el });
      else if (it.trig.type === "onEnterViewport" || it.trig.type === "onLeaveViewport") {
        if (it.trig.type === "onEnterViewport") applyPrePose(it.id);
        vpItems.push({ it, el, pSec });
      }
      else if (it.trig.type === "afterMotion") {
        const pid = it.trig.afterMotionId;
        if (!pid || !elById.has(pid)) {
          applyPrePose(it.id);
          vpItems.push({ it: Object.assign({}, it, { trig: { type: "onEnterViewport", threshold: 0.15, once: true } }), el, pSec });
        } else applyPrePose(it.id);
      }
      else if (it.trig.type === "onHover") {
        if (isTouch) {
          if (it.trig.touchFallback === "onEnterViewport") { applyPrePose(it.id); vpItems.push({ it: Object.assign({}, it, { trig: { type: "onEnterViewport", threshold: 0.15, once: true } }), el, pSec }); }
          else if (it.trig.touchFallback !== "none") { let on = false; el.addEventListener("click", () => { on = !on; if (on) startById(it.id); else reverseById(it.id); }); }
        } else {
          el.addEventListener("pointerenter", () => startById(it.id));
          el.addEventListener("pointerleave", () => reverseById(it.id));
        }
      } else if (it.trig.type === "onClick") el.addEventListener("click", () => startById(it.id));
      else if (it.trig.type === "onFocus") { el.addEventListener("focusin", () => startById(it.id)); el.addEventListener("focusout", () => reverseById(it.id)); }
    }

    if (typeof IntersectionObserver !== "undefined" && (vpItems.length > 0 || loopEls.size > 0)) {
      const seen = new Set();
      const inView = new Set();
      const checkVis = (top, bot, h, vh, req, ratio, visPx) => {
        const vp = visPx !== undefined ? visPx : Math.max(0, Math.min(bot, vh) - Math.max(top, 0));
        const inter = vp > 0;
        const r = ratio !== undefined ? ratio : (h > 0 ? vp / h : (inter ? 1 : 0));
        const maxR = h > 0 ? Math.min(1, vh / h) : 1;
        const effTh = Math.max(0.01, Math.min(req, maxR * 0.5, h > vh * 0.75 ? 0.05 : req));
        const minPx = Math.min(64, Math.max(8, h * req), vh * 0.12);
        return { inter, pass: inter && (r >= effTh || vp >= minPx), ratio: r };
      };
      const fireEnter = (v, r) => {
        if (v.it.trig.once !== false && seen.has(v.it.id)) return;
        if (v.it.trig.once === false && inView.has(v.it.id)) return;
        seen.add(v.it.id); inView.add(v.it.id);
        if (v.pSec && pendingSecReveals.has(v.pSec) && !revealedSecs.has(v.pSec)) {
          if (r >= 0.3) {
            const pv = vpItems.find((x) => x.it.tt === "section" && x.it.tid === v.pSec && x.it.trig.type === "onEnterViewport");
            if (pv && !seen.has(pv.it.id)) { seen.add(pv.it.id); startById(pv.it.id); } else releaseSecChildren(v.pSec);
            startById(v.it.id);
          } else { const q = waitingBySec.get(v.pSec) || []; if (!q.includes(v.it.id)) q.push(v.it.id); waitingBySec.set(v.pSec, q); }
        } else startById(v.it.id);
      };
      const reconcileVisible = () => {
        const vh = window.innerHeight || 800;
        const ord = [...vpItems].sort((a, b) => (a.it.tt === "section" ? 0 : 1) - (b.it.tt === "section" ? 0 : 1));
        for (const v of ord) {
          if (v.it.trig.type !== "onEnterViewport") continue;
          if (v.it.trig.once !== false && seen.has(v.it.id)) continue;
          const b = v.el.getBoundingClientRect();
          if (b.width === 0 && b.height === 0) continue;
          const req = typeof v.it.trig.threshold === "number" ? Math.min(0.95, Math.max(0.01, v.it.trig.threshold)) : 0.15;
          const res = checkVis(b.top, b.bottom, b.height, vh, req);
          if (res.pass) fireEnter(v, res.ratio);
          else if (!res.inter) inView.delete(v.it.id);
        }
      };
      const thSet = new Set([0, 0.01, 0.05, 0.15, 0.25, 0.5]);
      for (const v of vpItems) { if (typeof v.it.trig.threshold === "number") thSet.add(Math.min(0.95, Math.max(0.01, v.it.trig.threshold))); }
      const io = new IntersectionObserver((entries) => {
        const sorted = [...entries].sort((a, b) => (a.target.classList.contains("pf-section-wrap") ? 0 : 1) - (b.target.classList.contains("pf-section-wrap") ? 0 : 1));
        for (const en of sorted) {
          const t = en.target;
          const vh = (en.rootBounds && en.rootBounds.height) || window.innerHeight || 800;
          if (loopEls.has(t)) { if (en.isIntersecting) { offscreen.delete(t); sched(); } else offscreen.add(t); }
          for (const v of vpItems) {
            if (v.el !== t) continue;
            if (v.it.trig.type === "onEnterViewport") {
              if (!en.isIntersecting) { inView.delete(v.it.id); continue; }
              const req = typeof v.it.trig.threshold === "number" ? Math.min(0.95, Math.max(0.01, v.it.trig.threshold)) : 0.15;
              const b = en.boundingClientRect;
              const res = checkVis(b.top, b.bottom, b.height, vh, req, en.intersectionRatio, (en.intersectionRect && en.intersectionRect.height) || en.intersectionRatio * b.height);
              if (!res.pass) continue;
              fireEnter(v, res.ratio);
            } else if (v.it.trig.type === "onLeaveViewport" && !en.isIntersecting) {
              if (v.it.trig.once !== false && seen.has(v.it.id)) continue;
              seen.add(v.it.id); startById(v.it.id);
            }
          }
        }
      }, { threshold: Array.from(thSet).sort((a, b) => a - b) });
      const obs = new Set([...vpItems.map((v) => v.el), ...loopEls]);
      obs.forEach((el) => io.observe(el));
      reconcileVisible();
      let recRaf = null;
      const onRec = () => {
        if (vpItems.every((v) => v.it.trig.type !== "onEnterViewport" || (v.it.trig.once !== false && seen.has(v.it.id)))) {
          window.removeEventListener("scroll", onRec); window.removeEventListener("resize", onRec); return;
        }
        if (recRaf === null) recRaf = requestAnimationFrame(() => { recRaf = null; reconcileVisible(); });
      };
      window.addEventListener("scroll", onRec, { passive: true });
      window.addEventListener("resize", onRec, { passive: true });
    } else {
      for (const v of vpItems) if (v.it.trig.type === "onEnterViewport") startById(v.it.id);
    }

    if (scrollItems.length > 0 && !reduced) {
      let sRaf = null;
      const lastScrollP = new Map();
      const updateScroll = () => {
        sRaf = null;
        const vh = window.innerHeight || 800;
        for (const s of scrollItems) {
          const mob = isMobile ? s.it.mob : null;
          if (mob && mob.enabled === false) continue;
          const intr = (mob && mob.intensityScale != null) ? mob.intensityScale : 1;
          const r = s.el.getBoundingClientRect();
          if (s.it.k === "procedural" && r.height > 0 && r.top > vh * 1.5 && !lastScrollP.has(s.it.id)) continue;
          const rng = Array.isArray(s.it.trig.scrollRange) ? s.it.trig.scrollRange : [0.05, 0.72];
          const p = (s.it.tt === "section" && s.it.sc === "transition")
            ? K.clamp01(((vh * (1 - rng[0])) - r.top) / Math.max(1, vh * (rng[1] - rng[0])))
            : K.computeScrollProgress(r.top, r.height, vh, rng[0], rng[1]);
          const dp = s.it.tim.dir === "reverse" ? 1 - p : p;
          const prev = lastScrollP.get(s.it.id);
          if (prev !== undefined && Math.abs(dp - prev) < 1e-4) continue;
          lastScrollP.set(s.it.id, dp);
          ensureSaved(s.el);
          const list = runsByEl.get(s.el) || [];
          const ex = list.findIndex((x) => x.it.id === s.it.id);
          const run = { it: s.it, tracks: s.it.tr, t0: 0, dur: s.it.tim.dur, del: 0, iter: 1, dir: s.it.tim.dir, fill: "both", int: intr, cont: false, pausedAt: 0, done: true, prog: dp };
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
