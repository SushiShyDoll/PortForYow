# PortForYow — Phase 5 Manual QA Guide (`PHASE5_MANUAL_QA.md`)

## 1. Environment & Launch Instructions

- **Authoritative Worktree:** `C:/Users/kobel/.gemini/antigravity/worktrees/PortForYow/motion_engine`
- **Git Branch:** `feat/motion-engine`
- **Phase 4 Frozen Reference (Untouched):** `C:/Users/kobel/.gemini/antigravity/worktrees/PortForYow/studio_right_panel_features` (`feat/component-customization` @ `cbfe2f8`)
- **Zero Production Impact:** All verification runs locally (`npm run dev` / `npm run preview`). Do not push, merge to `main`, or run live Supabase/R2 writes during manual QA.

### How to Start Local Testing
```powershell
cd C:\Users\kobel\.gemini\antigravity\worktrees\PortForYow\motion_engine
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Recommended Representative Templates for Testing
1. **Wabi-Sabi Zen** (`/studio?template=wabi-sabi-zen`) — Warm archival cream editorial monograph with tall below-the-fold sections (`Built Monographs`). Best for **Silk Curtain**, **Paper Burn Reveal**, **Ink Spreading**, **Poster Peel**, and **Petal Dispersion**.
2. **Bento Grid Hub** (`/studio?template=bento-hub`) — Crisp light card grid with high-contrast accent pills. Best for **Glass Shatter Reveal**, **Camera Shutter**, **Circular Iris Reveal**, and **Magnetic Lift**.
3. **Terminal CLI Shell** (`/studio?template=terminal-cli`) — Dark monochrome developer shell. Best for **CRT Transition**, **Digital Glitch**, **Scanline Sweep**, **Sword Slash Reveal**, and **Manga Panel Wipe**.
4. **Swiss Index** (`/studio?template=swiss-index`) — Best for verifying **Section Child Stagger**, **Golden Light Sweep**, **Undo/Redo**, and **Desktop/Mobile** layout overrides.

---

## 2. Structured Manual QA Checklist (Sections A–O)

### Section A — Motion Library Discovery, Filters & Visual Previews
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| A1 | Open Studio (`/studio?template=wabi-sabi-zen`) -> click **Animate** tab on left rail. | Compact sticky filter header stays accessible while scrolling. 2-column card grid renders cleanly with zero clipped/truncated titles. | |
| A2 | Test Target Tabs: `All`, `Component`, `Section`, `Asset`. | `Section` displays collapsible **Reveals (10)**, **Transitions (6)**, **Ambient (3)** plus an `All` flat toggle. `Asset` displays the honest scheduled placeholder notice (Motion Assets deferred post-manual-QA / Checkpoint 5.6; no fake cards). | |
| A3 | Test Style dropdown (`Anime & Manga`, `Elegant & Luxury`, `Cinematic & VFX`, `Editorial`, `Retro & Y2K`, `Organic`) combined with search input (`"burn"`, `"peel"`, `"silk"`). | Filters combine cleanly; every single one of the 6 collections has live implemented presets. | |
| A4 | Hover, focus via Tab, and click the `▶` touch preview button on procedural cards (`Glass Shatter Reveal`, `Paper Burn Reveal`, `Ink Spreading`, `Poster Peel`). | Live Canvas 2D preview plays ONLY on the hovered/focused card, then settles cleanly back to its crisp signature mid-frame (no blank wireframe flip-back, no idle looping across all cards). | |
| A5 | Select a section while `Component` filter is active. | Contextual mismatch bar appears (`Section selected -> Section Effects →`) and switches cleanly on click. | |

### Section B — Drag-and-Drop, Click-to-Apply & Overlap Resolution
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| B1 | Drag `Editorial Rise` onto a Hero headline component. | Valid component boundary highlights; dropping selects the component, opens contextual Motion Inspector, and plays a non-destructive one-shot preview. | |
| B2 | Drag a **Section** effect (`Paper Burn Reveal`) onto an individual component, and drag a **Component** effect onto a locked section. | Incompatible / locked targets highlight as invalid and reject cleanly with helpful feedback. | |
| B3 | Apply `Silk Curtain` to a section, then click `Paper Burn Reveal` on the same section. | Plain-language **Animation Overlap** banner appears (`Replace current` / `Play after` / `Play together` / `Cancel`) without developer jargon. | |
| B4 | Click an already-applied preset card again. | Selects the existing motion in the inspector without creating duplicate bindings or confusing errors. | |

### Section C — Silk Curtain & Clip-Mask Reveal Verification (QA-001 Regression Check)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| C1 | On **Wabi-Sabi Zen**, apply **Silk Curtain** to both `zen-hero` AND the tall below-the-fold `Built Monographs` section. | Both bindings appear in the Component Tree with monochrome motion dots and in the Section Motion Inspector. | |
| C2 | Apply **Silk Mask Reveal** to the hero headline and **Kinetic Split Reveal** to the hero intro paragraph. | Stacked component + section reveals coexist cleanly. | |
| C3 | Click **Preview**. | Hero unmasks smoothly top-to-bottom (NEVER stays blank!), headline & intro reveal cleanly after parent, and `Built Monographs` unmasks smoothly when scrolled into view. | |
| C4 | Click **Replay Preview**, then switch back to **Edit**. | Replay scrolls to top and replays Silk Curtain cleanly; returning to Edit restores editable DOM cleanly with zero lingering inline `clip-path`. | |

### Section D — Glass Shatter Reveal (5.4A Signature Prototype)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| D1 | On **Bento Grid Hub**, select the Hero section and apply **Glass Shatter Reveal**. | Frosted glass veil cracks radially with crystalline refraction lines, then bursts into 3D-tumbling beveled shards with subtle detached drop shadows over the Bento cards, leaving content 100% live underneath. | |
| D2 | Adjust Basic sliders (`Shard Count`, `Burst Force`, `Glass Opacity`, `Glass Tint`) and drag the **2D Impact Origin Pad**. | Sliders respond smoothly with single atomic Undo per drag; origin coordinates update immediately. | |
| D3 | Click **Pick on Canvas**, drag the crosshair dot directly over a specific Bento card, release, then press `Escape`. | Shatter previews radiating from the chosen card; pressing `Escape` exits Pick mode ONLY while keeping the section selected & Motion Inspector open. | |
| D4 | Switch to **Advanced** -> drag **Timeline Playhead** to ~18% (cracks) and ~46% (mid-burst), then test **Reroll Seed**. | Smooth 60fps deterministic scrubbing of crack & shard frames; Reroll Seed generates a fresh fracture layout. | |
| D5 | Enter **Preview**, let Glass Shatter finish, and click links/buttons inside the Hero. | Overlay `<canvas>` is completely removed after completion; Hero buttons/links are 100% clickable. | |

### Section E — Paper Burn Reveal (5.4A Signature Prototype)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| E1 | On **Wabi-Sabi Zen**, select `zen-hero` and apply **Paper Burn Reveal**. | Textured laid archival paper (`#F2ECE1`) burns cleanly upward with a razor-crisp carbonized charcoal edge, tight hairline glowing orange-white embers, subtle micro-sparks/ash flecks, and restrained translucent smoke wisps. | |
| E2 | Test `Burn Direction` (`Bottom to Top`, `Top to Bottom`, `Left to Right`, `Radial Outward`, `From Origin Point`). | Direction vector arrow on the 2D Origin Pad updates immediately; preview follows the chosen burn direction. | |
| E3 | Adjust `Burn Speed`, `Burn Irregularity`, `Char Rim` (Advanced: try `0.2`, `1.0`, `2.0`), `Ember Glow`, `Smoke Haze`, `Ember Color`, and `Paper Color`. | Every slider produces clear, responsive visual changes with zero dead ranges. | |

### Section F — Expanded Section Reveals (5.4B Collections)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| F1 | Test **Ink Spreading** (`Organic & Artistic`) on Wabi-Sabi Zen. | Sumi-e ink veil recedes organically from `(originX, originY)` with crisp wet capillary pigment rings. | |
| F2 | Test **Circular Iris Reveal** (`Elegant & Luxury`) on Bento Grid Hub. | Matte veil opens cleanly via circular aperture framed by a fine metallic brass hairline ring. | |
| F3 | Test **Manga Panel Wipe** and **Sword Slash Reveal** (`Anime & Manga`) on Terminal CLI Shell or Bento Grid Hub. | Diagonal manga panels snap open with bold ink gutters; Sword Slash flashes a tapered blade glint before parting cleanly into two diagonal halves. | |

### Section G — Native-Flow Scroll-Driven Inter-Section Transitions (5.4B)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| G1 | On **Wabi-Sabi Zen**, apply **Poster Peel** (`Experimental & Editorial`) to `Built Monographs` (below the fold) and enter **Preview**. | Native scroll feels 100% natural (ZERO scroll-jacking!). As `Built Monographs` enters the viewport, the gallery poster corner curls cleanly back with curved shading and cast shadow, clearing completely before the section reaches the top of the screen. | |
| G2 | Slowly scroll **back UP** after `Built Monographs` has unveiled. | **Poster Peel reverses smoothly backward** in sync with scroll position! | |
| G3 | Repeat quick checks with **Camera Shutter**, **Cinematic Crossfade**, **Soft Focus Transition**, **CRT Transition**, and **Digital Glitch**. | All 6 scroll transitions respond bidirectionally to native scroll and clear completely once scrolled past. | |

### Section H — Continuous Ambient Section Motion & Accessibility Controls (5.4B)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| H1 | Apply **Golden Light Sweep**, **Scanline Sweep**, or **Petal Dispersion** to a section and enter **Preview**. | Subtle, restrained continuous atmosphere runs smoothly without obscuring portfolio text or flickering at loop seams. | |
| H2 | Click the bottom-right **Pause Motion** pill in Preview. | Ambient loops pause cleanly (pill toggles to **Resume Motion**); clicking Resume continues smoothly without jumping. | |
| H3 | Scroll the ambient section completely off-screen. | Ambient loop pauses automatically off-screen and resumes cleanly when scrolled back into view. | |

### Section I — Component Stacking, Multi-Animation, Copy/Paste & Stagger
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| I1 | Stack an Entrance (`Editorial Rise`), a Continuous Loop (`Gentle Float`), and an Interactive Hover (`Magnetic Lift`) on the same card. | All 3 coexist deterministically; hovering lifts the card and hovering off returns smoothly (`QA-012` — no harsh snap-back). | |
| I2 | Test **Copy** / **Paste**, **Duplicate**, **Move Up/Down**, **Enable/Disable**, and **Reset Defaults** in Motion Inspector. | All operations preserve atomic Undo/Redo (`Ctrl+Z` / `Ctrl+Y`). | |
| I3 | Enable **Stagger Child Entrances** (`90ms`) on a section containing 3+ animated components and enter **Preview**. | Children animate sequentially in deterministic layout order without overriding custom `afterMotion` chains. | |

### Section J — Component Tree, Meyu Panel & Undo-First Section Deletion
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| J1 | Inspect the right-panel **Component Tree** after applying component & section motions. | Crisp monochrome motion indicator dots appear next to animated sections/components; clicking a dot selects the target and jumps straight to the Motion Inspector. | |
| J2 | Collapse/expand the **Meyu AI** bottom panel while editing Advanced Keyframe Timeline. | Meyu collapses cleanly to a compact pill bar so Advanced Motion controls stay completely unobstructed. | |
| J3 | Delete a section -> observe toast -> click **Undo** (or press `Ctrl+Z`). | Section deletes immediately without a blocking confirm dialog, showing a clear inline **Undo** toast that restores the section + all its motions intact. | |

### Section K — Standalone HTML Export Parity
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| K1 | With **Glass Shatter** (or **Paper Burn**), **Poster Peel**, and **Petal Dispersion** applied, click **Export** to download Standalone HTML, and open the `.html` file directly in your browser (`file://`). | All effects render identically to Studio Preview, **Poster Peel** scrubs bidirectionally on scroll, **Pause Motion** toggle works, and finished reveal overlays leave 0 lingering canvases. | |
| K2 | Export a portfolio using ONLY **Fade In** (no procedural effects) and view source. | Zero procedural engine code (`PF_FACTORIES`) is emitted in the exported file (0-byte tree-shaking). | |

### Section L — Offline ZIP Export Parity
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| L1 | Export an **Offline ZIP** portfolio containing procedural + component animations, extract locally, and open `index.html` directly (`file://`) and/or via a local static server. | `runtime.js` executes identically to Studio Preview with zero network dependencies and tree-shaken procedural factories. | |

### Section M — Responsive Desktop & Mobile Behavior
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| M1 | Switch Studio canvas to **Mobile** and test Preview on Bento Grid Hub / Wabi-Sabi Zen with Glass Shatter & Paper Burn. | Reduced shard/particle counts and DPR/area caps keep playback smooth; no horizontal overflow or clipped text. | |
| M2 | Open an exported Standalone HTML portfolio on a **real physical mobile phone** (iOS Safari and/or Android Chrome — see `QA-021`). | Verify smooth scroll-entry reveals, no blank canvas pool failures on multi-section pages, and responsive touch tap-toggle on `Magnetic Lift`. | |

### Section N — Reduced Motion & Keyboard Accessibility
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| N1 | Enable OS/DevTools `prefers-reduced-motion: reduce` and open Preview + exported Standalone HTML. | Continuous ambient loops (`Golden Light Sweep`, `Scanline Sweep`, `Petal Dispersion`) and scroll transitions mount `0` canvases; reveals use a brief `<= 260ms` gentle veil fade or instant reveal and never hide content. | |
| N2 | Tab through Motion Library cards, Basic sliders, Color swatches (`Glass Tint`, `Ember Color`), and 2D Origin Picker (`Arrow` keys + `Home`). | Visible keyboard focus rings appear on all controls (including color swatches); Arrow keys move the Origin dot cleanly. | |

### Section O — Regression Preservation (Templates, Editing, Save, Showcase)
| ID | Steps | Expected Result | Pass/Fail |
|---|---|---|---|
| O1 | Switch between Wabi-Sabi Zen, Bento Grid Hub, Terminal CLI Shell, and Blank Canvas. | Existing typography, colors, spacing, corner customization, drag/resize/rotate, locking, grouping, and Edit/Preview button gating remain 100% intact. | |
| O2 | Open `/showcase` and click **Inspect** on several templates. | Showcase preview loads promptly without authentication or indefinite loading spinners. | |
| O3 | Apply at least one procedural section motion + one component motion, save (or let local IndexedDB draft persist), and reload Studio. | Both procedural and component bindings hydrate cleanly with exact `effectParams`, `effectSeed`, and trigger settings preserved. | |

---

## 3. Creative Showcase Review Guide (Owner Visual Inspection)

During manual review, inspect the following curated visual combinations for artistic craft:
1. **Archival Monograph (`Wabi-Sabi Zen`):** `Paper Burn Reveal` on Hero + `Poster Peel` on `Built Monographs` + `Petal Dispersion` (ambient) on Hero. Check that the charred washi edge looks crisp/organic (zero muddy blur) and that the Poster Peel curl harmonizes with the cream typography.
2. **Modern Product Grid (`Bento Grid Hub`):** `Glass Shatter Reveal` on Hero (`Impact Origin` positioned over Maya Lin's profile card via `Pick on Canvas`) + `Magnetic Lift` on project cards. Check crystalline refraction cracks in Phase 1 and detached shard shadows over the white cards in Phase 2.
3. **Developer Terminal (`Terminal CLI Shell`):** `Sword Slash Reveal` or `Manga Panel Wipe` on Hero + `CRT Transition` on second section + `Scanline Sweep` (ambient). Check crisp editorial contrast without sacrificing code readability.
4. **Captured Automated Evidence Media:**
   - All 8 rendered Chromium screenshots (`01`–`08`) and 3 live `.webm` recordings (`demo-03`–`demo-05`) are linked directly in the Checkpoint 5.5 Consolidated Report.
