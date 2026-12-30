import type { CSSProperties } from "react";
import { sanitizeCssColor, sanitizeDomId } from "@/domain/security/sanitizers";
import { generateUniqueSectionId } from "@/features/editor/sectionFactory";
import { useEditorStore } from "@/stores/editorStore";
import type {
  EditorDevice,
  EditorSelectionKind,
  ElementGroup,
  ElementOverride,
  ResponsiveElementOverrides,
  SectionAdvancedConfig,
  SectionAppearanceConfig,
  SectionContentAlign,
  SectionDesktopMaxWidth,
  SectionInstance,
  SectionLayoutConfig,
  SectionMobilePaddingMode,
} from "@/types/editor";

const SECTION_TYPE_LABELS: Record<string, string> = {
  navbar: "Box Navbar",
  "pill-nav": "Floating Pill Navbar",
  "blank-navbar": "Blank Navbar",
  hero: "Portrait Hero",
  "blank-hero": "Blank Hero Canvas",
  "terminal-hero": "Terminal CLI Shell",
  "brutal-hero": "Neo-Brutalist Zine Hero",
  "zen-hero": "Wabi-Sabi Zen Spread",
  "cyber-hero": "Cyber-Grid Telemetry HUD",
  "deck-hero": "Card-Deck Gallery Hero",
  bento: "Bento Grid Dashboard",
  "dual-hero": "50/50 Dual Split Hero",
  "broadsheet-hero": "Broadsheet Masthead",
  "polaroid-board": "Polaroid Scrapbook Desk",
  projects: "Project Showcase Cards",
  masonry: "Masonry Visual Wall",
  "index-table": "Swiss Project Index",
  "os-desktop": "Retro OS Windows",
  about: "About Me & Story",
  experience: "Experience Timeline",
  services: "Services & Toolbox",
  skills: "Skills Index",
  technologies: "Technologies Grid",
  certifications: "Certifications",
  contact: "Contact Me",
  "faq-split": "FAQ Accordion + CTA",
  "statement-footer": "Statement Footer",
  "blank-footer": "Blank Footer",
  "blank-full": "Blank Full Section",
  "blank-half": "Blank Half Section",
  "blank-third": "Blank Third Section",
  "blank-divider": "Blank Spacer / Divider",
};

const DESKTOP_MAX_WIDTH_MAP: Record<SectionDesktopMaxWidth, string | undefined> = {
  full: undefined,
  wide: "1200px",
  standard: "980px",
  narrow: "760px",
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Human-readable default label for a section type.
 */
export function getSectionTypeLabel(type: string): string {
  return (
    SECTION_TYPE_LABELS[type] ??
    type
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

/**
 * Canonical display name for a section (user custom name if set, otherwise formatted type label).
 */
export function getSectionDisplayName(sec: SectionInstance): string {
  const custom = typeof sec.name === "string" ? sec.name.trim() : "";
  if (custom) return custom;
  const legacyCustom = typeof sec.data?.customName === "string" ? sec.data.customName.trim() : "";
  if (legacyCustom) return legacyCustom;
  return getSectionTypeLabel(sec.type);
}

/**
 * Resolves the owning section ID for a tagged DOM element ID (`${secId}__...`),
 * returning null for freeform elements or sticky sidebar elements.
 */
export function getOwningSectionIdFromElementId(
  elId: string | null | undefined,
  sections: SectionInstance[]
): string | null {
  if (!elId) return null;
  const sepIdx = elId.indexOf("__");
  if (sepIdx <= 0) return null;
  const candidate = elId.slice(0, sepIdx);
  return sections.some((s) => s.id === candidate) ? candidate : null;
}

/**
 * Computes the canonical unified selection state kind.
 */
export function getEditorSelectionKind(state: {
  selectedSectionId: string | null;
  selectedElementIds: string[];
  selectedSubPart: unknown | null;
}): EditorSelectionKind {
  if (state.selectedSubPart && state.selectedElementIds.length > 0) return "sub-part";
  if (state.selectedElementIds.length > 1) return "multi-element";
  if (state.selectedElementIds.length === 1) return "element";
  if (state.selectedSectionId) return "section";
  return "none";
}

/**
 * Extracts typed appearance configuration from a section's data bag.
 */
export function readSectionAppearance(sec: SectionInstance): SectionAppearanceConfig {
  const d = sec.data ?? {};
  const bg =
    typeof d.bgColor === "string" && d.bgColor.trim()
      ? d.bgColor.trim()
      : typeof d.sectionBg === "string" && d.sectionBg.trim()
        ? d.sectionBg.trim()
        : undefined;
  return {
    bgColor: bg,
    paddingY: typeof d.paddingY === "number" ? d.paddingY : undefined,
    paddingX: typeof d.paddingX === "number" ? d.paddingX : undefined,
    spacingBottom: typeof d.spacingBottom === "number" ? d.spacingBottom : undefined,
    contentAlign: (typeof d.contentAlign === "string"
      ? d.contentAlign
      : "auto") as SectionContentAlign,
  };
}

/**
 * Extracts typed layout configuration from a section's data bag.
 */
export function readSectionLayout(sec: SectionInstance): SectionLayoutConfig {
  const d = sec.data ?? {};
  return {
    colSpan: Number(d.colSpan || 12),
    desktopMaxWidth: (typeof d.desktopMaxWidth === "string"
      ? d.desktopMaxWidth
      : "full") as SectionDesktopMaxWidth,
    mobileWidth: d.mobileWidth === "compact" ? "compact" : "full",
    mobilePadding: (typeof d.mobilePadding === "string"
      ? d.mobilePadding
      : "auto") as SectionMobilePaddingMode,
    hideOnDesktop: Boolean(d.hideOnDesktop),
    hideOnMobile: Boolean(d.hideOnMobile),
  };
}

/**
 * Extracts typed advanced configuration (visibility, lock) from a section's data bag.
 */
export function readSectionAdvanced(sec: SectionInstance): SectionAdvancedConfig {
  const d = sec.data ?? {};
  return {
    hidden: Boolean(d.hidden),
    locked: Boolean(d.locked),
  };
}

/**
 * Whether a section is currently hidden on the given device.
 */
export function isSectionHiddenForDevice(sec: SectionInstance, device: EditorDevice): boolean {
  const adv = readSectionAdvanced(sec);
  const lay = readSectionLayout(sec);
  if (adv.hidden) return true;
  if (device === "desktop" && lay.hideOnDesktop) return true;
  if (device === "mobile" && lay.hideOnMobile) return true;
  return false;
}

/**
 * Computes clean inline styles for `.pf-section-wrap` shared between live canvas
 * and standalone published HTML export (strictly zero editor chrome / zero highlight leak).
 */
export function buildSectionWrapperStyle(
  sec: SectionInstance,
  device: EditorDevice,
  isEdit: boolean
): CSSProperties {
  const app = readSectionAppearance(sec);
  const lay = readSectionLayout(sec);
  const hiddenNow = isSectionHiddenForDevice(sec, device);

  const style: Record<string, string | number> = {
    "--pf-col-span": String(lay.colSpan || 12),
  };

  if (app.bgColor) {
    style.background = app.bgColor;
  }

  // Padding controls (mobile padding mode adjusts padding when in mobile preview)
  let padY = app.paddingY;
  let padX = app.paddingX;
  if (device === "mobile") {
    if (lay.mobilePadding === "compact") {
      padY = padY !== undefined ? Math.round(padY * 0.65) : 12;
      padX = padX !== undefined ? Math.round(padX * 0.65) : 8;
    } else if (lay.mobilePadding === "roomy") {
      padY = padY !== undefined ? Math.round(padY * 1.25) : 32;
      padX = padX !== undefined ? padX : 16;
    }
  }
  if (padY !== undefined && padY > 0) {
    style.paddingTop = `${padY}px`;
    style.paddingBottom = `${padY}px`;
  }
  if (padX !== undefined && padX > 0) {
    style.paddingLeft = `${padX}px`;
    style.paddingRight = `${padX}px`;
  }

  if (app.spacingBottom !== undefined && app.spacingBottom > 0) {
    style.marginBottom = `${app.spacingBottom}px`;
  }

  if (app.contentAlign && app.contentAlign !== "auto") {
    style.textAlign = app.contentAlign;
  }

  // Responsive width constraints
  if (device === "desktop" && lay.desktopMaxWidth && lay.desktopMaxWidth !== "full") {
    const mw = DESKTOP_MAX_WIDTH_MAP[lay.desktopMaxWidth];
    if (mw) {
      style.maxWidth = mw;
      style.marginLeft = "auto";
      style.marginRight = "auto";
    }
  } else if (device === "mobile" && lay.mobileWidth === "compact") {
    style.width = "92%";
    style.marginLeft = "auto";
    style.marginRight = "auto";
  }

  // Visibility: in Edit mode keep visible at reduced opacity so users can select & unhide it;
  // in Preview & Published output hide cleanly.
  if (hiddenNow) {
    if (isEdit) {
      style.opacity = 0.36;
    } else {
      style.display = "none";
    }
  }

  return style as CSSProperties;
}

/**
 * Serializes section inline style + responsive visibility CSS for standalone export.
 */
export function buildExportSectionStyleAttr(sec: SectionInstance): {
  inlineCss: string;
  extraCssRule: string;
} {
  const app = readSectionAppearance(sec);
  const lay = readSectionLayout(sec);
  const adv = readSectionAdvanced(sec);
  const decls: string[] = [`--pf-col-span:${lay.colSpan || 12}`];

  const safeBgColor = sanitizeCssColor(app.bgColor);
  if (safeBgColor) decls.push(`background:${safeBgColor}`);
  if (app.paddingY !== undefined && app.paddingY > 0) {
    decls.push(`padding-top:${app.paddingY}px`, `padding-bottom:${app.paddingY}px`);
  }
  if (app.paddingX !== undefined && app.paddingX > 0) {
    decls.push(`padding-left:${app.paddingX}px`, `padding-right:${app.paddingX}px`);
  }
  if (app.spacingBottom !== undefined && app.spacingBottom > 0) {
    decls.push(`margin-bottom:${app.spacingBottom}px`);
  }
  if (app.contentAlign && app.contentAlign !== "auto" && /^(left|center|right)$/.test(app.contentAlign)) {
    decls.push(`text-align:${app.contentAlign}`);
  }
  if (adv.hidden) {
    decls.push("display:none");
  }

  const rules: string[] = [];
  const escapedId = sanitizeDomId(sec.id);
  if (lay.desktopMaxWidth && lay.desktopMaxWidth !== "full") {
    const mw = DESKTOP_MAX_WIDTH_MAP[lay.desktopMaxWidth];
    if (mw) {
      rules.push(
        `@media (min-width: 769px) { .pf-section-wrap[data-sec-id="${escapedId}"] { max-width:${mw}; margin-left:auto; margin-right:auto; } }`
      );
    }
  }
  if (lay.hideOnDesktop) {
    rules.push(
      `@media (min-width: 769px) { .pf-section-wrap[data-sec-id="${escapedId}"] { display:none !important; } }`
    );
  }
  if (lay.hideOnMobile) {
    rules.push(
      `@media (max-width: 768px) { .pf-section-wrap[data-sec-id="${escapedId}"] { display:none !important; } }`
    );
  }
  if (lay.mobileWidth === "compact") {
    rules.push(
      `@media (max-width: 768px) { .pf-section-wrap[data-sec-id="${escapedId}"] { width:92%; margin-left:auto; margin-right:auto; } }`
    );
  }
  if (lay.mobilePadding === "compact") {
    rules.push(
      `@media (max-width: 768px) { .pf-section-wrap[data-sec-id="${escapedId}"] { padding-top:12px; padding-bottom:12px; padding-left:8px; padding-right:8px; } }`
    );
  } else if (lay.mobilePadding === "roomy") {
    rules.push(
      `@media (max-width: 768px) { .pf-section-wrap[data-sec-id="${escapedId}"] { padding-top:32px; padding-bottom:32px; padding-left:16px; padding-right:16px; } }`
    );
  }

  return {
    inlineCss: decls.join(";"),
    extraCssRule: rules.join("\n"),
  };
}

/**
 * Recursively regenerates any nested `id` fields inside duplicated section data
 * (e.g., blank section blocks or nested items) so no duplicated child references an original ID.
 */
function regenerateNestedIds(value: unknown, newSecId: string, counter: { n: number }): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => regenerateNestedIds(item, newSecId, counter));
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === "id" && typeof v === "string" && v.length > 0) {
        out[k] = `${newSecId}_item_${counter.n++}`;
      } else {
        out[k] = regenerateNestedIds(v, newSecId, counter);
      }
    }
    return out;
  }
  return value;
}

/**
 * Remaps all descendant keys (`${origSecId}__...`) to `${newSecId}__...` for
 * overrides, inline/rich text maps, and element groups during section duplication.
 */
export function cloneSectionWithDescendantRemap(
  source: SectionInstance,
  existingSections: SectionInstance[],
  state: {
    elementOverrides: ResponsiveElementOverrides;
    inlineTextMap: Record<string, string>;
    richTextMap: Record<string, string>;
    groups: ElementGroup[];
  }
): {
  duplicate: SectionInstance;
  elementOverrides: ResponsiveElementOverrides;
  inlineTextMap: Record<string, string>;
  richTextMap: Record<string, string>;
  groups: ElementGroup[];
} {
  const newSecId = generateUniqueSectionId(existingSections.map((s) => s.id));
  const origPrefix = `${source.id}__`;
  const newPrefix = `${newSecId}__`;

  const clonedData = regenerateNestedIds(deepClone(source.data), newSecId, { n: 1 }) as Record<
    string,
    unknown
  >;
  // Duplicated section starts unlocked so the user can immediately edit it
  if (clonedData.locked) {
    clonedData.locked = false;
  }

  const baseName = source.name?.trim();
  const duplicate: SectionInstance = {
    id: newSecId,
    type: source.type,
    ...(baseName ? { name: `${baseName} Copy` } : {}),
    data: clonedData,
  };

  const remapOverrideMap = (map: Record<string, ElementOverride>): Record<string, ElementOverride> => {
    const next: Record<string, ElementOverride> = { ...map };
    for (const [key, val] of Object.entries(map)) {
      if (key.startsWith(origPrefix)) {
        next[`${newPrefix}${key.slice(origPrefix.length)}`] = deepClone(val);
      }
    }
    return next;
  };

  const remapStringMap = (map: Record<string, string>): Record<string, string> => {
    const next: Record<string, string> = { ...map };
    for (const [key, val] of Object.entries(map)) {
      if (key.startsWith(origPrefix)) {
        next[`${newPrefix}${key.slice(origPrefix.length)}`] = val;
      }
    }
    return next;
  };

  const nextGroups: ElementGroup[] = [...state.groups];
  state.groups.forEach((grp, idx) => {
    const matchingMembers = grp.memberIds.filter((m) => m.startsWith(origPrefix));
    if (matchingMembers.length >= 2) {
      nextGroups.push({
        id: `grp-${newSecId}-${idx}-${Date.now().toString(36)}`,
        memberIds: matchingMembers.map((m) => `${newPrefix}${m.slice(origPrefix.length)}`),
      });
    }
  });

  return {
    duplicate,
    elementOverrides: {
      desktop: remapOverrideMap(state.elementOverrides.desktop ?? {}),
      mobile: remapOverrideMap(state.elementOverrides.mobile ?? {}),
    },
    inlineTextMap: remapStringMap(state.inlineTextMap ?? {}),
    richTextMap: remapStringMap(state.richTextMap ?? {}),
    groups: nextGroups,
  };
}

/**
 * Removes all descendant overrides, inline/rich text, groups, and stale element selections
 * belonging to a deleted section.
 */
export function pruneDeletedSectionArtifacts(
  deletedSecId: string,
  state: {
    elementOverrides: ResponsiveElementOverrides;
    inlineTextMap: Record<string, string>;
    richTextMap: Record<string, string>;
    groups: ElementGroup[];
    selectedElementIds: string[];
    selectedSubPart: { elId: string } | null;
  }
): {
  elementOverrides: ResponsiveElementOverrides;
  inlineTextMap: Record<string, string>;
  richTextMap: Record<string, string>;
  groups: ElementGroup[];
  selectedElementIds: string[];
  clearSubPart: boolean;
} {
  const prefix = `${deletedSecId}__`;

  const pruneRecord = <T,>(rec: Record<string, T>): Record<string, T> => {
    const out: Record<string, T> = {};
    for (const [k, v] of Object.entries(rec)) {
      if (!k.startsWith(prefix)) out[k] = v;
    }
    return out;
  };

  const nextGroups = state.groups
    .map((g) => ({
      ...g,
      memberIds: g.memberIds.filter((m) => !m.startsWith(prefix)),
    }))
    .filter((g) => g.memberIds.length >= 2);

  const nextSelectedElIds = state.selectedElementIds.filter((id) => !id.startsWith(prefix));
  const clearSubPart = Boolean(state.selectedSubPart && state.selectedSubPart.elId.startsWith(prefix));

  return {
    elementOverrides: {
      desktop: pruneRecord(state.elementOverrides.desktop ?? {}),
      mobile: pruneRecord(state.elementOverrides.mobile ?? {}),
    },
    inlineTextMap: pruneRecord(state.inlineTextMap ?? {}),
    richTextMap: pruneRecord(state.richTextMap ?? {}),
    groups: nextGroups,
    selectedElementIds: nextSelectedElIds,
    clearSubPart,
  };
}

/**
 * Centralized React hook exposing the Section Manager API backed directly by
 * the canonical Zustand `useEditorStore` (no competing state or duplicated logic).
 */
export function useSectionManager() {
  const sections = useEditorStore((s) => s.sections);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectSection = useEditorStore((s) => s.selectSection);
  const moveSectionUp = useEditorStore((s) => s.moveSectionUp);
  const moveSectionDown = useEditorStore((s) => s.moveSectionDown);
  const duplicateSection = useEditorStore((s) => s.duplicateSection);
  const deleteSection = useEditorStore((s) => s.deleteSection);
  const renameSection = useEditorStore((s) => s.renameSection);
  const updateSectionData = useEditorStore((s) => s.updateSectionData);
  const setSectionSpan = useEditorStore((s) => s.setSectionSpan);
  const resetSectionStyles = useEditorStore((s) => s.resetSectionStyles);

  const getSectionIndex = (id: string) => sections.findIndex((s) => s.id === id);

  const canMoveUp = (id: string) => {
    const idx = getSectionIndex(id);
    if (idx <= 0) return false;
    return !Boolean(sections[idx]?.data?.locked);
  };

  const canMoveDown = (id: string) => {
    const idx = getSectionIndex(id);
    if (idx < 0 || idx >= sections.length - 1) return false;
    return !Boolean(sections[idx]?.data?.locked);
  };

  return {
    sections,
    selectedSectionId,
    getSectionIndex,
    canMoveUp,
    canMoveDown,
    selectSection,
    moveSectionUp,
    moveSectionDown,
    duplicateSection,
    deleteSection,
    renameSection,
    updateSectionData,
    setSectionSpan,
    resetSectionStyles,
  };
}
