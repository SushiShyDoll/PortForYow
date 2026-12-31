# PortForYow — Component & Template Engine V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** `src/engines/canvas/elementTargets.ts`, `src/engines/canvas/cornerEngine.ts`, `src/engines/canvas/sectionRenderer.ts`, `src/features/editor/sectionFactory.ts`, `src/features/editor/StudioLeftDrawer.tsx`, `src/features/portfolios/templateData.ts`, `src/features/portfolios/templateRegistry.ts`, `src/features/portfolios/palettes.ts`, `src/features/marketing/ShowcaseCardFrame.tsx`.

---

## 1. Current Coupling & Drift Issues Found in Audit

1. **Fragmented Template & Section Definitions**:
   - Template metadata lives in `templateData.ts` (2,462 lines), legacy aliases in `templateRegistry.ts`, section builders in `sectionFactory.ts` (1,186 lines), HTML markup in `sectionRenderer.ts` (1,763 lines), mini-card previews in `ShowcaseCardFrame.tsx` (448 lines), and category listings in `StudioLeftDrawer.tsx` (1,247 lines).
   - Because there is no single registry binding section `type` strings across these files, drift bugs occur (e.g., `StudioLeftDrawer.tsx:110` registers `"blank-section"` while `sectionFactory.ts` and `sectionRenderer.ts` expect `"blank-full"`, causing broken blank sections).
2. **Component Capabilities Scattered Across UI & DOM Heuristics**:
   - `cornerEngine.ts` maintains a 105-class token list (`SUPPORTED_CONTAINER_CLASS_TOKENS`) to guess whether a DOM node supports corners.
   - `SelectionFloatBar.tsx:58-67` uses a separate heuristic (`isPureText`) to choose toolbar mode.
   - `StudioInspector.tsx` renders property groups based on mixed checks against `primaryFree`, tag names, and DOM metrics.
3. **Hardcoded External Unsplash Hotlinks in Templates**:
   - `templateData.ts:3-26` hotlinks external Unsplash URLs for portraits and project covers. If Unsplash rate-limits, removes, or changes URLs, templates break and offline exports degrade.

---

## 2. Unified Component Engine

### 2.1 Component Definition Contract

Every built-in component (and every section template) is registered once in `ComponentRegistry` with explicit schema, capabilities, defaults, and renderer:

```ts
export interface ComponentCapabilities {
  editableText: boolean;
  typography: boolean;
  fillAndBorder: boolean;
  corners: boolean;           // Replaces class-name guessing in cornerEngine.ts!
  shadowAndEffects: boolean;
  motion: boolean;
  mediaSource: "none" | "image" | "video" | "motion" | "icon";
  resizable: "both" | "width" | "none";
  rotatable: boolean;
  acceptsChildren: boolean;
  allowedChildKinds?: ElementNodeKind[];
  subParts?: Array<"container" | "text" | "heading" | "body" | "icon" | "media">;
}

export interface ComponentDefinition<TProps = Record<string, unknown>> {
  type: string;               // Stable canonical key, e.g. "core.button", "section.hero.noir"
  version: number;            // Incremented on breaking prop schema changes
  displayName: string;
  category: "section" | "layout" | "typography" | "media" | "interactive" | "decorative";
  icon: string;
  capabilities: ComponentCapabilities;
  propsSchema: ZodSchema<TProps>;
  defaultProps: TProps;
  defaultStyles: ResponsiveStyleSet;
  themeBindings?: Record<string, ThemeTokenKey>; // e.g. { "appearance.background": "surface", "typography.fontFamily": "headingFont" }
  migrateProps?: (oldVersion: number, props: Record<string, unknown>) => TProps;
  render: ComponentRenderer<TProps>; // Pure React component shared by Editor, Preview, Publish, Export
}
```

### 2.2 Capability-Driven Inspector & Toolbar Resolution
- **Single-Element Selection**: Inspector queries `ComponentRegistry.get(node.componentType).capabilities` to mount only applicable property groups (`Typography`, `Style & Colors`, `Corners`, `Media / Video`, `Motion`, `Position & Size`, `Interactions`).
- **Sub-Component Selection**: Selecting a sub-part (e.g. `text` inside a button) resolves the sub-part's capability subset so container-only properties like `Corners` remain hidden for text sub-parts while staying visible for `container`.
- **Multi-Selection**: Computes the intersection of `capabilities` across all selected nodes and renders shared property controls with `"Mixed"` indicators (extending the proven architecture of `CornersInspectorSection.tsx`).
- **Component Duplication & Versioning**: Duplicating any component performs a pure structural clone via the registry, generating fresh `NodeId`s for the node and every descendant while preserving `componentType`, `componentVersion`, `props`, `styles`, `motion`, and asset references.

---

## 3. Unified Template Engine

### 3.1 Single Source of Truth for Templates

All 15 existing PortForYow portfolio worlds (Noir Monochrome, Kinetic Gallery, Retro Desktop OS, Editorial Broadsheet, Liquid Glass Aurora, Bento Grid Hub, Sticky Sidebar Dev, Swiss Archive Index, Masonry Visual Wall, 50/50 Dual Identity, Terminal CLI, Neo-Brutalist Zine, Wabi-Sabi Zen, Polaroid Desk, Cyber-HUD) plus future templates and user-created templates are defined in one canonical **Template Registry**:

```ts
export interface TemplateDefinition {
  id: string;                     // Canonical stable ID, e.g. "wabi-sabi-zen"
  legacyAliases?: string[];       // Preserves existing templateRegistry.ts legacy redirects
  name: string;
  tagline: string;
  category: TemplateCategory;     // "minimal" | "editorial" | "developer" | "visual" | "experimental" | "business"
  disciplines: string[];          // Used by Marketing showcase filters & Surprise Me matching
  shell: "standard" | "sidebar";
  defaultPaletteKey: string;
  requiredComponentTypes: string[];
  minSchemaVersion: number;
  previewAssetId?: string;        // Hosted on Cloudflare R2 platform/images/
  previewConfig: TemplatePreviewDescriptor; // Drives Dashboard, Launcher & Marketing cards from ONE source
  isSystem: boolean;              // true for SWI templates; false for future user-created templates
  ownerId?: string;               // Populated for future user templates
  buildDocument: (seed: TemplateBuildSeed) => PortfolioDocumentV2;
}
```

### 3.2 Eliminating Coupling Across Workflows

| Surface | Current Source | Target V2.0 Source |
| :--- | :--- | :--- |
| **Marketing Showcase** | `MarketingPage.tsx` + `ShowcaseCardFrame.tsx` + `templateData.ts` | Reads `TemplateRegistry.listPublic()` |
| **Dashboard Create Modal** | `PortfolioModals.tsx` + `templateRegistry.ts` | Reads `TemplateRegistry.listPublic()` |
| **Studio Launcher & Templates Drawer** | `StudioLauncher.tsx` + `StudioLeftDrawer.tsx` + `templatePreviewGraphic.ts` | Reads `TemplateRegistry.listPublic()` |
| **Blank Canvas Creation** | Hardcoded empty state + `sectionFactory.ts` | `TemplateRegistry.createBlankDocument(shell, palette)` |
| **Surprise Me Generator** | `sectionFactory.ts` (`buildSurpriseMePortfolio`) | Declarative `SurpriseMeComposer` selecting compatible template + palette + typography + section blocks from `TemplateRegistry` and `SectionCatalog` |
| **Meyu AI Template Switching** | `ARCH_TO_TEMPLATE` map in `regexCommandParser.ts:44-60` | Queries `TemplateRegistry.findByKeywordOrId()` dynamically |

### 3.3 Section Library Integrity
- Section catalog entries in `StudioLeftDrawer` are generated directly from `ComponentRegistry.listByCategory("section")` rather than a hand-typed duplicate list — making mismatched IDs like `"blank-section"` vs `"blank-full"` impossible at compile time.
- **Template Media Independence**: Replace external Unsplash hotlinks in `templateData.ts` with curated SWI platform assets stored in Cloudflare R2 under `platform/images/` (referenced via stable platform `assetId`s), ensuring zero broken template images, consistent licensing, and fast CDN caching.

---

## 4. Theme Inheritance & Responsive Behavior

1. **CSS Custom Property Token Layer**: Every template inherits a standardized set of theme tokens (`--pf-bg`, `--pf-surface`, `--pf-text`, `--pf-muted`, `--pf-accent`, `--pf-on-accent`, `--pf-border`, `--pf-radius`, `--pf-font-heading`, `--pf-font-body`, `--pf-font-serif`, `--pf-font-mono`).
2. **Token-vs-Override Precedence**:
   - Uncustomized component styles bind to theme tokens (`themeBindings`), so switching palettes or font pairings updates the entire portfolio immediately.
   - Explicit per-component style overrides (`node.styles.base` / `desktop` / `mobile`) override theme tokens cleanly and can be reset back to inherited theme defaults at any time.
3. **Future User-Created Templates**: Because a `TemplateDefinition` produces a standard `PortfolioDocumentV2` and references only registered `ComponentDefinition`s and asset IDs, saving any user portfolio as a reusable private (or marketplace) template requires only stripping personal PII/handles and persisting a `templates` row in PostgreSQL (see [DATABASE_DESIGN.md](./DATABASE_DESIGN.md)).
