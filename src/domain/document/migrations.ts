import { sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import { extractAssetId } from "@/services/assets/assetResolver";
import type {
  EditorDocumentSnapshot,
  ElementOverride,
  FreeElement,
  ResponsiveElementOverrides,
  SectionAdvancedConfig,
  SectionAppearanceConfig,
  SectionInstance,
  SectionLayoutConfig,
  SidebarData,
  ThemeConfig,
} from "@/types/editor";
import {
  PORTFOLIO_SCHEMA_VERSION_V2,
  PortfolioDocumentV2Schema,
  type DocumentAssetRef,
  type ElementNode,
  type ElementNodeKind,
  type ElementStyleProps,
  type PortfolioDocumentV2,
  type PortfolioPageNode,
  type ResponsiveStyleSet,
} from "./schemaV2";

export interface MigrateV1Options {
  documentId?: string;
  templateId?: string | null;
  description?: string;
}

export interface DocumentValidationResult {
  ok: boolean;
  document?: PortfolioDocumentV2;
  migratedFromVersion?: 1 | 2;
  errors?: string[];
}

export interface ExtractedDocumentAssetRef {
  assetId: string;
  nodeId: string;
  fieldPath: string;
}

const DEFAULT_THEME: ThemeConfig = {
  shell: "standard",
  bg: "#111111",
  surface: "#1B1B1B",
  text: "#E8E8E8",
  muted: "#9A9A9A",
  accent: "#4E7276",
  firstName: "Creator",
  font: "editorial",
  headingFont: "Cormorant Garamond",
  bodyFont: "Plus Jakarta Sans",
  surfaceStyle: "solid",
  headingStyle: "editorial",
  radius: "10px",
};

const DEFAULT_SIDEBAR: SidebarData = {
  monogram: "PF",
  name: "Your Name",
  role: "Creative Technologist",
  bio: "",
  availability: "Open for work",
  socials: [],
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function mapFreeElementKind(rawKind: string): ElementNodeKind {
  switch (rawKind) {
    case "text":
      return "text";
    case "button":
      return "button";
    case "image":
      return "image";
    case "divider":
      return "divider";
    case "icon":
      return "icon";
    case "card":
    case "badge":
      return "card";
    default:
      return "container";
  }
}

function overrideToStyleProps(ov?: ElementOverride): ElementStyleProps | undefined {
  if (!ov || typeof ov !== "object") return undefined;
  const style: ElementStyleProps = {};

  const layout: NonNullable<ElementStyleProps["layout"]> = {};
  if (ov.x !== undefined) layout.x = ov.x;
  if (ov.y !== undefined) layout.y = ov.y;
  if (ov.width !== undefined) layout.width = ov.width;
  if (ov.height !== undefined) layout.height = ov.height;
  if (ov.z !== undefined) layout.zIndex = ov.z;
  if (Object.keys(layout).length > 0) style.layout = layout;

  const transform: NonNullable<ElementStyleProps["transform"]> = {};
  if (ov.rot !== undefined) transform.rotate = ov.rot;
  if (ov.scale !== undefined) transform.scale = ov.scale;
  if (ov.flipX !== undefined) transform.flipX = ov.flipX;
  if (ov.flipY !== undefined) transform.flipY = ov.flipY;
  if (Object.keys(transform).length > 0) style.transform = transform;

  const appearance: NonNullable<ElementStyleProps["appearance"]> = {};
  if (ov.opacity !== undefined) appearance.opacity = ov.opacity;
  if (ov.color !== undefined) appearance.color = ov.color;
  if (ov.bg !== undefined) appearance.background = ov.bg;
  if (ov.border !== undefined) appearance.borderColor = ov.border;
  if (ov.borderWidth !== undefined) appearance.borderWidth = ov.borderWidth;
  if (ov.borderStyle !== undefined) appearance.borderStyle = ov.borderStyle;
  if (ov.radius !== undefined) appearance.radius = ov.radius;
  if (ov.corners !== undefined) appearance.corners = deepClone(ov.corners);
  if (ov.shadow !== undefined) appearance.shadow = ov.shadow;
  if (Object.keys(appearance).length > 0) style.appearance = appearance;

  const typography: NonNullable<ElementStyleProps["typography"]> = {};
  if (ov.fontFamily !== undefined) typography.fontFamily = ov.fontFamily;
  if (ov.fontSize !== undefined) typography.fontSize = ov.fontSize;
  if (ov.fontWeight !== undefined) typography.fontWeight = ov.fontWeight;
  if (ov.italic !== undefined) typography.italic = ov.italic;
  if (ov.uppercase !== undefined) typography.uppercase = ov.uppercase;
  if (ov.letterSpacing !== undefined) typography.letterSpacing = ov.letterSpacing;
  if (ov.align !== undefined) typography.textAlign = ov.align;
  if (Object.keys(typography).length > 0) style.typography = typography;

  return Object.keys(style).length > 0 ? style : undefined;
}

function collectAssetsFromTree(
  value: unknown,
  nodeId: string,
  fieldPath: string,
  assetsMap: Record<string, DocumentAssetRef>,
  refsOut?: ExtractedDocumentAssetRef[]
): void {
  if (typeof value === "string") {
    const r2Id = extractAssetId(value);
    if (r2Id) {
      if (!assetsMap[r2Id]) {
        assetsMap[r2Id] = {
          assetId: r2Id,
          kind: "image",
          source: "r2_user",
        };
      }
      refsOut?.push({ assetId: r2Id, nodeId, fieldPath });
      return;
    }
    if (value.startsWith("data:image/")) {
      const legacyKey = `legacy_${nodeId}_${fieldPath.replace(/[^a-zA-Z0-9_]/g, "_")}`.slice(0, 120);
      if (!assetsMap[legacyKey]) {
        assetsMap[legacyKey] = {
          assetId: legacyKey,
          kind: "image",
          source: "legacy_base64",
        };
      }
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      collectAssetsFromTree(value[i], nodeId, `${fieldPath}[${i}]`, assetsMap, refsOut);
    }
    return;
  }

  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      collectAssetsFromTree(v, nodeId, fieldPath ? `${fieldPath}.${k}` : k, assetsMap, refsOut);
    }
  }
}

export function detectDocumentSchemaVersion(raw: unknown): 1 | 2 | "unknown" {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "unknown";
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion === 2) return 2;
  if (
    obj.schemaVersion === 1 ||
    Array.isArray(obj.sections) ||
    (obj.theme && typeof obj.theme === "object")
  ) {
    return 1;
  }
  return "unknown";
}

/**
 * Pure, deterministic, lossless V1 -> V2 canonical document migration.
 * - Preserves all existing section IDs, types, display names, and arbitrary template data fields.
 * - Preserves all freeform elements, groups, responsive overrides, richTextMap, and inlineTextMap.
 * - Extracts stable `pf-asset://<uuid>` references into `doc.assets` without stripping legacy data.
 */
export function migrateV1ToV2(
  v1Input: Partial<EditorDocumentSnapshot> | Record<string, unknown>,
  options: MigrateV1Options = {}
): PortfolioDocumentV2 {
  const v1 = (v1Input ?? {}) as Partial<EditorDocumentSnapshot>;

  const rawTheme = (v1.theme ?? {}) as Partial<ThemeConfig>;
  const shell: "standard" | "sidebar" = rawTheme.shell === "sidebar" ? "sidebar" : "standard";
  const theme: ThemeConfig = {
    ...DEFAULT_THEME,
    ...deepClone(rawTheme),
    shell,
  };

  const sidebarData: SidebarData = {
    ...DEFAULT_SIDEBAR,
    ...deepClone((v1.sidebarData ?? {}) as Partial<SidebarData>),
    socials: Array.isArray(v1.sidebarData?.socials) ? [...v1.sidebarData.socials] : [],
  };

  const sections: SectionInstance[] = Array.isArray(v1.sections)
    ? deepClone(v1.sections)
    : [];
  const freeElements: FreeElement[] = Array.isArray(v1.freeElements)
    ? deepClone(v1.freeElements)
    : [];

  const overrides: ResponsiveElementOverrides = {
    desktop: deepClone(v1.elementOverrides?.desktop ?? {}),
    mobile: deepClone(v1.elementOverrides?.mobile ?? {}),
  };

  const richTextMap: Record<string, string> = deepClone(v1.richTextMap ?? {});
  const inlineTextMap: Record<string, string> = deepClone(v1.inlineTextMap ?? {});
  const groups = Array.isArray(v1.groups) ? deepClone(v1.groups) : [];
  const surprisePrefs =
    v1.surprisePrefs && typeof v1.surprisePrefs === "object"
      ? deepClone(v1.surprisePrefs)
      : {};

  const nodes: Record<string, ElementNode> = {};
  const rootSectionIds: string[] = [];
  const freeLayerNodeIds: string[] = [];
  const assets: Record<string, DocumentAssetRef> = {};

  // Scan sidebar for stable asset refs
  collectAssetsFromTree(sidebarData, "layout_sidebar", "sidebarData", assets);

  for (const sec of sections) {
    if (!sec || typeof sec.id !== "string" || !sec.id) continue;
    rootSectionIds.push(sec.id);

    const data = sec.data && typeof sec.data === "object" ? sec.data : {};
    const app = (data._appearance ?? {}) as SectionAppearanceConfig;
    const lay = (data._layout ?? {}) as SectionLayoutConfig;
    const adv = (data._advanced ?? {}) as SectionAdvancedConfig;

    const baseStyle: ElementStyleProps = {};
    const layoutProps: NonNullable<ElementStyleProps["layout"]> = {};
    if (lay.colSpan !== undefined) layoutProps.colSpan = lay.colSpan;
    if (lay.desktopMaxWidth !== undefined) layoutProps.desktopMaxWidth = lay.desktopMaxWidth;
    if (lay.mobileWidth !== undefined) layoutProps.mobileWidth = lay.mobileWidth;
    if (lay.mobilePadding !== undefined) layoutProps.mobilePadding = lay.mobilePadding;
    if (app.paddingX !== undefined) layoutProps.paddingX = app.paddingX;
    if (app.paddingY !== undefined) layoutProps.paddingY = app.paddingY;
    if (app.spacingBottom !== undefined) layoutProps.spacingBottom = app.spacingBottom;
    if (app.contentAlign !== undefined) layoutProps.contentAlign = app.contentAlign;
    if (Object.keys(layoutProps).length > 0) baseStyle.layout = layoutProps;

    if (app.bgColor) {
      baseStyle.appearance = { background: app.bgColor };
    }

    const styles: ResponsiveStyleSet = { base: baseStyle };
    const deskOv = overrideToStyleProps(overrides.desktop[sec.id]);
    const mobOv = overrideToStyleProps(overrides.mobile[sec.id]);
    if (deskOv) styles.desktop = deskOv;
    if (mobOv) styles.mobile = mobOv;

    const sectionNode: ElementNode = {
      id: sec.id,
      parentId: null,
      childIds: [],
      kind: "section",
      componentType: sec.type || "blank-full",
      componentVersion: 1,
      ...(sec.name ? { name: sec.name } : {}),
      props: deepClone(data),
      styles,
      state: {
        locked: Boolean(adv.locked || overrides.desktop[sec.id]?.locked),
        hidden: Boolean(adv.hidden || overrides.desktop[sec.id]?.hidden),
        hideOnDesktop: Boolean(lay.hideOnDesktop),
        hideOnMobile: Boolean(lay.hideOnMobile),
      },
    };

    nodes[sec.id] = sectionNode;
    collectAssetsFromTree(data, sec.id, "props", assets);
  }

  for (const el of freeElements) {
    if (!el || typeof el.id !== "string" || !el.id) continue;
    freeLayerNodeIds.push(el.id);

    const baseStyle: ElementStyleProps = {
      layout: {
        x: Number.isFinite(el.x) ? el.x : 0,
        y: Number.isFinite(el.y) ? el.y : 0,
        ...(el.cx !== undefined ? { cx: el.cx } : {}),
        ...(el.width !== undefined ? { width: el.width } : {}),
        ...(el.height !== undefined ? { height: el.height } : {}),
      },
    };

    const styles: ResponsiveStyleSet = { base: baseStyle };
    const deskOv = overrideToStyleProps(overrides.desktop[el.id]);
    const mobOv = overrideToStyleProps(overrides.mobile[el.id]);
    if (deskOv) styles.desktop = deskOv;
    if (mobOv) styles.mobile = mobOv;

    const freeProps: Record<string, unknown> = deepClone(el);
    const anim = overrides.desktop[el.id]?.anim ?? overrides.mobile[el.id]?.anim;

    const freeNode: ElementNode = {
      id: el.id,
      parentId: null,
      childIds: [],
      kind: mapFreeElementKind(String(el.kind || "container")),
      componentType: `free.${String(el.kind || "container")}`,
      componentVersion: 1,
      props: freeProps,
      styles,
      ...(anim ? { motion: { ...deepClone(anim) } } : {}),
      state: {
        locked: Boolean(overrides.desktop[el.id]?.locked),
        hidden: Boolean(overrides.desktop[el.id]?.hidden),
      },
    };

    nodes[el.id] = freeNode;
    collectAssetsFromTree(freeProps, el.id, "props", assets);
  }

  const homePage: PortfolioPageNode = {
    id: "page_home",
    slug: "/",
    title: typeof v1.title === "string" && v1.title.trim() ? v1.title : "Home",
    rootSectionIds,
    freeLayerNodeIds,
    nodes,
    groups,
    legacyOverrides: overrides,
    legacyRichTextMap: richTextMap,
    legacyInlineTextMap: inlineTextMap,
  };

  const sanitizedMotions = v1.motions ? sanitizeMotionDocumentSlice(v1.motions).slice : null;

  return {
    schemaVersion: PORTFOLIO_SCHEMA_VERSION_V2,
    documentId: options.documentId || "draft_local",
    meta: {
      title: typeof v1.title === "string" ? v1.title : "Untitled PortForYow",
      handle: typeof v1.handle === "string" ? v1.handle : "my-portfolio",
      description: options.description ?? "",
      templateId: options.templateId ?? null,
      creationMode: typeof v1.mode === "string" ? v1.mode : "blank",
      ...(typeof v1.paletteKey === "string" ? { paletteKey: v1.paletteKey } : {}),
      seo: {},
      surprisePrefs,
    },
    theme,
    layout: {
      shell,
      sidebarData,
    },
    pages: [homePage],
    assets,
    ...(sanitizedMotions && sanitizedMotions.bindings.length > 0 ? { motions: sanitizedMotions } : {}),
    settings: {
      reducedMotionRespect: true,
      exportStandaloneJs: true,
    },
  };
}

/**
 * Lossless V2 -> V1 bridge preserving 100% compatibility with existing Studio canvas,
 * Preview mode, and standalone vanilla HTML/CSS/JavaScript exporter throughout Phase 3.
 */
export function v2ToV1Snapshot(doc: PortfolioDocumentV2): EditorDocumentSnapshot {
  const page = doc.pages[0];
  const sections: SectionInstance[] = [];
  const freeElements: FreeElement[] = [];

  if (page) {
    for (const secId of page.rootSectionIds) {
      const node = page.nodes[secId];
      if (!node) continue;
      sections.push({
        id: node.id,
        type: node.componentType,
        ...(node.name ? { name: node.name } : {}),
        data: deepClone(node.props),
      });
    }

    for (const freeId of page.freeLayerNodeIds) {
      const node = page.nodes[freeId];
      if (!node) continue;
      const raw = deepClone(node.props) as Record<string, unknown>;
      const lay = node.styles.base.layout;
      freeElements.push({
        ...raw,
        id: node.id,
        kind: typeof raw.kind === "string" ? raw.kind : node.componentType.replace(/^free\./, ""),
        x: typeof lay?.x === "number" ? lay.x : Number(raw.x ?? 0),
        y: typeof lay?.y === "number" ? lay.y : Number(raw.y ?? 0),
        ...(typeof lay?.cx === "number" ? { cx: lay.cx } : {}),
        ...(typeof lay?.width === "number" ? { width: lay.width } : {}),
        ...(typeof lay?.height === "number" ? { height: lay.height } : {}),
      });
    }
  }

  return {
    mode: doc.meta.creationMode || "blank",
    title: doc.meta.title,
    handle: doc.meta.handle,
    paletteKey: doc.meta.paletteKey as EditorDocumentSnapshot["paletteKey"],
    theme: deepClone({ ...doc.theme, shell: doc.layout.shell }),
    sidebarData: deepClone(doc.layout.sidebarData),
    sections,
    freeElements,
    elementOverrides: deepClone(
      page?.legacyOverrides ?? {
        desktop: {},
        mobile: {},
      }
    ),
    richTextMap: deepClone(page?.legacyRichTextMap ?? {}),
    inlineTextMap: deepClone(page?.legacyInlineTextMap ?? {}),
    groups: deepClone(page?.groups ?? []),
    surprisePrefs: deepClone(doc.meta.surprisePrefs ?? {}),
    ...(doc.motions ? { motions: deepClone(doc.motions) } : {}),
  };
}

/**
 * Validates any raw portfolio JSON (V1 or V2), automatically migrating V1 -> V2
 * without mutating the input object.
 */
export function validateAndNormalizeDocument(
  raw: unknown,
  options: MigrateV1Options = {}
): DocumentValidationResult {
  const version = detectDocumentSchemaVersion(raw);
  if (version === "unknown") {
    return {
      ok: false,
      errors: ["Input is not a recognized PortForYow v1 or v2 portfolio document."],
    };
  }

  const candidate =
    version === 1 ? migrateV1ToV2(raw as Partial<EditorDocumentSnapshot>, options) : raw;

  const parsed = PortfolioDocumentV2Schema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`),
    };
  }

  return {
    ok: true,
    document: parsed.data as unknown as PortfolioDocumentV2,
    migratedFromVersion: version,
  };
}

/**
 * Deterministically extracts all stable `pf-asset://<uuid>` references from a V2 document
 * for atomic synchronization with `public.asset_references`.
 */
export function extractAssetReferencesFromDocumentV2(
  doc: PortfolioDocumentV2
): ExtractedDocumentAssetRef[] {
  const seen = new Set<string>();
  const out: ExtractedDocumentAssetRef[] = [];
  const dummyAssets: Record<string, DocumentAssetRef> = {};

  const addAll = (value: unknown, nodeId: string, prefix: string) => {
    const collected: ExtractedDocumentAssetRef[] = [];
    collectAssetsFromTree(value, nodeId, prefix, dummyAssets, collected);
    for (const ref of collected) {
      const dedupeKey = `${ref.assetId}|${ref.nodeId}|${ref.fieldPath}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        out.push(ref);
      }
    }
  };

  addAll(doc.layout.sidebarData, "layout_sidebar", "sidebarData");
  for (const page of doc.pages) {
    for (const [nodeId, node] of Object.entries(page.nodes)) {
      addAll(node.props, nodeId, "props");
    }
  }

  // Also include explicit SEO asset UUIDs if configured
  if (doc.meta.seo.ogImageAssetId) {
    const key = `${doc.meta.seo.ogImageAssetId}|meta|seo.ogImageAssetId`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ assetId: doc.meta.seo.ogImageAssetId, nodeId: "meta", fieldPath: "seo.ogImageAssetId" });
    }
  }
  if (doc.meta.seo.faviconAssetId) {
    const key = `${doc.meta.seo.faviconAssetId}|meta|seo.faviconAssetId`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ assetId: doc.meta.seo.faviconAssetId, nodeId: "meta", fieldPath: "seo.faviconAssetId" });
    }
  }

  return out;
}
