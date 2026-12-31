# PortForYow — System Design & Architecture V2.1 (Zero-Budget MVP Revision)

**Company:** SWI
**Product:** PortForYow (*Your Work. Your Way. Your PortForYow.*)
**Mascot & AI Assistant:** Meyu (*Me and You*)
**Document Status:** Proposed Target Architecture — V2.1 Zero-Budget MVP Revision (Pending Owner Approval)
**Audit Baseline Date:** 2026-12-27 | **V2.1 Revision Date:** 2026-12-28
**Repository Branch Audited:** `feat/component-customization` (merged to `main` at `2a485af`)

---

## 1. Executive Architectural Overview

PortForYow has completed its foundational migration from vanilla HTML/CSS/JS to **React 19, Vite 6, TypeScript 5.8, Zustand 5, and Supabase**, currently deployed on Vercel Hobby for non-commercial development, with **Cloudflare R2** prepared for object storage.

However, the comprehensive repository audit (see [CURRENT_ARCHITECTURE.md](./CURRENT_ARCHITECTURE.md)) shows that several subsystems still carry legacy architectural coupling:
- Section rendering relies on raw HTML string assembly (`sectionRenderer.ts`, 1,763 lines) injected via `dangerouslySetInnerHTML`, followed by DOM re-scanning (`elementTargets.ts`) and inline style mutation (`overrideEngine.ts`).
- Uploaded media is embedded as raw Base64 strings (up to 10 MB each) inside `portfolios.data` JSONB and duplicated up to 60 times in the undo stack.
- Motion presets (`data-pf-anim` vs `data-el-anim`), standalone HTML export of section overrides (`data-el-id` absent in exported markup), autosave, live public publishing, and LLM-backed Meyu AI are either broken, partial, or missing.
- Security hardening (HTML/CSS escaping, URL validation, SVG sanitization, CSP, origin isolation, and version-controlled RLS migrations) requires systematic remediation before beta onboarding.

### Architectural Style: Zero-Budget Modular Monolith (V2.1)

PortForYow V2.1 preserves the entire long-term **Modular Monolith** vision while shifting hosting and backend execution to a **\$0/month free-tier-first stack** that legally supports commercial use and avoids mandatory recurring subscriptions during solo development and controlled beta:

1. **Frontend SPA + Static Hosting (Cloudflare Workers Free with Static Assets)**: Hosts the built React + Vite + TypeScript SPA with unlimited free static requests/bandwidth, native SPA fallback routing, and commercial-use eligibility. *(Vercel Hobby remains usable temporarily for strictly non-commercial development prior to owner-approved migration.)*
2. **Single Backend Runtime (Cloudflare Workers Free)**: Handles `/api/v1/*` routes in the same Worker deployment, subject to actual compatibility testing (note: the `100,000` requests/day Free limit is **account-wide** across all Workers on the account, including both the App/API Worker and the separate Public Portfolio Worker, and `10 ms` CPU/invocation excludes I/O wait). Uses native R2 bindings (`env.PORTFORYOW_BUCKET`) + lightweight WebCrypto SigV4 presigned URLs (`aws4fetch`), Supabase JWT verification, server/RLS-enforced beta admission, Postgres quota checks, feature flags, and emergency kill switches.
3. **Data & Storage Plane (Single Hosted Supabase Free Project + Cloudflare R2 Free)**: Retains the single existing hosted Supabase project (`andshonhztmlimdgpmmh` — Auth + PostgreSQL 17 + RLS, `500 MB` DB, `50K` MAUs) authenticated server-side via modern opaque `SUPABASE_SECRET_KEY` (`sb_secret_...`). During pre-launch development, **only one hosted Asset Engine environment is active at a time** (`portforyow-app-staging` Worker bound to private `portforyow-staging-assets` bucket with `R2_KEY_PREFIX=""`), while production (`portforyow-app` Worker and private `portforyow` bucket with `portforyow-assets/` prefix) remains disabled to prevent cross-environment asset reference drift.
4. **MVP Feature Prioritization**: Standalone HTML/ZIP Export + local deterministic Meyu commands + controlled beta publishing via a second free origin-isolated `*.workers.dev` Worker (`\$0` domain cost). Paid LLM APIs, BYOA GitHub/Vercel OAuth, custom domains, paid monitoring, and Redis remain architecturally prepared behind provider-independent interfaces and feature flags, disabled until a budget is approved.

---

## 2. System Context Diagram

```mermaid
flowchart LR
    Creator["Portfolio Creator (Browser)"]
    Visitor["Public Portfolio Visitor (Browser)"]
    Admin["SWI Owner / Operator"]

    subgraph PortForYow["PortForYow Platform (SWI — Zero-Budget MVP)"]
        App["PortForYow App & API Worker (Cloudflare Workers Free + Static Assets)"]
        PubWorker["Isolated Public Portfolio Worker (Separate *.workers.dev Origin — $0)"]
    end

    Supabase["Supabase Free (Auth + PostgreSQL 17 + RLS)"]
    R2["Cloudflare R2 Free (Existing Private Bucket — $0 Egress)"]
    LLM["Future LLM Provider (Disabled in MVP via Feature Flag)"]
    VideoExt["External Video Providers (YouTube / Vimeo / Direct URLs)"]
    BYOA["Future BYOA Targets (GitHub / Hosting OAuth — Post-Beta)"]

    Creator -->|"Edit, Upload, Export, Local Meyu"| App
    Creator -->|"Direct Presigned PUT / GET"| R2
    Visitor -->|"View Beta Published Portfolio (Isolated Origin)"| PubWorker
    Visitor -->|"Fetch Authorized Published Assets"| PubWorker
    Admin -->|"Beta Caps, Kill Switches, Manual pg_dump Backups"| App

    App -->|"Auth JWT Verify + SQL / RLS"| Supabase
    App -->|"Native R2 Binding + SigV4 Presign"| R2
    PubWorker -->|"Read Active Snapshot"| Supabase
    PubWorker -->|"Native R2 Binding (Published Only)"| R2
    App -.->|"Future: Budget-Approved AI"| LLM
    App -.->|"Future: Post-Beta BYOA"| BYOA
    Visitor -.->|"Sandboxed Embeds"| VideoExt
    Creator -.->|"Preview Embeds"| VideoExt
```

---

## 3. Container Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Browser Client (Cloudflare Workers Static Assets — Unlimited Free)"]
        Shell["Application Shell & Router (React 19 + React Router 7)"]
        StudioUI["Visual Studio UI (Canvas, Inspector, Hierarchy, FloatBar, Local Meyu)"]
        StateEngine["Editor State & Command Engine (Zustand + Immer Patches)"]
        SharedRenderer["Shared Portfolio Renderer (React Tree + Pure CSS Compiler)"]
        ExportClient["Client Export Packager (HTML / Offline ZIP)"]
    end

    subgraph EdgeAPI["Single Backend Runtime (Cloudflare Worker — Free 100K req/day)"]
        AuthGuard["Auth, Beta Admission & Kill-Switch Middleware (Supabase JWT)"]
        AssetAPI["Asset API (Quota, Presign PUT/GET, Native R2 HEAD Verify)"]
        PublishAPI["Publishing API (Immutable Snapshot Freeze + Slug Lock)"]
        AIGateway["Future Meyu AI Gateway (Feature-Flagged OFF in MVP)"]
    end

    subgraph PublicOrigin["Isolated Public Origin (Second Free *.workers.dev Worker)"]
        PublicEdge["Public Snapshot Renderer & Published Asset Proxy (Strict CSP)"]
    end

    subgraph DataPlane["Data & Storage Plane ($0 Free Tiers)"]
        SupaAuth["Supabase Auth (Email/Pass + Google OAuth)"]
        SupaDB[("Supabase PostgreSQL 17 (Portfolios, Versions, Assets, Controls)")]
        R2Private[("Cloudflare R2 Private Bucket (users/* + platform/*)")]
    end

    Shell --> StudioUI
    StudioUI --> StateEngine
    StateEngine --> SharedRenderer
    StudioUI --> ExportClient

    Shell -->|"Auth Flows"| SupaAuth
    StateEngine -->|"Autosave Drafts (RLS)"| SupaDB
    StudioUI -->|"Authenticated HTTPS + JWT"| AuthGuard

    AuthGuard --> AssetAPI
    AuthGuard --> PublishAPI
    AuthGuard -.-> AIGateway

    AssetAPI --> SupaDB
    AssetAPI -->|"Native R2 Binding + SigV4"| R2Private
    StudioUI -->|"Direct Browser PUT (Presigned)"| R2Private

    PublishAPI --> SupaDB
    PublicEdge --> SupaDB
    PublicEdge -->|"Native R2 Binding (Published/Platform Only)"| R2Private
```

---

## 4. Target Module Boundaries & Responsibilities

| Module | Layer | Primary Responsibilities | Allowed Dependencies | Owned Data / Contracts |
| :--- | :--- | :--- | :--- | :--- |
| **Application Shell** | Presentation | Routing, lazy page loading, auth session hydration, global error boundary, toast/notification bus | Auth, Dashboard, Studio | Route definitions, session context |
| **Auth & Account** | Infrastructure + App | Email/password, Google OAuth, password recovery, profile preferences, account deletion workflow | Supabase Auth, API Client | `AuthSession`, `UserProfile` |
| **Portfolio Engine** | Domain | Canonical versioned `PortfolioDocument` v2 schema, Zod validation, v1→v2 migration, serialization, normalization | Shared Types, Asset Refs | `PortfolioDocumentV2`, `DocumentMigration` |
| **Editor State Engine** | Application | Persistent doc state vs transient UI state, Command/Transaction bus, patch-based Undo/Redo, debounced autosave | Portfolio Engine, Component Engine | `EditorCommand`, `EditorTransaction`, `TransientEditorState` |
| **Component Engine** | Domain + Presentation | Typed component definitions, property schemas, capability flags (corners, motion, typography, media), shared React renderers | Portfolio Engine, Motion Engine, Asset Engine | `ComponentDefinition`, `ComponentRegistry` |
| **Template Engine** | Domain | Single source of truth for all 15+ template IDs, metadata, presets, preview descriptors, blank canvas, Surprise Me generator | Portfolio Engine, Component Engine | `TemplateDefinition`, `TemplateRegistry` |
| **Asset Engine** | Application + Infra | Provider-independent `StorageAdapter`, R2 presigned upload/retrieval lifecycle, quota enforcement, reference counting, Base64 migration | API Client, Supabase DB, Cloudflare R2 | `AssetRecord`, `AssetReference`, `StorageAdapter` |
| **Video Engine** | Domain + Presentation | Unified video abstraction over YouTube/Vimeo embeds, R2 direct videos, and direct HTTPS URLs; poster, range, accessibility, reduced-motion | Asset Engine, Security Sanitizers | `VideoSource`, `VideoComponentProps` |
| **Motion Engine** | Domain + Presentation | Hybrid pre-rendered media + real-time CSS/WAAPI/Lottie animation runtime, serializable `MotionConfig`, reduced-motion compliance | Component Engine, Asset Engine | `MotionPreset`, `MotionConfig`, `MotionRuntime` |
| **AI Engine (Meyu)** | Application + Infra | Provider-independent `AIProviderAdapter`, context builder, structured output validator, preview-diff & confirmation UI, command dispatch | Editor State Engine (Command Bus), API Client | `AIActionPlan`, `MeyuMessage`, `AIUsageRecord` |
| **Publishing Engine** | Application + Infra | Immutable published snapshots, slug registry, PortForYow-managed edge hosting, BYOA GitHub/Vercel OAuth publishing, rollback | Portfolio Engine, Asset Engine, Export Engine | `PublishedSnapshot`, `PublishDeployment` |
| **Export Engine** | Application | Deterministic standalone HTML and ZIP packaging, minimal extracted portfolio CSS, relative asset bundling, offline runtime JS | Portfolio Engine, Component Engine, Motion Engine, Asset Engine | `ExportBundle`, `ExportManifest` |
| **Version History Engine** | Application + Infra | Named snapshots, auto-checkpoints, diff summaries, non-destructive restore to draft or rollback of published site | Portfolio Engine, Supabase DB | `PortfolioVersion` |
| **Security & Authorization** | Cross-Cutting | RLS policies, server-side ownership checks, HTML/CSS/SVG/URL sanitization, CSP, rate limiting, audit logs | All Server & Render Modules | `Sanitizer`, `RateLimiter`, `AuditLog` |
| **Observability** | Cross-Cutting | Structured server logs, error tracking, Web Vitals, AI token/cost telemetry, R2 storage usage alerts | API Middleware, Client Telemetry | `TelemetryEvent`, `UsageAlert` |

---

## 5. Module Dependency Diagram

Strict unidirectional dependency rules prevent circular imports and UI coupling:

```mermaid
flowchart TD
    UI["Presentation Layer (Pages, Studio UI, Inspector, Canvas, Meyu Panel)"]
    AppLayer["Application Layer (Editor State, Command Bus, Autosave, AI Orchestrator, Export, Publish, History)"]
    DomainLayer["Domain Layer (Portfolio Schema v2, Component Registry, Template Registry, Corner/Motion/Video Models, Sanitizers)"]
    InfraLayer["Infrastructure Layer (Supabase Client/DB, Cloudflare Worker API, R2 StorageAdapter, Future LLM/BYOA Adapters)"]

    UI --> AppLayer
    UI --> DomainLayer
    AppLayer --> DomainLayer
    AppLayer --> InfraLayer
    InfraLayer --> DomainLayer
```

**Invariants Enforced by Module Rules:**
1. **Domain Layer has zero React, zero DOM (`window`/`document`), and zero Supabase/R2 SDK imports.** All schema validators, corner math, animation serializers, template definitions, and sanitizers run identically in browser, serverless functions, and unit tests.
2. **All mutations to `PortfolioDocument` flow through the Editor Command Bus** — manual canvas drags, right-panel inspector edits, keyboard shortcuts, undo/redo, and Meyu AI actions share one validated mutation path.
3. **Storage, AI, and BYOA providers sit behind strict interfaces** (`StorageAdapter`, `AIProviderAdapter`, `PublishTargetAdapter`) so no UI component directly touches R2 S3 SDKs, OpenAI/Gemini SDKs, or GitHub APIs.
4. **Canvas, Preview, Published Hosting, and Standalone Export consume the same Shared Rendering Contract**, eliminating visual drift between editing and live output.
5. **Regression Prevention & Design Preservation Policy (Permanent)**: All migrations, refactors, and new phases MUST obey `.agents/rules/regression-prevention-and-design-preservation.md` and `AGENTS.md` — treating the existing application as the authoritative visual and functional reference, gated by Vitest + Playwright visual/functional regression baselines.

---

## 6. Clean Separation of Concerns

| Concern | Current State (Verified) | Target V2.0 Pattern |
| :--- | :--- | :--- |
| **Presentation** | `PortfolioCanvas.tsx` (2,370 lines) mixes selection, drag math, HTML rendering, upload triggers, and corner handles | Thin React view components reading selectors from store; gesture controllers in dedicated hooks |
| **Application Logic** | Split across `editorStore.ts`, `sectionManager.ts`, `commandBus.ts`, `useStudioCloud.ts`, and component event handlers | Unified `CommandBus` + `TransactionManager` + `AutosaveController` + dedicated engine services |
| **Domain Logic** | `cornerEngine.ts` is already cleanly pure; `sectionRenderer.ts` and `sectionFactory.ts` mix domain data with HTML strings | Pure TypeScript domain packages with Zod schemas (`@domain/portfolio`, `@domain/components`, `@domain/motion`) |
| **Infrastructure** | Direct browser calls to Supabase PostgREST (`portfolios.ts`); Base64 via `FileReader`; no server API layer | Single Cloudflare Worker (`/api/v1/*`) for privileged ops (R2 presign/verify, beta admission, publishing, kill switches) + Supabase RLS for client draft CRUD |

---

## 7. Architecture Documentation Index

| Document | Scope |
| :--- | :--- |
| [CURRENT_ARCHITECTURE.md](./CURRENT_ARCHITECTURE.md) | Forensic audit of the existing repository, live Supabase DB, Vercel config, and classification matrix |
| [PORTFOLIO_ENGINE.md](./PORTFOLIO_ENGINE.md) | Canonical versioned `PortfolioDocument` v2 schema, migration from v1, and shared rendering contract |
| [EDITOR_STATE.md](./EDITOR_STATE.md) | Persistent vs transient state split, Command/Transaction system, patch undo/redo, autosave, performance |
| [COMPONENT_AND_TEMPLATE_ENGINE.md](./COMPONENT_AND_TEMPLATE_ENGINE.md) | Unified component capability registry and 15+ template catalog architecture |
| [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) | Live Supabase schema audit and target PostgreSQL schema, RLS policies, indexes, triggers, ER diagram |
| [API_DESIGN.md](./API_DESIGN.md) | Backend runtime selection (Cloudflare Workers Free vs Supabase Edge Functions vs Vercel Hobby) and full API contracts |
| [ASSET_ENGINE.md](./ASSET_ENGINE.md) | Cloudflare R2 integration, `StorageAdapter`, immutable finalized objects, presigned upload/retrieval, quotas, Base64 migration |
| [VIDEO_ENGINE.md](./VIDEO_ENGINE.md) | Hybrid video support (YouTube/Vimeo, R2 direct uploads, external URLs) and transcoding evaluation |
| [MOTION_ENGINE.md](./MOTION_ENGINE.md) | Hybrid pre-rendered + real-time motion system and remediation of broken `data-pf-anim` wiring |
| [AI_ENGINE.md](./AI_ENGINE.md) | Deterministic MVP Meyu + future provider-independent AI adapter, validated structured actions, prompt-injection defense, RAG assessment |
| [PUBLISHING_ENGINE.md](./PUBLISHING_ENGINE.md) | Zero-budget isolated `*.workers.dev` snapshot hosting, reliable cache/revocation rules, and future BYOA publishing |
| [EXPORT_ENGINE.md](./EXPORT_ENGINE.md) | Deterministic HTML & ZIP export engine, asset bundling, and remediation of current export bugs |
| [SECURITY.md](./SECURITY.md) | Threat model, XSS/CSS/SVG/URL fixes, CSP, origin isolation, server/RLS beta admission, RLS hardening, audit logging |
| [SCALABILITY.md](./SCALABILITY.md) | Traffic modeling, account-wide Worker limits, and measurable upgrade triggers for Solo → 1K+ users |
| [COST_ANALYSIS.md](./COST_ANALYSIS.md) | Verified 2026-12-27/28 pricing projections across Solo, 20, 50, 100, and 1,000 user scenarios |
| [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) | Comprehensive QA pyramid, regression baselines, design preservation policy, and milestone acceptance gates |
| [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) | Dependency-ordered Phases 0–9 with complexity, risks, rollbacks, and owner approval gates |
| [DECISION_LOG.md](./DECISION_LOG.md) | Architectural Decision Records (ADRs) and open decisions awaiting project owner approval |
