# PortForYow — Architectural Decision Log (ADRs) & Owner Approval Register (V2.1)

**Original Date:** 2026-12-27 | **V2.1 Zero-Budget MVP Revision:** 2026-12-28
**Status:** Proposed for Project Owner (SWI) Review

---

## 1. Architectural Decision Records

### ADR-001: Modular Monolith over Microservices *(Approved in Principle)*
- **Status:** Approved Direction (V2.0 → V2.1 preserved)
- **Decision:** Structure PortForYow as a **Modular Monolith** with strict unidirectional `Presentation → Application → Domain ← Infrastructure` boundaries so modules evolve independently without distributed-systems cost or complexity.

### ADR-002: Hosting & Single Backend Runtime — Cloudflare Workers Free (+ Static Assets) *(REVISED in V2.1)*
- **Status:** Approved in Principle (V2.1 — Subject to Actual Compatibility Testing in Phase 1/2)
- **Decision:** Adopt **Cloudflare Workers Free with Static Assets** (`wrangler.jsonc`) as BOTH the frontend SPA host and the **single custom backend runtime** (`/api/v1/*`), keeping lightweight transactional quota/publish RPCs inside PostgreSQL (`plpgsql`) — zero Supabase Edge Functions and zero Vercel Pro subscription required. Note: the `100,000` req/day Free limit is **account-wide** across all Workers (including Cache API hits), and `10 ms` CPU compatibility MUST be verified through real testing rather than estimates before production cutover.
- **Alternatives Considered:**
  - *Vercel Hobby + Vercel Functions*: Rejected for beta/launch because Vercel Hobby strictly prohibits commercial use, forcing a `\$20/seat/mo` Pro upgrade immediately; also lacks native R2 bindings. Retained solely as temporary non-commercial dev preview prior to migration.
  - *Cloudflare Pages Free*: Viable, but Cloudflare officially steers new projects to **Workers Static Assets** with unified routing and R2 bindings.
  - *Supabase Edge Functions Free*: Rejected to avoid maintaining two separate deployment platforms (frontend host + Deno CLI) and losing native R2 bindings.
- **Tradeoffs:** `\$0/month` with commercial use permitted, unlimited free static requests/bandwidth, `100K` dynamic req/day, native zero-hop R2 bindings, and cheapest paid upgrade ladder (`\$5/mo` Workers Paid vs `\$20/mo` Vercel Pro). Requires respecting the `10 ms` Free CPU cap per request (solved by WebCrypto JWT/SigV4 `< 3 ms` CPU, client-side ZIP export, and cached published HTML).

### ADR-003: Canonical Normalized `PortfolioDocumentV2` + Pure React Shared Renderer *(Approved in Principle)*
- **Status:** Approved Direction (V2.0 → V2.1 preserved)
- **Decision:** Replace untyped `SectionInstance.data` + HTML-string `dangerouslySetInnerHTML` + runtime DOM re-tagging with Zod-validated `PortfolioDocumentV2` rendered by pure React components shared across Editor, Preview, Published Hosting, and Export (migrated incrementally in 3 tranches).

### ADR-004: State Management — Split Zustand Slices + Immer Patches + Unified Command Bus *(Approved in Principle)*
- **Status:** Approved Direction (Requires Owner Approval for adding `immer` & `zod`)
- **Decision:** Keep Zustand 5, separate persistent vs. transient slices, use `immer` `produceWithPatches` for lightweight Undo/Redo, and route all manual, shortcut, inspector, and Meyu mutations through one validated Command Bus.

### ADR-005: Cloudflare R2 Private Bucket Topology *(REVISED in V2.1)*
- **Status:** Proposed (Requires Owner Approval)
- **Decision:** Keep the existing prepared R2 bucket **100% private** across all MVP and controlled beta stages. Private editor uploads/reads use WebCrypto SigV4 presigned URLs (`aws4fetch`); `platform/*` and explicitly published snapshot assets are served via native `R2Bucket` binding through the isolated free public Worker with Cloudflare Cache API (`\$0` egress, `\$0` extra buckets). Defer 3-bucket CDN split (`platform-public`, `user-private`, `published-public`) until post-beta scale (`1,000+` users).

### ADR-006: Hybrid Video Strategy Without Paid MVP Transcoding *(Approved in Principle)*
- **Status:** Preserved in V2.1
- **Decision:** Support YouTube/Vimeo privacy-enhanced embeds, direct R2 uploads (`<= 20 MB` optimized MP4/WebM), and validated external HTTPS video URLs. Zero paid transcoding and zero paid AI video services in MVP. Reject FFmpeg.wasm due to COOP/COEP header conflicts with third-party embeds.

### ADR-007: Hybrid Motion Engine — `\$0` Web-Native Stack *(Approved in Principle)*
- **Status:** Preserved in V2.1
- **Decision:** Fix broken `data-pf-anim` vs `data-el-anim` wiring and standardize on GPU-only CSS + native WAAPI (`IntersectionObserver`), Animated WebP / ambient WebM/MP4 on R2, and lazy-loaded expression-stripped Lottie JSON. Reject GSAP (SaaS builder licensing) and arbitrary user JS.

### ADR-008: Meyu AI — Deterministic Local Engine Active in MVP; Paid LLM Disabled Until Budget Approved *(REVISED in V2.1)*
- **Status:** Proposed (Requires Owner Approval)
- **Decision:** Keep and harden the **\$0 local deterministic regex command engine** (`regexCommandParser.ts` + unified `CommandBus`) as the active MVP Meyu assistant, adding zero-cost local audit checks (contrast, alt text, broken links). Preserve the provider-independent `AIProviderAdapter` architecture behind `ENABLE_MEYU_LLM = false` + `AI_KILL_SWITCH` until a dedicated API budget is approved. Still reject RAG / vector databases.

### ADR-009: Zero-Cost Origin Isolation via Separate Free `*.workers.dev` Worker *(REVISED in V2.1)*
- **Status:** Proposed (Requires Owner Approval)
- **Decision:** Achieve full cross-origin session isolation at **\$0 domain cost** during MVP/Beta by serving the authenticated Studio from `portforyow-app.<account>.workers.dev` and published user portfolios from a **separate** Worker origin `portforyow-sites.<account>.workers.dev/p/{slug}`. Attach branded custom domains (`portforyow.com` + `portforyow.site`, `~\$20–\$30/yr`) only when ready for public brand launch.

### ADR-010: Export-First Portability + Deferred BYOA OAuth *(REVISED in V2.1)*
- **Status:** Proposed (Requires Owner Approval)
- **Decision:** Prioritize pixel-accurate **Standalone HTML & Offline ZIP Export** (Phase 4) ahead of automated BYOA OAuth (Phase 7), enabling every beta user to host their portfolio free on GitHub Pages, Cloudflare Pages, or Netlify Drop immediately with zero OAuth maintenance or user Supabase setup. Preserve BYOA GitHub App / Vercel OAuth architecture for post-beta.

### ADR-011: Free-Tier-First Controlled Beta & Zero-Budget Operational Safeguards *(NEW in V2.1)*
- **Status:** Proposed (Requires Owner Approval)
- **Decision:** Retain Supabase Free + Cloudflare Workers Free + Cloudflare R2 Free through solo development and controlled private beta (`20 → 50 → 100` users) — zero paid Redis, zero paid monitoring, zero mandatory subscriptions — enforced by Postgres-backed admission caps (`max_registered_users` + invite codes), `25–50 MB` user quotas, `7 GB` warn / `9 GB` R2 upload pause, Postgres sliding-window rate limits, feature flags, instant kill switches (`UPLOADS_KILL_SWITCH`, `AI_KILL_SWITCH`, `PUBLISH_KILL_SWITCH`), and mandatory weekly manual `pg_dump` backups with quarterly `pg_restore` drills.

---

## 2. Outstanding Decisions Requiring Project Owner Approval (V2.1)

Please review and confirm these focused items before Phase 1 implementation begins:

| # | Decision Topic | V2.1 Zero-Budget Recommendation | Impacted Phase |
| :--- | :--- | :--- | :--- |
| **Q1** | **Hosting & Single Backend Runtime**: Approve **Cloudflare Workers Free with Static Assets** as the target unified frontend host + `/api/v1/*` backend runtime (retaining Vercel Hobby strictly for non-commercial dev until Phase 6 cutover). | Approve Cloudflare Workers Free | Phase 1, 2, 6 |
| **Q2** | **Core Dependencies**: Approve adding `zod`, `immer`, `aws4fetch` (lightweight Worker SigV4 signer), `vitest`, `@testing-library/react`, `@playwright/test`, `@axe-core/playwright`, and later `fflate` (ZIP) + lazy Lottie player. | Approve listed minimal set | Phases 1–5 |
| **Q3** | **Supabase Security Migration**: Approve committing baseline `supabase/migrations/` in Git and revoking `EXECUTE` on `public.rls_auto_enable()` from `anon`/`authenticated` (clears live Advisors `0028`/`0029`). | Approve for Phase 1 | Phase 1 |
| **Q4** | **User SVG Uploads**: Confirm blocking raw `image/svg+xml` user uploads in MVP (raster PNG/JPEG/WebP/AVIF/GIF for users; sanitized SWI SVGs in `platform/icons/`). | Block raw user SVG in MVP | Phase 1–2 |
| **Q5** | **Beta Admission & Storage Quotas**: Confirm starting private beta at `20` users (invite codes) → `50` → `100`, with `25–50 MB` per-user quota, `20 MB` max video, `7 GB` R2 warn / `9 GB` hard stop, and weekly manual `pg_dump` backups. | Approve `50 MB`/user (tighten to `25 MB` if beta grows past 150 users) | Phase 2 & 6 |
| **Q6** | **Zero-Cost Origin Isolation for Beta Publishing**: Confirm deploying published beta portfolios on a separate free `*.workers.dev` Worker origin (`\$0` domain cost) before purchasing branded domains later. | Approve separate `*.workers.dev` origin | Phase 6 |
| **Q7** | **MVP Feature Scope Cutline**: Confirm shipping **Standalone HTML/ZIP Export + Local Deterministic Meyu + Limited `*.workers.dev` Managed Publishing** for MVP, while keeping **Paid Meyu LLM (`ENABLE_MEYU_LLM=false`), Branded Domains, and BYOA OAuth** in Phase 7 (Post-Beta). | Approve MVP cutline | Phases 4, 6, 7 |
