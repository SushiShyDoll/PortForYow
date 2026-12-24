(() => {
  /* ==========================================================================
     MEYU — Official PortForYow Mascot Component & Asset Registry
     Derived from "Me and You". Single source of truth for all Meyu artwork
     stored in assets/Meyu/.
     ========================================================================== */

  const BASE_DIR = "assets/Meyu";

  /**
   * Authoritative manifest of verified illustrations in assets/Meyu/.
   * All files are transparent 2048x2048 PNGs (1:1 aspect ratio).
   */
  const POSES = Object.freeze({
    welcome: Object.freeze({
      id: "welcome",
      file: "Meyu_welcome.png",
      src: `${BASE_DIR}/Meyu_welcome.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu welcoming you to PortForYow with an open gesture and warm smile",
    }),
    presenting: Object.freeze({
      id: "presenting",
      file: "Meyu_presenting.png",
      src: `${BASE_DIR}/Meyu_presenting.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu presenting portfolio options with a confident smile",
    }),
    working: Object.freeze({
      id: "working",
      file: "Meyu_working.png",
      src: `${BASE_DIR}/Meyu_working.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu sitting with a tablet and stylus, working alongside you on your portfolio",
    }),
    encouraging: Object.freeze({
      id: "encouraging",
      file: "Meyu_encouraging.png",
      src: `${BASE_DIR}/Meyu_encouraging.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu cheering you on with an encouraging smile",
    }),
    celebrating: Object.freeze({
      id: "celebrating",
      file: "Meyu_celebrating.png",
      src: `${BASE_DIR}/Meyu_celebrating.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu happily celebrating your portfolio milestone",
    }),
    thinking: Object.freeze({
      id: "thinking",
      file: "Meyu_thinking.png",
      src: `${BASE_DIR}/Meyu_thinking.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu thoughtfully resting her chin on her hand while working on ideas",
    }),
    confused: Object.freeze({
      id: "confused",
      file: "Meyu_confused.png",
      src: `${BASE_DIR}/Meyu_confused.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu looking gently puzzled while helping resolve an issue",
    }),
    sleeping: Object.freeze({
      id: "sleeping",
      file: "Meyu_sleeping.png",
      src: `${BASE_DIR}/Meyu_sleeping.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu resting peacefully while waiting for you to start",
    }),
    default: Object.freeze({
      id: "default",
      file: "Meyu_default.png",
      src: `${BASE_DIR}/Meyu_default.png`,
      width: 2048,
      height: 2048,
      opaque: false,
      alt: "Meyu serving a sizzling dish with the caption Let Us Cook",
    }),
  });

  const FALLBACK_POSE = "welcome";

  function normalizeSize(val) {
    if (val === null || val === undefined || val === "") return "";
    const trimmed = String(val).trim();
    return /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  }

  function resolvePose(poseName) {
    if (poseName && Object.prototype.hasOwnProperty.call(POSES, poseName)) {
      return POSES[poseName];
    }
    return POSES[FALLBACK_POSE];
  }

  function preload(poseList = Object.keys(POSES)) {
    poseList.forEach((key) => {
      const entry = POSES[key];
      if (!entry || entry.opaque) return;
      const img = new Image();
      img.decoding = "async";
      img.src = entry.src;
    });
  }

  /**
   * Reusable Web Component: <meyu-mascot>
   *
   * Supported attributes:
   * - pose: welcome | presenting | working | encouraging | celebrating | thinking | confused | sleeping | default
   * - width / height / max-width / max-height: CSS length or plain pixel number
   * - fit: contain (default) | scale-down
   * - align: left | center | right
   * - valign: top | center | bottom
   * - position: inline (default) | block | corner-br | corner-bl
   * - animation: none (default) | float | breathe | nod | celebrate | tilt | pop
   * - shadow: none (default) | soft | subtle | dark
   * - alt: custom accessible alt text
   * - decorative: boolean attribute (marks artwork aria-hidden with empty alt)
   * - loading: lazy (default) | eager
   */
  class MeyuMascotElement extends HTMLElement {
    static get observedAttributes() {
      return [
        "pose",
        "width",
        "height",
        "max-width",
        "max-height",
        "fit",
        "alt",
        "decorative",
        "loading",
      ];
    }

    constructor() {
      super();
      this._img = null;
      this._currentPose = null;
      this._swapTimer = null;
    }

    connectedCallback() {
      this._ensureImg();
      this._syncLayout();
      this._syncPose(false);
    }

    disconnectedCallback() {
      if (this._swapTimer) {
        window.clearTimeout(this._swapTimer);
        this._swapTimer = null;
      }
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (oldVal === newVal || !this.isConnected) return;
      this._ensureImg();
      if (name === "pose") {
        this._syncPose(true);
      } else if (name === "alt" || name === "decorative" || name === "loading") {
        this._syncA11yAndLoading();
      } else {
        this._syncLayout();
      }
    }

    get pose() {
      return this.getAttribute("pose") || FALLBACK_POSE;
    }

    set pose(value) {
      if (value) this.setAttribute("pose", value);
      else this.removeAttribute("pose");
    }

    setPose(poseName, options = {}) {
      const target = resolvePose(poseName).id;
      if (options.animation !== undefined) {
        if (options.animation && options.animation !== "none") {
          this.setAttribute("animation", options.animation);
        } else {
          this.removeAttribute("animation");
        }
      }
      if (options.alt !== undefined) {
        this.setAttribute("alt", options.alt);
      }
      this.setAttribute("pose", target);
      return this;
    }

    _ensureImg() {
      if (this._img) return;
      let img = this.querySelector("img.meyu-mascot-img");
      if (!img) {
        img = document.createElement("img");
        img.className = "meyu-mascot-img";
        img.decoding = "async";
        img.draggable = false;
        this.appendChild(img);
      }
      this._img = img;
    }

    _syncLayout() {
      const w = normalizeSize(this.getAttribute("width"));
      const h = normalizeSize(this.getAttribute("height"));
      const mw = normalizeSize(this.getAttribute("max-width"));
      const mh = normalizeSize(this.getAttribute("max-height"));
      const fit = this.getAttribute("fit");

      if (w) this.style.setProperty("--meyu-width", w);
      else this.style.removeProperty("--meyu-width");

      if (h) this.style.setProperty("--meyu-height", h);
      else this.style.removeProperty("--meyu-height");

      if (mw) this.style.setProperty("--meyu-max-width", mw);
      else this.style.removeProperty("--meyu-max-width");

      if (mh) this.style.setProperty("--meyu-max-height", mh);
      else this.style.removeProperty("--meyu-max-height");

      if (fit === "contain" || fit === "scale-down") {
        this.style.setProperty("--meyu-fit", fit);
      } else {
        this.style.removeProperty("--meyu-fit");
      }
    }

    _syncA11yAndLoading() {
      if (!this._img) return;
      const entry = resolvePose(this.getAttribute("pose"));
      const decorative = this.hasAttribute("decorative");
      const customAlt = this.getAttribute("alt");

      this._img.loading = this.getAttribute("loading") === "eager" ? "eager" : "lazy";
      this._img.width = entry.width;
      this._img.height = entry.height;

      if (decorative) {
        this._img.alt = "";
        this.setAttribute("aria-hidden", "true");
      } else {
        this._img.alt = customAlt !== null ? customAlt : entry.alt;
        this.removeAttribute("aria-hidden");
      }
    }

    _syncPose(animateSwap) {
      if (!this._img) return;
      const entry = resolvePose(this.getAttribute("pose"));
      this.dataset.resolvedPose = entry.id;
      this.dataset.opaque = String(entry.opaque);

      if (this._currentPose === entry.id && this._img.getAttribute("src") === entry.src) {
        this._syncA11yAndLoading();
        return;
      }

      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const shouldTransition = animateSwap && this._currentPose !== null && !reducedMotion;

      this._currentPose = entry.id;
      this._syncA11yAndLoading();

      if (shouldTransition) {
        this.classList.add("is-swapping");
        if (this._swapTimer) window.clearTimeout(this._swapTimer);
        this._img.src = entry.src;
        this._swapTimer = window.setTimeout(() => {
          this.classList.remove("is-swapping");
          this._swapTimer = null;
        }, 120);
      } else {
        this._img.src = entry.src;
      }
    }
  }

  if (!customElements.get("meyu-mascot")) {
    customElements.define("meyu-mascot", MeyuMascotElement);
  }

  /**
   * Programmatic factory for creating <meyu-mascot> instances in JS.
   */
  function create(options = {}) {
    const el = document.createElement("meyu-mascot");
    const attrs = {
      pose: options.pose || FALLBACK_POSE,
      width: options.width,
      height: options.height,
      "max-width": options.maxWidth,
      "max-height": options.maxHeight,
      fit: options.fit,
      align: options.align,
      valign: options.valign,
      position: options.position,
      animation: options.animation,
      shadow: options.shadow,
      alt: options.alt,
      loading: options.loading,
    };

    Object.entries(attrs).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        el.setAttribute(k, String(v));
      }
    });

    if (options.decorative) el.setAttribute("decorative", "");
    if (options.className) el.className = options.className;
    if (options.id) el.id = options.id;
    return el;
  }

  window.MeyuMascot = Object.freeze({
    BASE_DIR,
    POSES,
    FALLBACK_POSE,
    resolvePose,
    preload,
    create,
  });
})();
