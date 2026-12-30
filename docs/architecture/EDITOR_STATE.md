# PortForYow — Editor & State Architecture V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** `src/stores/editorStore.ts` (1,136 lines), `src/features/editor/sectionManager.ts`, `src/features/meyu/commandBus.ts`, `src/features/editor/useStudioCloud.ts`, `src/engines/canvas/PortfolioCanvas.tsx` (2,370 lines).

---

## 1. Current State Problems Identified in Audit

1. **Monolithic Store Mixing Persistent & Transient State**: `editorStore.ts` combines canonical document data (`sections`, `theme`, `freeElements`, `elementOverrides`) with transient UI state (`activeDrawerPanel`, `launcherOpen`, `toast`, `selectedElementIds`, `cornerEditMode`, `canvasZoom`, `syncStatus`) in a single store, causing broad subscriber invalidation.
2. **Expensive Full-Document Deep-Clone Undo (`MAX_HISTORY = 60`)**: Every `recordHistory()` call runs `JSON.parse(JSON.stringify(snapshot))` and compares full serialized JSON strings (`editorStore.ts:73-75, 310-312`). With Base64 images present, this duplicates tens/hundreds of megabytes in RAM.
3. **Fragmented Mutation Paths**: Manual edits call `editorStore` actions directly, section actions route through `sectionManager.ts`, and Meyu routes through `commandBus.ts` (which calls `useEditorStore.setState` directly, bypassing locked checks and orphan pruning in places).
4. **Missing Autosave & Unsaved Guard**: Only manual save exists (`useStudioCloud.ts`), with a duplicate `Ctrl/Cmd+S` listener in `StudioPage.tsx:107-111` and `useStudioCloud.ts:238-247`.
5. **Inconsistent Transaction Batching**: Corner preview handles and scrubbable inputs properly commit 1 undo step per drag, while several range sliders (`StudioInspector.tsx:487,614,628`, `SelectionFloatBar.tsx:674,718,751`) record a history entry on every `onChange` tick.

---

## 2. State Partitioning: Persistent vs. Transient

Keep **Zustand 5** (already installed, zero-boilerplate selectors, React 19 compatible, small bundle footprint) and add **Immer** (`immer` — justified below) for immutable structural sharing and RFC 6902 inverse patches.

| Store / Slice | Lifespan | Contents | Triggers Autosave? | Recorded in Undo/Redo? |
| :--- | :--- | :--- | :--- | :--- |
| **`documentStore`** (Persistent) | Synced to Supabase `portfolios.data` | `PortfolioDocumentV2` (`meta`, `theme`, `layout`, `pages`, `assets`, `settings`), `revision` counter | Yes (debounced) | Yes (via Command Bus) |
| **`historyStore`** (Session) | Per editing session | Patch-based `undoStack` / `redoStack` (`EditorTransaction[]`), active open transaction buffer | No | Is the Undo/Redo engine |
| **`selectionStore`** (Transient) | Ephemeral UI | Unified `SelectionState`: `{ kind: "none" \| "section" \| "element" \| "multi" \| "sub-part", sectionId, nodeIds[], subPart, hoveredNodeId, hoveredSectionId, activeCorner, cornerEditMode }` | No | Optional selection snapshot restored cleanly on Undo/Redo |
| **`viewportStore`** (Transient) | Ephemeral UI | `device` (`desktop`/`mobile`), `mode` (`edit`/`preview`/`audit`), `zoom`, `pan`, `snapGuides`, `marqueeRect`, `touchSelectMode`, `activeDrawerPanel`, `inspectorFocusTarget`, `modals`, `toasts` | No | No |
| **`syncStore`** (Transient) | Session persistence | `portfolioId`, `syncStatus` (`idle`/`dirty`/`saving`/`saved`/`offline`/`error`), `lastSavedAt`, `lastSavedRevision`, `pendingConflict` | Coordinates autosave | No |

### Dependency Evaluation: `immer` (+ `zod`)
- **Why `immer` (~5 KB gzipped) is justified**: Enables structural sharing on deeply nested normalized `PortfolioDocumentV2` updates AND emits compact forward/inverse patches (`produceWithPatches`) so a 60-step (or 200-step) undo stack stores **kilobytes of diffs** instead of 60 full copies of the entire portfolio!
- **Why `zod` (~14 KB gzipped) is justified**: Shared runtime schema validation across client document migrations, AI structured command validation, and Cloudflare Worker API request validation — eliminating drift between TypeScript types and runtime checks.
- **Not Recommended**: Redux Toolkit (unnecessary boilerplate when Zustand is already adopted), MobX (proxy paradigm split), CRDTs/Yjs (premature until real-time multiplayer editing is on the roadmap).

---

## 3. Unified Command & Transaction Architecture

Every mutation to `PortfolioDocumentV2` — whether triggered by canvas drag, resize, rotate, corner scrub, right-panel property edit, keyboard nudge/delete, duplicate, grouping, or **Meyu AI** — MUST execute through a single **Command Bus**.

### 3.1 Command & Transaction Types

```ts
export type CommandSource = "manual" | "shortcut" | "inspector" | "ai" | "system";

export interface EditorCommand {
  type:
    | "node.updateProps"
    | "node.updateStyle"
    | "node.moveBatch"
    | "node.resize"
    | "node.rotate"
    | "node.updateCorners"
    | "node.updateMotion"
    | "node.add"
    | "node.duplicate"
    | "node.delete"
    | "node.reparent"
    | "node.reorder"
    | "node.setLock"
    | "node.setVisibility"
    | "section.add"
    | "section.move"
    | "section.duplicate"
    | "section.delete"
    | "section.rename"
    | "group.create"
    | "group.ungroup"
    | "theme.update"
    | "meta.update"
    | "asset.attach"
    | "asset.detach"
    | "template.apply";
  payload: Record<string, unknown>;
}

export interface EditorTransaction {
  id: string;
  label: string;                 // Human-readable for History / Undo toast (e.g. "Adjust Top-Left Corner")
  source: CommandSource;
  timestamp: number;
  forwardPatches: Patch[];
  inversePatches: Patch[];
  selectionBefore: SelectionSnapshot;
  selectionAfter: SelectionSnapshot;
}
```

### 3.2 Continuous Interaction Transactions (Drag / Resize / Rotate / Scrub / Slider)

To ensure zero jank during pointer interactions and **exact single-step Undo/Redo**:
1. **`beginTransaction(label, source)`**: Captures `selectionBefore` and marks an open transaction.
2. **Live Preview Frames (`applyPreviewPatch` / GPU transform)**:
   - For high-frequency canvas drags/rotates, continue using pure GPU `translate3d` / CSS custom properties during pointermove (as already implemented cleanly in `PortfolioCanvas.tsx:983-1006`) without running React reconciliation or JSON serialization.
   - For live style scrubs (corners, opacity, font size, sliders), update `documentStore` with `recordHistory: false` throttled to `requestAnimationFrame` while accumulating diffs against the transaction baseline.
3. **`commitTransaction()`** (on `pointerup` / input commit): Computes a **single consolidated forward + inverse patch pair** from baseline → final state, pushes **1 `EditorTransaction`** onto `historyStore`, increments `documentStore.revision`, and marks `syncStore` dirty.
4. **`cancelTransaction()`** (on `Escape` or `pointercancel`): Applies the inverse patch to restore the exact pre-drag baseline with zero history pollution and preserves active selection.

### 3.3 Editor Command Lifecycle Diagram

```mermaid
sequenceDiagram
    participant Actor as User / Shortcut / Meyu AI
    participant Bus as Command Bus
    participant Guard as Lock & Schema Validator
    participant Doc as Document Store (Immer)
    participant Hist as History Store (Patches)
    participant Sync as Autosave Controller
    participant UI as Canvas & Inspector

    Actor->>Bus: dispatch(commands[], { source, label, atomic: true })
    Bus->>Guard: Validate schema, node existence, lock state
    alt Validation Failed (Locked / Invalid)
        Guard-->>Actor: Rejected with structured reason
    else Valid
        Guard->>Doc: Apply commands via produceWithPatches
        Doc-->>Bus: { nextDoc, forwardPatches, inversePatches }
        Bus->>Doc: Commit nextDoc & increment revision
        Bus->>Hist: Push single atomic EditorTransaction
        Bus->>Sync: Mark dirty & schedule debounced autosave (1.5s)
        Doc-->>UI: Selective Zustand selector notifications
        UI-->>Actor: Immediate visual update + optional undo receipt
    end
```

---

## 4. Visual Editor Interaction Capabilities

| Capability | Architectural Pattern |
| :--- | :--- |
| **Nested Selection & Sub-Part Selection** | Canonical `NodeId` tree allows clicking any child component, clicking up to parent section (`Esc` or breadcrumb), or selecting sub-parts (`text`/`icon`/`container`) without DOM heuristics. |
| **Drag, Resize, Rotate & Snapping** | Dedicated gesture hooks (`useCanvasDrag`, `useCanvasResize`, `useCanvasRotate`, `useCornerDrag`) operating in unscaled canvas coordinates; snapping computes alignment against sibling bounding boxes cached at pointerdown (never querying DOM per frame). |
| **Grouping & Multi-Selection** | Groups stored canonically in `page.groups`; multi-selection resolves shared capabilities and `Mixed` indicators via pure domain selectors (`resolveSharedProps`), matching the pattern proven in `CornersInspectorSection.tsx`. |
| **Locking & Layer Management** | Checked centrally in Command Bus `Guard` so neither canvas drags, inspector edits, shortcuts, nor Meyu AI can mutate locked nodes or children of locked sections. |
| **Responsive Overrides** | `node.styles.desktop` and `node.styles.mobile` inherit from `node.styles.base`; editing in Mobile viewport writes only to `styles.mobile` unless user chooses "Apply to All Breakpoints". |
| **Keyboard Shortcuts** | Single centralized `useEditorShortcuts` registry (resolving the current duplicate `Ctrl+S` bug), automatically suppressed while typing inside `<input>`, `<textarea>`, or `[contenteditable="true"]`. |
| **Edit / Preview / Audit Modes** | Explicit `viewportStore.mode` (`"edit" | "preview" | "audit"`). Audit mode overlays non-destructive accessibility, contrast, missing alt-text, broken link, and mobile overflow diagnostics without modifying the document. |

---

## 5. Autosave, Persistence & Conflict Protection

1. **Debounced Autosave**: When `documentStore.revision > syncStore.lastSavedRevision`, `AutosaveController` schedules a save after `1,500 ms` of idle time (with a `10,000 ms` max-wait flush during continuous editing), skipping while an interactive drag transaction is open.
2. **Optimistic Concurrency Control**: Every save includes `expected_updated_at` (or monotonically increasing `doc_revision` column in Postgres) to prevent two open browser tabs from silently overwriting each other. On mismatch, surface a non-destructive conflict resolution prompt ("Keep Local" / "Reload Remote" / "Save as Copy").
3. **Offline & Unauthenticated Safety**:
   - Store unsaved local drafts in **IndexedDB** (not `sessionStorage`, which caps at ~5 MB and silently drops drafts).
   - Register a `beforeunload` warning whenever `syncStatus === "dirty" || syncStatus === "saving"`.
4. **Undo/Redo Selection Preservation**: Unlike current `editorStore.ts` (which clears `selectedElementIds` on Undo/Redo), restoring `transaction.selectionBefore` / `selectionAfter` keeps the inspector focused on the element just undone/redone.

---

## 6. Performance Strategy for Large Portfolios

Target budget: **60 fps (`< 16.6 ms` frame time)** during pointer drags/scrubs and **`< 50 ms`** inspector updates on portfolios with 15+ sections and 250+ elements.

1. **Per-Section & Per-Node Memoization**: Render sections as memoized React components keyed by `node.id` subscribing only to their own slice (`useDocumentStore(s => s.doc.pages[0].nodes[id])`).
2. **Zero Full-Document Serialization on Interactive Edits**: Patch-based Immer undo eliminates `JSON.stringify` equality checks during editing; serialization happens only during debounced cloud save and export.
3. **Eliminate Layout Thrashing**: Batch all DOM measurements (`getBoundingClientRect`) into a single `ResizeObserver` / `requestAnimationFrame` measurement cache (`useNodeBoundsCache`) rather than calling `getComputedStyle` independently in 5 components.
4. **Virtualize / Lazy-Render Heavy Off-Screen Media**: Native `loading="lazy"` and `decoding="async"` on portfolio images; lazy-load heavy inspector sub-panels and template preview thumbnails.
5. **Code-Split Studio Bundles**: Extract `standaloneExporter` and future `jszip` / `lottie-web` into dynamic `import()` chunks so initial Studio load drops well below 300 KB gzipped.
