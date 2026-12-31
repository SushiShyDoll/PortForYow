---
trigger: always_on
description: Permanent Regression Prevention and Design Preservation Policy for PortForYow
---

# PortForYow — Permanent Regression Prevention & Design Preservation Policy

## Background
During the earlier vanilla-to-React migration, multiple existing features and intentional visual designs regressed unintentionally and required extensive manual repair. This policy is permanent and mandatory for all future refactoring, architectural migrations, infrastructure changes, and feature work in PortForYow.

## Mandatory Engineering Principles
1. **The existing application is the visual and functional reference.** Treat current layouts, typography, spacing, colors, branding, Meyu mascot artwork/transparency/proportions, templates, icons, and editor interactions as authoritative unless the project owner explicitly authorizes a change.
2. **Architectural refactoring is not permission to redesign.** Technical refactors, security fixes, storage integrations, and backend migrations must not introduce unrelated UI changes or simplified placeholder replacements.
3. **Preserve existing functionality unless removal is explicitly approved.** Never silently drop working features, template capabilities, keyboard shortcuts, or user workflows.
4. **Do not introduce incompatible document structures or conflicting sources of truth.** All document changes must be backward compatible, versioned, and migrated safely without breaking saved portfolios.
5. **Avoid unnecessary rewrites.** Prefer small, incremental, independently reviewable and revertible changes. Keep working implementations active until replacements are verified.
6. **Distinguish pre-existing defects from newly introduced regressions.** Record known pre-existing defects honestly in baseline reports; investigate and resolve any newly introduced regression immediately before expanding scope.
7. **Establish measurable acceptance criteria before modifying a subsystem.** Define what must continue working and what will be verified before editing code.
8. **Do not declare work complete without actual verification.** Run typecheck, production build, unit/integration tests, E2E workflows, and visual regression comparisons after each checkpoint. Never fabricate test results or benchmarks, and never blindly auto-update baseline screenshots to silence failures.

## Visual & Functional Preservation Checklist
Before completing any PR or checkpoint, verify preservation of:
- Typography, font sizes, weights, and font inheritance
- Color palettes, gradients, branding, and Meyu mascot appearance
- Spacing, layouts, component dimensions, and desktop/mobile responsiveness
- All 15 portfolio templates, Blank canvas, and Surprise Me flows
- Selection, nested selection, multi-selection, dragging, resizing, rotation, grouping, locking, corners, scrubbing, preview handles, Undo/Redo, Edit vs. Preview gating, Meyu commands, saving, and export

## Approval Boundaries
- Substantial visual redesigns, removing existing features, breaking schema changes, live Supabase migrations, production hosting migrations, R2 credential/bucket changes, domain purchases, and paid service activations ALWAYS require explicit project owner approval.
- Reference architecture documentation in `docs/architecture/` before structural changes.
