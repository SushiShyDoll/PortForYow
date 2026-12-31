import {
  getTemplateByArch,
  getTemplateById,
  getTemplatesByDiscipline,
  getTemplatesByStudioCategory,
  LEGACY_TEMPLATE_ID_ALIASES,
  PORTFORYOW_COVERS,
  PORTFORYOW_PHOTOS,
  resolveTemplateId,
  STARTER_TEMPLATE_OPTIONS,
  TEMPLATE_CATALOG,
} from "@/features/portfolios/templateRegistry";
import type { PortfolioTemplate, TemplateArchitecture, TemplateId } from "@/types/template";

/**
 * Canonical Domain TemplateRegistry — single source of truth across Marketing showcase,
 * Dashboard Create Modal, Studio Launcher, Left Drawer, Surprise Me, and local Meyu.
 */
export const TemplateRegistry = {
  listPublic(): PortfolioTemplate[] {
    return TEMPLATE_CATALOG;
  },

  listStarterOptions() {
    return STARTER_TEMPLATE_OPTIONS;
  },

  resolveId(rawId: string | null | undefined): TemplateId | null {
    return resolveTemplateId(rawId);
  },

  getById(rawId: string | null | undefined): PortfolioTemplate | null {
    return getTemplateById(rawId);
  },

  getByArch(arch: TemplateArchitecture): PortfolioTemplate | null {
    return getTemplateByArch(arch);
  },

  getByDiscipline(discipline: string): PortfolioTemplate[] {
    return getTemplatesByDiscipline(discipline);
  },

  getByStudioCategory(category: string): PortfolioTemplate[] {
    return getTemplatesByStudioCategory(category);
  },

  /**
   * Dynamically derives the `TemplateArchitecture -> TemplateId` map from `TEMPLATE_CATALOG`
   * so Meyu command parsing never maintains a duplicate hardcoded template table.
   */
  getArchToTemplateMap(): Record<string, TemplateId> {
    const out: Record<string, TemplateId> = {};
    for (const tpl of TEMPLATE_CATALOG) {
      out[tpl.arch] = tpl.id;
    }
    return out;
  },

  findByKeywordOrId(query: string): PortfolioTemplate | null {
    const clean = query.trim().toLowerCase();
    if (!clean) return null;
    const direct = getTemplateById(clean);
    if (direct) return direct;
    return (
      TEMPLATE_CATALOG.find(
        (t) =>
          t.name.toLowerCase().includes(clean) ||
          t.arch.toLowerCase().includes(clean) ||
          t.id.toLowerCase().includes(clean)
      ) ?? null
    );
  },
};

export {
  LEGACY_TEMPLATE_ID_ALIASES,
  PORTFORYOW_COVERS,
  PORTFORYOW_PHOTOS,
  STARTER_TEMPLATE_OPTIONS,
  TEMPLATE_CATALOG,
};
