import { resolveMotionDependencies } from "@/domain/motion/dependencyGraph";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import { resolveCssEasing, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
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
 * Standalone HTML and Offline ZIP exports (Amendment 4 & 7).
 *
 * - Emits 0 bytes when the portfolio has zero active motion bindings.
 * - Preserves base CSS `transform` (`x`, `y`, `rot`, `flipX`, `flipY`) via CSS
 *   Individual Transform Properties (`translate`, `scale`, `rotate`).
 * - Resolves multi-track / multi-binding channel composition identically to Studio Preview.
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
        p: t.property,
        k: t.keyframes.map((kf) => [
          kf.offset,
          kf.value,
          kf.easing ? resolveCssEasing(kf.easing) : "",
        ]),
      })),
  }));

  const payloadJson = serializeSafeInlineJson(compactPayload);

  return `
  // 3. PortForYow Shared Motion Runtime (Channel-Composited, Reduced-Motion & Export Safe)
  (() => {
    const MOTION_DATA = ${payloadJson};
    if (!Array.isArray(MOTION_DATA) || MOTION_DATA.length === 0) return;
    const root = document.querySelector(".pf-canvas");
    if (!root) return;

    const TIERS = { onHover:400, onClick:400, onFocus:400, onLoad:300, onEnterViewport:300, onLeaveViewport:300, afterMotion:300, manual:300, scrollProgress:200, loop:100 };
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia && window.matchMedia("(hover: none)").matches;
    let continuousPaused = false;

    const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n);
    const bezier = (t, x1, y1, x2, y2) => {
      if (t <= 0) return 0; if (t >= 1) return 1;
      const sx = (u) => ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
      const dx = (u) => (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;
      const sy = (u) => ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;
      let u = t;
      for (let i = 0; i < 6; i++) {
        const e = sx(u) - t, d = dx(u);
        if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
        u = clamp01(u - e / d);
      }
      return sy(u);
    };
    const evalEase = (css, tRaw) => {
      const t = clamp01(tRaw);
      if (!css || css === "linear") return t;
      if (css === "ease") return bezier(t, 0.25, 0.1, 0.25, 1);
      if (css === "ease-in") return bezier(t, 0.42, 0, 1, 1);
      if (css === "ease-out") return bezier(t, 0, 0, 0.58, 1);
      if (css === "ease-in-out") return bezier(t, 0.42, 0, 0.58, 1);
      const m = css.match(/cubic-bezier\\(\\s*(-?[\\d.]+)\\s*,\\s*(-?[\\d.]+)\\s*,\\s*(-?[\\d.]+)\\s*,\\s*(-?[\\d.]+)\\s*\\)/);
      if (m) return bezier(t, +m[1], +m[2], +m[3], +m[4]);
      const st = css.match(/steps\\(\\s*(\\d+)/);
      if (st) { const c = Math.max(1, +st[1]); return Math.min(1, Math.floor(t * c) / c); }
      return t;
    };
    const evalTrack = (tr, p, defEase) => {
      const k = tr.k;
      if (!k || k.length === 0) return undefined;
      if (p <= k[0][0]) return k[0][1];
      if (p >= k[k.length - 1][0]) return k[k.length - 1][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (p >= k[i][0] && p <= k[i + 1][0]) {
          const span = k[i + 1][0] - k[i][0];
          if (span <= 1e-6) return k[i + 1][1];
          const et = evalEase(k[i][2] || defEase, (p - k[i][0]) / span);
          if (typeof k[i][1] === "number" && typeof k[i + 1][1] === "number") {
            return +(k[i][1] + (k[i + 1][1] - k[i][1]) * et).toFixed(4);
          }
          return et < 0.5 ? k[i][1] : k[i + 1][1];
        }
      }
      return k[k.length - 1][1];
    };

    const savedMap = new Map();
    const runsByEl = new Map();
    const elById = new Map();
    const itemById = new Map();
    const offscreen = new Set();
    let rafId = null;

    const ensureSaved = (el) => {
      let s = savedMap.get(el);
      if (!s) {
        s = {
          translate: el.style.translate || "", scale: el.style.scale || "", rotate: el.style.rotate || "",
          opacity: el.style.opacity || "", filter: el.style.filter || "", borderRadius: el.style.borderRadius || "",
          clipPath: el.style.clipPath || "", color: el.style.color || "", backgroundColor: el.style.backgroundColor || "",
          transformOrigin: el.style.transformOrigin || "", hadClip: Boolean(el.style.clipPath)
        };
        savedMap.set(el, s);
      }
      return s;
    };

    const renderEl = (el) => {
      const s = savedMap.get(el);
      if (!s) return;
      const runs = (runsByEl.get(el) || []).slice().sort((a, b) =>
        ((TIERS[a.it.trig.type] || 200) * 10000 + a.it.pri * 100 + a.it.ord) -
        ((TIERS[b.it.trig.type] || 200) * 10000 + b.it.pri * 100 + b.it.ord)
      );
      const vals = {};
      let ori = "";
      for (const r of runs) {
        if (r.it.tim.ori) ori = r.it.tim.ori;
        for (const tr of r.tracks) {
          let v = evalTrack(tr, r.prog, r.it.tim.ease);
          if (v === undefined) continue;
          if (typeof v === "number" && r.int !== 1) {
            if (tr.p === "x" || tr.p === "y" || tr.p === "rotate" || tr.p === "blur") v = +(v * r.int).toFixed(4);
            else if (tr.p === "scaleX" || tr.p === "scaleY") v = +(1 + (v - 1) * r.int).toFixed(4);
          }
          vals[tr.p] = v;
        }
      }
      el.style.translate = (vals.x !== undefined || vals.y !== undefined) ? (vals.x || 0) + "px " + (vals.y || 0) + "px" : s.translate;
      el.style.scale = (vals.scaleX !== undefined || vals.scaleY !== undefined) ? (vals.scaleX !== undefined ? vals.scaleX : 1) + " " + (vals.scaleY !== undefined ? vals.scaleY : 1) : s.scale;
      el.style.rotate = vals.rotate !== undefined ? vals.rotate + "deg" : s.rotate;
      el.style.opacity = vals.opacity !== undefined ? String(+(Math.max(0, Math.min(100, vals.opacity)) / 100).toFixed(4)) : s.opacity;
      el.style.filter = vals.blur !== undefined ? (vals.blur > 0.01 ? "blur(" + vals.blur + "px)" : "none") : s.filter;
      el.style.borderRadius = vals.radius !== undefined ? Math.max(0, vals.radius) + "px" : s.borderRadius;
      if (!s.hadClip && (vals.clipInsetTop !== undefined || vals.clipInsetRight !== undefined || vals.clipInsetBottom !== undefined || vals.clipInsetLeft !== undefined)) {
        el.style.clipPath = "inset(" + (vals.clipInsetTop || 0) + "% " + (vals.clipInsetRight || 0) + "% " + (vals.clipInsetBottom || 0) + "% " + (vals.clipInsetLeft || 0) + "%)";
      } else if (!s.hadClip) {
        el.style.clipPath = "";
      }
      el.style.color = typeof vals.color === "string" ? vals.color : s.color;
      el.style.backgroundColor = typeof vals.bgColor === "string" ? vals.bgColor : s.backgroundColor;
      el.style.transformOrigin = ori || s.transformOrigin;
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
          const ae = now - r.t0 - r.del;
          if (ae < 0) { r.prog = (r.dir === "reverse" || r.dir === "alternate-reverse") ? 1 : 0; more = true; continue; }
          const cyc = ae / Math.max(1, r.dur);
          const maxI = r.iter === "infinite" ? Infinity : Math.max(1, r.iter);
          const fin = cyc >= maxI;
          const idx = fin ? Math.max(0, Math.ceil(maxI) - 1) : Math.floor(cyc);
          let f = fin ? 1 : cyc - Math.floor(cyc);
          if (r.dir === "reverse" || (r.dir === "alternate" && idx % 2 === 1) || (r.dir === "alternate-reverse" && idx % 2 === 0)) f = 1 - f;
          r.prog = clamp01(f);
          if (fin) { r.done = true; done.push(r.it); if (r.fill === "none" || r.fill === "backwards") runs.splice(i, 1); }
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
        if (it.rm === "instant") { dur = 1; del = 0; iter = 1; intr = 0; tracks = tracks.filter((t) => t.p === "opacity"); }
        else { dur = Math.min(180, dur); del = Math.min(120, del); iter = 1; intr = 0; tracks = [{ p: "opacity", k: [[0, 0, ""], [1, 100, ""]] }]; }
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

    // Accessible Pause/Resume Motion control when continuous loops exist & reduced-motion is not active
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
