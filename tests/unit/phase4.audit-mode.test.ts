import { describe, expect, it } from "vitest";
import {
  auditPortfolioSnapshot,
  computeHexContrastRatio,
} from "@/domain/audit/portfolioAuditor";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 4.3 — Local Deterministic Audit Mode", () => {
  it("computes accurate WCAG 2.1 contrast ratios for hex pairs", () => {
    expect(computeHexContrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(computeHexContrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(computeHexContrastRatio("#777777", "#FFFFFF")).toBeLessThan(4.5);
    expect(computeHexContrastRatio("linear-gradient(red,blue)", "#FFFFFF")).toBeNull();
  });

  it("distinguishes confirmed errors, warnings, and manual review items deterministically", () => {
    useEditorStore.getState().applyTemplate("noir-monochrome");
    const snap = useEditorStore.getState().serializeSnapshot();

    // 1. Introduce a broken internal anchor AND an external link AND low contrast override AND missing alt
    snap.theme.text = "#444444";
    snap.theme.bg = "#222222"; // Very low contrast (~1.67:1 -> error)
    snap.sections[0].data.navItems = [
      { label: "Missing Section", href: "#does-not-exist" },
      { label: "GitHub", href: "https://github.com/example" },
    ];
    snap.freeElements = [
      { id: "img-no-alt", kind: "image", x: 10, y: 10, width: 100, src: "https://example.com/a.png", title: "" },
      {
        id: "vid-ext",
        kind: "video",
        x: 10,
        y: 120,
        width: 320,
        height: 180,
        videoSource: "embed",
        embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        title: "Reel",
      },
    ];
    snap.elementOverrides.desktop["sec-0__hero_0"] = {
      bg: "linear-gradient(90deg,#111,#333)",
    };

    const report = auditPortfolioSnapshot(snap);

    // Confirmed errors: low contrast + broken internal anchor
    expect(report.errors.some((e) => e.id === "contrast-theme-critical")).toBe(true);
    expect(report.errors.some((e) => e.title.includes("#does-not-exist"))).toBe(true);

    // Warnings: missing alt on freeform image
    expect(report.warnings.some((w) => w.id === "missing-alt-img-no-alt")).toBe(true);

    // External links & embeds & gradients MUST be manual_review (NEVER claimed broken!)
    expect(report.errors.some((e) => e.detail.includes("github.com"))).toBe(false);
    expect(report.manualReview.some((m) => m.id === "external-links-manual")).toBe(true);
    expect(report.manualReview.some((m) => m.id === "contrast-gradients-manual")).toBe(true);
    expect(report.manualReview.some((m) => m.id === "embed-online-review-vid-ext")).toBe(true);
  });

  it("flags >2 MiB snapshots as errors and produces high scores on clean templates", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const cleanSnap = useEditorStore.getState().serializeSnapshot();
    const cleanReport = auditPortfolioSnapshot(cleanSnap);
    expect(cleanReport.errors.length).toBe(0);
    expect(cleanReport.score).toBeGreaterThanOrEqual(90);

    // Oversized Base64 snapshot
    const bloated = structuredClone(cleanSnap);
    bloated.freeElements.push({
      id: "big-b64",
      kind: "image",
      x: 0,
      y: 0,
      src: `data:image/png;base64,${"A".repeat(2_200_000)}`,
      title: "Huge Image",
    });
    const bloatedReport = auditPortfolioSnapshot(bloated);
    expect(bloatedReport.errors.some((e) => e.id === "snapshot-over-2mib")).toBe(true);
  });
});
