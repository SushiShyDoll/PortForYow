# PortForYow — Portfolio Engine & Canonical Document Model V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** `EditorDocumentSnapshot` (`src/types/editor.ts:176-190`) persisted in `public.portfolios.data` JSONB.

---

## 1. Problems with the Current Document Model (v1)

Audit of `src/types/editor.ts`, `src/stores/editorStore.ts`, `src/engines/canvas/sectionRenderer.ts`, and `src/engines/canvas/elementTargets.ts` revealed five structural limitations:

1. **No Schema Version Field**: `EditorDocumentSnapshot` has no `schemaVersion`, making forward-compatible migrations fragile.
2. **Untyped Section Payloads & Implicit Children**: `SectionInstance.data` is `Record<string, unknown>`. Child elements inside a section have **no canonical IDs in JSON** — their IDs (`${secId}__${cssClass}_${idx}`) are synthesized at runtime by DOM selector order in `elementTargets.ts`. Adding, reordering, or renaming CSS classes silently breaks `elementOverrides`, `inlineTextMap`, and `groups` references.
3. **Embedded Base64 Blobs**: Uploaded images are written directly as multi-MB `data:image/...` strings into `sections[].data` and `freeElements[].src`.
4. **Single-Page Assumption**: No `pages[]` array; multi-page portfolios (e.g., `/`, `/projects/:slug`, `/about`) cannot be represented cleanly.
5. **Rendering Drift**: The Studio canvas (`PortfolioCanvas.tsx` + `tagCanvasElements` + `applyOverrideToDom`), preview, and `standaloneExporter.ts` diverge because the document does not represent a canonical node tree.

---

## 2. Canonical Document Model (Schema v2.0)

`PortfolioDocumentV2` is a **pure JSON, versioned, Zod-validated document** that serves as the single source of truth across the Editor, Preview, Published Hosting, Standalone Export, Version History, and Meyu AI.

### 2.1 Top-Level Document Contract

```ts
export interface PortfolioDocumentV2 {
  schemaVersion: 2;
  documentId: string;            // Matches portfolios.id (UUID)
  meta: PortfolioMeta;
  theme: PortfolioThemeV2;
  layout: PortfolioShellConfig;  // Standard top-down vs Sticky Sidebar
  pages: PortfolioPageNode[];    // Ordered pages (MVP starts with 1 home page)
  assets: Record<string, DocumentAssetRef>; // Normalized asset manifest (NO binary data!)
  settings: PortfolioRuntimeSettings;
}

export interface PortfolioMeta {
  title: string;
  handle: string;
  description: string;
  templateId: string | null;
  creationMode: "blank" | "template" | "surprise" | "ai";
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    ogImageAssetId?: string;
    faviconAssetId?: string;
    noIndex?: boolean;
  };
  surprisePrefs?: Record<string, unknown>;
}
```

### 2.2 Normalized Node Tree (Pages → Sections → Components → Nested Elements)

Every page stores an ordered list of `sectionIds`, and every section owns a deterministic tree (stored either as a flat normalized `nodes: Record<NodeId, ElementNode>` map per page with `parentId` + `childIds[]` for `O(1)` lookup, patch-based undo, and safe move/reparent operations):

```ts
export type NodeId = string; // Stable opaque ULID/UUID-short, e.g. "nd_01J..."

export interface PortfolioPageNode {
  id: string;
  slug: string;                  // "/" for home page
  title: string;
  rootSectionIds: NodeId[];      // Canonical section order
  freeLayerNodeIds: NodeId[];    // Freeform canvas elements
  nodes: Record<NodeId, ElementNode>;
  groups: ElementGroupV2[];
}

export interface ElementNode {
  id: NodeId;
  parentId: NodeId | null;
  childIds: NodeId[];
  kind: ElementNodeKind;         // "section" | "container" | "text" | "heading" | "button" | "image" | "video" | "icon" | "card" | "divider" | "form" | "motion" | "embed"
  componentType: string;         // Registry key, e.g. "hero-noir", "zen-portrait", "cta-pill"
  componentVersion: number;      // Enables safe component migrations
  name?: string;                 // User display label in Component Tree
  slot?: string;                 // Semantic role within parent section (e.g. "portrait", "headline", "cta")
  props: Record<string, unknown>;// Validated per-component typed props (content, href, videoSource, etc.)
  styles: ResponsiveStyleSet;    // Base + desktop/mobile overrides
  motion?: MotionConfig;         // Serializable animation definition (see MOTION_ENGINE.md)
  interactions?: InteractionBinding[]; // Declarative safe actions (scrollTo, toggleAccordion, copyEmail, filterList)
  state: {
    locked?: boolean;
    hidden?: boolean;
    hideOnDesktop?: boolean;
    hideOnMobile?: boolean;
  };
}
```

### 2.3 Responsive Styling & Asset Reference Contracts

```ts
export interface ResponsiveStyleSet {
  base: ElementStyleProps;
  desktop?: Partial<ElementStyleProps>;
  mobile?: Partial<ElementStyleProps>;
}

export interface ElementStyleProps {
  layout?: {
    x?: number;
    y?: number;
    cx?: number;
    width?: number | string;
    height?: number | string;
    colSpan?: number;
    desktopMaxWidth?: "full" | "wide" | "standard" | "narrow";
    mobileWidth?: "full" | "compact";
    paddingX?: number;
    paddingY?: number;
    spacingBottom?: number;
    contentAlign?: "auto" | "left" | "center" | "right";
    zIndex?: number;
  };
  transform?: {
    rotate?: number;
    scale?: number;
    flipX?: boolean;
    flipY?: boolean;
  };
  appearance?: {
    opacity?: number;
    color?: string;
    background?: string;
    borderColor?: string;
    borderWidth?: number;
    borderStyle?: "solid" | "dashed" | "dotted" | "none";
    corners?: CornersConfig;     // Reuses existing CornersConfig verbatim!
    shadow?: string;
  };
  typography?: {
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: number | string;
    italic?: boolean;
    uppercase?: boolean;
    letterSpacing?: number;
    lineHeight?: number;
    textAlign?: "left" | "center" | "right" | "justify";
  };
}

/**
 * Stable, non-expiring asset reference stored inside portfolio JSON.
 * Presigned URLs are NEVER persisted in PortfolioDocumentV2.
 */
export interface DocumentAssetRef {
  assetId: string;               // UUID referencing public.assets.id (or platform asset ID)
  kind: "image" | "video" | "motion" | "icon";
  source: "r2_user" | "r2_platform" | "external_url" | "legacy_base64";
  externalUrl?: string;          // Only for approved external URLs (e.g. YouTube/Vimeo/Unsplash)
  alt?: string;
  focalPoint?: { x: number; y: number };
  objectFit?: "cover" | "contain" | "fill";
}
```

**No Binary Blobs Rule:**
- Newly uploaded images/videos/motion files are **never** stored as Base64 inside `PortfolioDocumentV2`. Nodes reference `assetId` (e.g., `props.assetRef = { assetId: "ast_..." }`), and `document.assets[assetId]` lists all referenced assets for O(1) asset reference tracking, preloading, publishing, and export bundling.
- Existing Base64 images remain readable via `source: "legacy_base64"` during the transition window until migrated to Cloudflare R2 (see [ASSET_ENGINE.md](./ASSET_ENGINE.md#9-existing-base64-asset-migration-plan)).

---

## 3. Portfolio Document Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Created: Blank / Template / Surprise Me / AI
    Created --> DraftLoaded: Validate + Migrate (v1 -> v2)
    DraftLoaded --> DirtyDraft: Validated Command Applied
    DirtyDraft --> DraftLoaded: Debounced Autosave / Manual Save
    DirtyDraft --> DirtyDraft: Undo / Redo (Patch Stack)
    DraftLoaded --> VersionSnapshot: Manual Checkpoint / Pre-AI / Pre-Publish
    VersionSnapshot --> DraftLoaded: Non-Destructive Restore
    DraftLoaded --> PublishedSnapshot: Publish (Freeze Immutable Snapshot + Resolve Assets)
    PublishedSnapshot --> Unpublished: Unpublish / Archive
    PublishedSnapshot --> PublishedSnapshot: Rollback to Prior Snapshot
    DraftLoaded --> ExportedBundle: Standalone HTML / ZIP Export
```

---

## 4. Schema Validation, Versioning & Backward-Compatible Migration

### 4.1 Validation Boundary
- Every document loaded from Supabase, imported, restored from a snapshot, or produced by Meyu AI passes through `validatePortfolioDocument(raw)` powered by **Zod** (recommended lightweight runtime validator; see [DECISION_LOG.md](./DECISION_LOG.md)).
- Validation enforces:
  - Strict `schemaVersion` check and migration pipeline (`migrateDocument(raw)`).
  - Structural integrity: every `rootSectionIds` and `childIds` target exists in `nodes`; no parent-child cycles; unique `NodeId`s.
  - Sanitized values: safe CSS color/length formats, allowed URL protocols (`https:`, `mailto:`, `tel:`, `#anchor`), bounded numeric ranges (opacity `0..100`, corner radii `0..999px` / `0..50%`).

### 4.2 Non-Breaking Migration Strategy (v1 → v2)
Existing `EditorDocumentSnapshot` rows in `public.portfolios.data` have no `schemaVersion` field (treated as `schemaVersion: 1`).

1. **Incremental Adapter Phase (Phase 1–3)**:
   - Keep `v1` fully readable via a pure deterministic `migrateV1ToV2(v1: EditorDocumentSnapshot): PortfolioDocumentV2` converter.
   - Preserve existing `section.id`, `section.type`, `section.name`, `theme`, `sidebarData`, `freeElements`, `corners`, and `groups`.
   - Map legacy DOM-keyed `elementOverrides[device]["secId__key_0"]` and `inlineTextMap` onto stable v2 child node slots using a deterministic slot mapping table derived from `elementTargets.ts`.
   - Wrap existing `data:image/...` strings into `DocumentAssetRef` entries with `source: "legacy_base64"` so zero existing portfolios break before R2 migration runs.
2. **Idempotent Chain**: Future versions (`v2 → v3 → ...`) register sequential pure functions in `MIGRATIONS: Record<number, MigrationFn>`, always tested with golden fixture snapshots.
3. **Dual-Read Safety Window**: Until Phase 3 rollout is verified, snapshots can store `schemaVersion: 2` while retaining a `portfolio_versions` backup of the pre-migration `v1` JSONB for instant rollback.

---

## 5. Shared Rendering Contract

To guarantee **pixel and behavioral parity** across all four environments, PortForYow V2.0 defines a single **Shared Rendering Contract**:

```ts
export type RenderTarget = "editor" | "preview" | "published" | "export";

export interface PortfolioRenderContext {
  target: RenderTarget;
  device: "desktop" | "mobile";
  document: PortfolioDocumentV2;
  resolveAssetUrl: (assetId: string) => string; // Presigned URL in editor/preview, CDN URL in published, relative "./assets/..." in export
  reducedMotion: boolean;
  interactive: boolean; // false in "editor" (except edit-only chrome), true in "preview" | "published" | "export"
}
```

| Environment | Renderer Execution | Asset URL Resolver | Editor Chrome / Handles | Interactive Widgets |
| :--- | :--- | :--- | :--- | :--- |
| **Editor Canvas** | React `<PortfolioRenderer target="editor" />` | Short-lived private R2 presigned GET URLs (cached in memory) | Rendered in sibling overlay layer (never inside document DOM) | Gated (disabled until Preview) |
| **Studio Preview** | Same `<PortfolioRenderer target="preview" />` | Same presigned GET URLs | Completely omitted | Enabled (accordions, tabs, filters, theme toggle, video) |
| **Published Portfolio** | Server/Edge SSR via `renderToStaticMarkup` + lightweight hydration/runtime | Public CDN / published-snapshot asset URLs | Completely omitted | Enabled |
| **Exported HTML / ZIP** | Same `renderToStaticMarkup` + extracted portfolio-only CSS + offline runtime JS | Relative `./assets/<id>.<ext>` (ZIP) or bundled/public URLs (single HTML) | Completely omitted | Enabled (offline-compatible) |

### Why Moving Off `dangerouslySetInnerHTML` Matters
- **Fixes Export Overrides Permanently**: Every node renders with its canonical `data-node-id={node.id}` directly in JSX across editor, preview, published, and export — no post-hoc `tagCanvasElements()` DOM scanning.
- **Eliminates Stored XSS**: React automatically escapes text and attributes; URLs and styles are validated by domain sanitizers before reaching JSX props.
- **Unlocks Fine-Grained Performance**: Individual sections and components wrap in `React.memo`, so editing one headline or dragging one corner re-renders only that node instead of rebuilding 1,763 lines of HTML strings.
- **Incremental Adoption**: Templates can migrate from legacy HTML rendering to pure React section components in tranches (starting with shared primitives + top templates), guarded by visual regression snapshots (see [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)).
