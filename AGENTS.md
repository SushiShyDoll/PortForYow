---
description: PortForYow project-level engineering rules — Regression Prevention & Design Preservation Policy
---

# PortForYow Project Instructions (`AGENTS.md`)

All contributors and AI agents working in this repository MUST follow the **Permanent Regression Prevention & Design Preservation Policy** defined in `.agents/rules/regression-prevention-and-design-preservation.md` and referenced in `docs/architecture/SYSTEM_DESIGN.md` and `docs/architecture/TESTING_STRATEGY.md`.

## Core Non-Negotiable Rules
1. **The existing application is the visual and functional reference.** Do not redesign UI or simplify existing components during technical refactors, migrations, or bug fixes unless explicitly authorized by the project owner.
2. **Preserve all existing functionality** across all 15 templates, Blank canvas, Surprise Me, direct manipulation, corners/scrubbing, Undo/Redo, Edit/Preview gating, Meyu commands, saving, and export unless removal is explicitly approved.
3. **Never introduce conflicting sources of truth or unmigrated document breaks.**
4. **Establish and run regression baselines** (`npm run typecheck`, `npm run build`, Vitest unit/integration tests, Playwright functional + visual regression tests) after every checkpoint. Never blindly update baseline screenshots to hide regressions, and never fabricate test or benchmark results.
5. **Respect Zero-Budget MVP & Approval Boundaries**: Never activate paid services, migrate production hosting, apply live Supabase migrations, configure R2 secrets, or commit secrets without explicit project owner approval.
