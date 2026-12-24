import type {
  PortfolioTemplate,
  StarterTemplateOption,
  TemplateArchitecture,
  TemplateId,
} from "@/types/template";
import { PALETTES } from "./palettes";
import { PORTFORYOW_COVERS, PORTFORYOW_PHOTOS, TEMPLATE_CATALOG } from "./templateData";

export { PORTFORYOW_COVERS, PORTFORYOW_PHOTOS, TEMPLATE_CATALOG };

/**
 * Maps legacy mismatched dashboard template IDs from vanilla `supabase-client.js`
 * to their authoritative catalog IDs so existing saved database rows keep working.
 */
export const LEGACY_TEMPLATE_ID_ALIASES: Record<string, TemplateId> = {
  "liquid-aurora": "liquid-glass",
  "sidebar-dev": "sidebar-command",
  "swiss-archive": "swiss-index",
  "dual-identity": "dual-craft",
  "noir-monochrome": "noir-editorial",
};

const TEMPLATE_BY_ID = new Map<TemplateId, PortfolioTemplate>(
  TEMPLATE_CATALOG.map((tpl) => [tpl.id, tpl])
);

const TEMPLATE_BY_ARCH = new Map<TemplateArchitecture, PortfolioTemplate>(
  TEMPLATE_CATALOG.map((tpl) => [tpl.arch, tpl])
);

/**
 * Resolves either a canonical TemplateId or a legacy alias to a valid TemplateId.
 */
export function resolveTemplateId(rawId: string | null | undefined): TemplateId | null {
  if (!rawId) return null;
  const clean = rawId.trim().toLowerCase();
  if (TEMPLATE_BY_ID.has(clean as TemplateId)) {
    return clean as TemplateId;
  }
  return LEGACY_TEMPLATE_ID_ALIASES[clean] ?? null;
}

export function getTemplateById(rawId: string | null | undefined): PortfolioTemplate | null {
  const resolved = resolveTemplateId(rawId);
  return resolved ? (TEMPLATE_BY_ID.get(resolved) ?? null) : null;
}

export function getTemplateByArch(arch: TemplateArchitecture): PortfolioTemplate | null {
  return TEMPLATE_BY_ARCH.get(arch) ?? null;
}

export function getTemplatesByDiscipline(discipline: string): PortfolioTemplate[] {
  if (!discipline || discipline === "all") return TEMPLATE_CATALOG;
  return TEMPLATE_CATALOG.filter((tpl) => tpl.disciplines.includes(discipline));
}

export function getTemplatesByStudioCategory(category: string): PortfolioTemplate[] {
  if (!category || category === "all") return TEMPLATE_CATALOG;
  return TEMPLATE_CATALOG.filter((tpl) => tpl.studioCategory === category);
}

/**
 * Authoritative starter list for "New PortForYow" creation pickers.
 * Always derived directly from `TEMPLATE_CATALOG` + `PALETTES` so Dashboard
 * and Studio can never drift out of sync.
 */
export const STARTER_TEMPLATE_OPTIONS: StarterTemplateOption[] = [
  {
    id: "blank",
    name: "Blank Canvas",
    tagline: "Start from an empty artboard and compose freely",
    mode: "blank",
    bg: "#F7F7F5",
    accent: "#4E7276",
    text: "#1E2226",
  },
  ...TEMPLATE_CATALOG.map((tpl): StarterTemplateOption => {
    const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
    return {
      id: tpl.id,
      name: tpl.name,
      tagline: tpl.styleBadge,
      mode: "template",
      bg: pal.bg,
      accent: pal.accent,
      text: pal.text,
      styleBadge: tpl.styleBadge,
    };
  }),
];
