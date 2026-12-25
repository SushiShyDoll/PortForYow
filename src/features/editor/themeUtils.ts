import type { ThemeConfig } from "@/types/editor";

export const FONT_PAIRINGS: Record<string, { heading: string; body: string; serif: string }> = {
  editorial: {
    heading: "'Montserrat', sans-serif",
    body: "'Montserrat', sans-serif",
    serif: "'Playfair Display', Georgia, serif",
  },
  atelier: {
    heading: "'Instrument Serif', Georgia, serif",
    body: "'Plus Jakarta Sans', sans-serif",
    serif: "'Instrument Serif', Georgia, serif",
  },
  tech: {
    heading: "'JetBrains Mono', monospace",
    body: "'Plus Jakarta Sans', sans-serif",
    serif: "'Instrument Serif', Georgia, serif",
  },
  expressive: {
    heading: "'Syne', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    serif: "'Playfair Display', Georgia, serif",
  },
  clean: {
    heading: "'Plus Jakarta Sans', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    serif: "'Playfair Display', Georgia, serif",
  },
  warm: {
    heading: "'Fraunces', Georgia, serif",
    body: "'Space Grotesk', sans-serif",
    serif: "'Fraunces', Georgia, serif",
  },
};

export function isHexDark(hex: string): boolean {
  const clean = String(hex || "#111111").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = String(hex || "#111111").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getResolvedFonts(theme: ThemeConfig): {
  heading: string;
  body: string;
  serif: string;
} {
  const pair = FONT_PAIRINGS[theme.font] ?? FONT_PAIRINGS.editorial;
  return {
    heading: theme.headingFont || pair.heading,
    body: theme.bodyFont || pair.body,
    serif: theme.headingFont || pair.serif,
  };
}

export function computeCanvasCssVars(theme: ThemeConfig): Record<string, string> {
  const bgDark = isHexDark(theme.bg);
  const accentDark = isHexDark(theme.accent);
  const fonts = getResolvedFonts(theme);

  return {
    "--pf-bg": theme.bg,
    "--pf-surface": theme.surface,
    "--pf-header-bg": hexToRgba(theme.bg, 0.92),
    "--pf-text": theme.text,
    "--pf-muted": theme.muted,
    "--pf-accent": theme.accent,
    "--pf-on-accent": accentDark ? "#FFFFFF" : "#181716",
    "--pf-first-name": theme.firstName || (bgDark ? "#8F8A85" : "#78736E"),
    "--pf-border": bgDark ? "rgba(255, 255, 255, 0.14)" : "rgba(17, 17, 17, 0.12)",
    "--pf-accent-tint": hexToRgba(theme.accent, bgDark ? 0.09 : 0.07),
    "--pf-radius": theme.radius,
    "--pf-font-heading": fonts.heading,
    "--pf-font-body": fonts.body,
    "--pf-font-serif": fonts.serif,
  };
}
