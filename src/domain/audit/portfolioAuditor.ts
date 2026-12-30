import { sanitizeDomId } from "@/domain/security/sanitizers";
import { isHexDark } from "@/features/editor/themeUtils";
import type { EditorDocumentSnapshot } from "@/types/editor";

export type AuditSeverity = "error" | "warning" | "manual_review";

export type AuditCategory =
  | "accessibility"
  | "links"
  | "media"
  | "performance"
  | "structure";

export interface AuditFinding {
  id: string;
  severity: AuditSeverity;
  category: AuditCategory;
  title: string;
  detail: string;
  targetId?: string;
}

export interface PortfolioAuditReport {
  score: number;
  errors: AuditFinding[];
  warnings: AuditFinding[];
  manualReview: AuditFinding[];
  allFindings: AuditFinding[];
  metrics: {
    sectionCount: number;
    freeElementCount: number;
    estimatedSnapshotBytes: number;
    base64ImageCount: number;
    externalLinkCount: number;
    internalAnchorCount: number;
    themeContrastRatio: number | null;
  };
}

function parseHexColor(raw: unknown): [number, number, number] | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (range 1.0 .. 21.0).
 */
export function computeHexContrastRatio(fgHex: unknown, bgHex: unknown): number | null {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

const HERO_SECTION_TYPES = new Set([
  "hero",
  "zen-hero",
  "terminal-hero",
  "brutal-hero",
  "broadsheet-hero",
  "deck-hero",
  "dual-hero",
  "bento",
  "cyber-hero",
  "polaroid-board",
  "os-desktop",
  "blank-hero",
]);

const CONTACT_TARGET_TYPES = new Set(["contact", "statement-footer", "blank-footer"]);

/**
 * Pure, deterministic, client-side portfolio auditor ($0 API cost).
 * Strictly separates confirmed errors, actionable warnings, and items requiring manual review
 * (never claims external URLs are broken without live verification).
 */
export function auditPortfolioSnapshot(snapshot: EditorDocumentSnapshot): PortfolioAuditReport {
  const findings: AuditFinding[] = [];
  const push = (f: AuditFinding) => findings.push(f);

  const sections = snapshot.sections || [];
  const freeElements = snapshot.freeElements || [];
  const t = snapshot.theme;

  // 1. Structure checks
  if (sections.length === 0 && freeElements.length === 0) {
    push({
      id: "empty-portfolio",
      severity: "error",
      category: "structure",
      title: "Portfolio has no content",
      detail: "Add at least one section or starter template before exporting or publishing.",
    });
  } else if (sections.length > 0 && !sections.some((s) => HERO_SECTION_TYPES.has(s.type))) {
    push({
      id: "missing-hero",
      severity: "warning",
      category: "structure",
      title: "No primary hero or top-level heading section",
      detail:
        "Adding a hero or masthead section establishes an <h1> landmark for visitors and screen readers.",
    });
  }

  // 2. Effective Theme & Override Contrast Checks (WCAG 2.1)
  const themeContrastRatio = computeHexContrastRatio(t.text, t.bg);
  if (themeContrastRatio !== null) {
    if (themeContrastRatio < 3.0) {
      push({
        id: "contrast-theme-critical",
        severity: "error",
        category: "accessibility",
        title: `Very low body text contrast (${themeContrastRatio}:1)`,
        detail: `Theme text (${t.text}) against background (${t.bg}) fails WCAG minimum contrast (requires >= 4.5:1 for normal text).`,
      });
    } else if (themeContrastRatio < 4.5) {
      push({
        id: "contrast-theme-aa",
        severity: "warning",
        category: "accessibility",
        title: `Body text contrast below WCAG AA (${themeContrastRatio}:1)`,
        detail: `Theme text (${t.text}) against background (${t.bg}) is below the 4.5:1 AA threshold for body copy.`,
      });
    }
  }

  const surfaceContrast = computeHexContrastRatio(t.text, t.surface);
  if (surfaceContrast !== null && surfaceContrast < 4.5) {
    push({
      id: "contrast-surface-aa",
      severity: surfaceContrast < 3.0 ? "error" : "warning",
      category: "accessibility",
      title: `Card surface text contrast is low (${surfaceContrast}:1)`,
      detail: `Text (${t.text}) on surface (${t.surface}) should be at least 4.5:1 for clear readability.`,
    });
  }

  const onAccentHex = isHexDark(t.accent) ? "#FFFFFF" : "#181716";
  const accentContrast = computeHexContrastRatio(onAccentHex, t.accent);
  if (accentContrast !== null && accentContrast < 4.5) {
    push({
      id: "contrast-accent-aa",
      severity: "warning",
      category: "accessibility",
      title: `Accent button contrast below WCAG AA (${accentContrast}:1)`,
      detail: `Button label (${onAccentHex}) on accent (${t.accent}) may be hard to read.`,
    });
  }

  // Check element-level color/bg overrides where effective hex contrast can be computed
  let gradientReviewCount = 0;
  for (const [elId, ov] of Object.entries(snapshot.elementOverrides?.desktop || {})) {
    if (!ov || ov.hidden) continue;
    if (ov.bg && /gradient\(/i.test(ov.bg)) {
      gradientReviewCount++;
      continue;
    }
    const effectiveFg = ov.color || t.text;
    const effectiveBg = ov.bg || t.bg;
    if (ov.color || ov.bg) {
      const ratio = computeHexContrastRatio(effectiveFg, effectiveBg);
      if (ratio !== null && ratio < 4.5) {
        push({
          id: `contrast-el-${elId}`,
          severity: ratio < 3.0 ? "error" : "warning",
          category: "accessibility",
          title: `Low element override contrast (${ratio}:1)`,
          detail: `Element ${elId} uses ${effectiveFg} on ${effectiveBg} (WCAG AA recommends >= 4.5:1).`,
          targetId: elId,
        });
      }
    }
  }
  if (gradientReviewCount > 0) {
    push({
      id: "contrast-gradients-manual",
      severity: "manual_review",
      category: "accessibility",
      title: `${gradientReviewCount} gradient-styled element(s) require visual contrast review`,
      detail:
        "Automated contrast checks cannot evaluate multi-stop gradients; inspect legibility across Desktop and Mobile previews.",
    });
  }

  // 3. Internal Anchor Target Validation & External Link Manual Review
  const validAnchorIds = new Set<string>(["top", ""]);
  for (const sec of sections) {
    validAnchorIds.add(sanitizeDomId(sec.id));
    validAnchorIds.add(sec.id);
    if (CONTACT_TARGET_TYPES.has(sec.type)) {
      validAnchorIds.add("pf-contact");
    }
  }

  let internalAnchorCount = 0;
  let externalLinkCount = 0;
  const externalHosts = new Set<string>();
  const brokenAnchors = new Set<string>();

  const inspectLink = (rawHref: unknown, contextLabel: string, targetId?: string) => {
    if (typeof rawHref !== "string") return;
    const href = rawHref.trim();
    if (!href) return;
    if (href.startsWith("#")) {
      internalAnchorCount++;
      const anchorId = href.slice(1);
      if (anchorId && !validAnchorIds.has(anchorId)) {
        const key = `${contextLabel}:${href}`;
        if (!brokenAnchors.has(key)) {
          brokenAnchors.add(key);
          push({
            id: `broken-anchor-${brokenAnchors.size}`,
            severity: "error",
            category: "links",
            title: `Broken internal anchor "${href}"`,
            detail: `${contextLabel} links to "${href}", but no section on this portfolio provides target id "${anchorId}".`,
            targetId,
          });
        }
      }
    } else if (/^https?:\/\//i.test(href)) {
      externalLinkCount++;
      try {
        externalHosts.add(new URL(href).host);
      } catch {
        push({
          id: `malformed-url-${externalLinkCount}`,
          severity: "warning",
          category: "links",
          title: `Malformed external URL in ${contextLabel}`,
          detail: `"${href}" could not be parsed as a valid URL.`,
          targetId,
        });
      }
    }
  };

  for (const sec of sections) {
    const d = sec.data as Record<string, unknown>;
    if (Array.isArray(d.navItems)) {
      for (const item of d.navItems as Array<{ label?: string; href?: string }>) {
        inspectLink(item?.href, `Navbar link "${item?.label || "Nav"}"`, sec.id);
      }
    }
    if (Array.isArray(d.links)) {
      for (const item of d.links as Array<{ label?: string; href?: string }>) {
        inspectLink(item?.href, `Footer link "${item?.label || "Link"}"`, sec.id);
      }
    }
    if (
      (sec.type === "navbar" || sec.type === "pill-nav" || sec.type === "deck-hero" || sec.type === "faq-split") &&
      !validAnchorIds.has("pf-contact")
    ) {
      inspectLink("#pf-contact", `${sec.type} contact CTA`, sec.id);
    }
  }

  for (const el of freeElements) {
    if (el.kind === "icon" && el.href) {
      inspectLink(el.href, `App Icon "${el.label || el.appKey || el.id}"`, el.id);
    }
    if (el.kind === "image" && (!el.title || !String(el.title).trim())) {
      push({
        id: `missing-alt-${el.id}`,
        severity: "warning",
        category: "accessibility",
        title: "Freeform image is missing descriptive alt text",
        detail: `Add a descriptive title/alt label to image "${el.id}" for screen readers.`,
        targetId: el.id,
      });
    }
    if (el.kind === "video" && el.videoSource === "embed") {
      push({
        id: `embed-online-review-${el.id}`,
        severity: "manual_review",
        category: "media",
        title: `External video embed "${el.title || el.id}" requires internet access`,
        detail:
          "YouTube/Vimeo click-to-load embeds do not play offline; verify the embed URL is public and embeddable.",
        targetId: el.id,
      });
    }
  }

  if (externalLinkCount > 0) {
    push({
      id: "external-links-manual",
      severity: "manual_review",
      category: "links",
      title: `${externalLinkCount} external link(s) across ${externalHosts.size} domain(s) need manual check`,
      detail:
        "Client-side audit does not ping external websites; verify destinations manually before publishing.",
    });
  }

  // 4. Snapshot Payload & Legacy Base64 Size Check (Supabase Free 2 MiB Version Cap)
  const serialized = JSON.stringify(snapshot);
  const estimatedSnapshotBytes = serialized.length;
  const base64Matches = serialized.match(/data:(image|video)\//gi);
  const base64ImageCount = base64Matches ? base64Matches.length : 0;

  if (estimatedSnapshotBytes > 2 * 1024 * 1024) {
    push({
      id: "snapshot-over-2mib",
      severity: "error",
      category: "performance",
      title: `Portfolio payload exceeds 2 MiB version cap (${(estimatedSnapshotBytes / (1024 * 1024)).toFixed(2)} MiB)`,
      detail:
        "Snapshots over 2 MiB cannot be saved to Version History on Free Tier. Replace embedded Base64 media with R2 assets or compress images.",
    });
  } else if (estimatedSnapshotBytes > 1024 * 1024) {
    push({
      id: "snapshot-over-1mib",
      severity: "warning",
      category: "performance",
      title: `Large portfolio payload (${(estimatedSnapshotBytes / (1024 * 1024)).toFixed(2)} MiB)`,
      detail:
        base64ImageCount > 0
          ? `Found ${base64ImageCount} inline Base64 media item(s). Consider uploading media via the Asset Library to keep saves fast.`
          : "Consider trimming unused sections or media to keep saves and exports lightweight.",
    });
  }

  const errors = findings.filter((f) => f.severity === "error");
  const warnings = findings.filter((f) => f.severity === "warning");
  const manualReview = findings.filter((f) => f.severity === "manual_review");

  const rawScore = 100 - errors.length * 20 - warnings.length * 8;
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    errors,
    warnings,
    manualReview,
    allFindings: findings,
    metrics: {
      sectionCount: sections.length,
      freeElementCount: freeElements.length,
      estimatedSnapshotBytes,
      base64ImageCount,
      externalLinkCount,
      internalAnchorCount,
      themeContrastRatio,
    },
  };
}
