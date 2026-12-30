# PortForYow — Publishing Engine Architecture V2.1 (Zero-Budget MVP)

**Status:** Proposed Target Architecture — V2.1 Revision (Pending Owner Approval)
**Current Baseline:** **Partially implemented (DB status flag only).** `StudioPage.tsx:294-309` sets `portfolios.status = "published"` without awaiting completion before showing a modal displaying `https://portforyow.com/{handle}`. No public portfolio route, public read API, slug uniqueness constraint, immutable snapshot table, or BYOA deployment exists yet.

---

## 1. Zero-Budget MVP Publishing Priority Order

To launch a real, high-value beta at **\$0/month** without requiring custom domain purchases, paid hosting tiers, or OAuth app maintenance upfront:

1. **Priority 1 (Beta Day-1 Core — `\$0`) — Standalone HTML & Offline ZIP Export** ([EXPORT_ENGINE.md](./EXPORT_ENGINE.md)): Fix all 4 verified export defects first so every beta user can download a complete, pixel-accurate static portfolio package (`index.html`, extracted CSS, runtime JS, `./assets/*`) and host it free on GitHub Pages, Netlify Drop, or Cloudflare Pages immediately with zero platform lock-in.
2. **Priority 2 (Limited Zero-Budget Beta — `\$0`) — Origin-Isolated Managed Publishing on Free `*.workers.dev`**: Serve immutable published snapshots from a **second, separate free Cloudflare Worker origin** (`https://portforyow-sites.<account>.workers.dev/p/{slug}`) completely isolated from the authenticated Studio Worker (`https://portforyow-app.<account>.workers.dev`) — achieving full cross-origin session security with **\$0 domain purchase** and **\$0 hosting cost** (Cloudflare Workers Free explicitly permits commercial use!).
3. **Priority 3 (Post-Beta / Budget-Approved) — Custom Domains & BYOA Auto-Deploy (GitHub App / Cloudflare / Vercel)**: Add branded custom domain (`portforyow.site` `~\$10–\$15/yr`), user custom domains (Pro tier), and 1-click BYOA OAuth repo/deploy integrations once beta demand validates the investment.

### Core Invariant: Draft vs. Published Snapshot Separation
Publishing remains completely decoupled from the visual editor:
- **Drafts (`portfolios.data`)** are mutable, private, autosaved continuously, and accessible only to the authenticated owner.
- **Published Sites (`published_snapshots.document_data`)** are **immutable frozen snapshots** generated when the user explicitly clicks **Publish**.
- Continuing to edit or break a draft in Studio **never affects the live public portfolio** until the creator publishes a new snapshot.
- Rolling back to any earlier published version is an instant, zero-rebuild metadata pointer swap (`portfolios.active_published_snapshot_id`).

---

## 2. Mode A: PortForYow-Managed Publishing (Zero-Budget Beta → Branded Scale)

### 2.1 Public URLs, Slugs & Zero-Cost Origin Isolation
- **Critical Security Architecture — Separate Origin at `\$0`** (see [SECURITY.md](./SECURITY.md)):
  - **MVP / Beta (`\$0` domain cost)**:
    - Authenticated Studio App & API: `https://portforyow-app.<account>.workers.dev`
    - Published User Portfolios: `https://portforyow-sites.<account>.workers.dev/p/{slug}`
    - Because browsers isolate cookies, `localStorage`, and `IndexedDB` strictly by origin, using two free Cloudflare Workers subdomains provides **full same-origin session isolation at `\$0`** without weakening security!
  - **Future Branded Upgrade (Optional `~\$10–\$15/yr` per domain)**:
    - Authenticated App: `https://portforyow.com`
    - Published User Portfolios: `https://portforyow.site/{slug}` (or `https://{slug}.portforyow.site`)
- **Slugs**:
  - Globally unique across active snapshots via partial unique index `published_snapshots (slug) WHERE status = 'active'`.
  - Validated `^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$` with a reserved word denylist (`www`, `app`, `api`, `studio`, `login`, `signup`, `admin`, `cdn`, `assets`, `support`, `billing`, `docs`).
- **Beta Admission & Kill Switch**: Managed publishing is gated by `ENABLE_MANAGED_PUBLISH` + `PUBLISH_KILL_SWITCH`, and limited initially to `1–3` active published portfolios per beta user to keep Supabase Free (`500 MB` DB) and Workers Free (`100K req/day`) well inside free ceilings.

### 2.2 Publishing Sequence Diagram

**Security Invariant — Never Trust Client-Generated HTML**: The client sends ONLY the canonical `PortfolioDocumentV2` (or references the saved server-side draft `portfolioId` + `expectedRevision`), **NEVER** raw client-generated `renderedHtml`. The server validates the document with Zod, sanitizes all text/URLs/CSS tokens, verifies asset ownership, and renders/compiles the published HTML deterministically server-side from the validated canonical document!

```mermaid
sequenceDiagram
    participant Creator as Creator (Studio)
    participant PubAPI as Cloudflare Worker Publish API
    participant DB as Supabase Postgres (Free)
    participant R2 as Cloudflare R2 (Private Bucket)
    participant Edge as Isolated Public Worker (portforyow-sites.*.workers.dev)
    participant Visitor as Public Visitor

    Creator->>PubAPI: POST /api/v1/portfolios/:id/publish ({ slug, seo, expectedRevision }) + JWT
    PubAPI->>PubAPI: Check PUBLISH_KILL_SWITCH, beta admission, rate limit
    PubAPI->>DB: Load saved draft PortfolioDocumentV2 (never raw client HTML!), Zod validate & sanitize
    PubAPI->>R2: Native R2 binding verify all referenced user/platform assets exist
    PubAPI->>DB: Atomic TX: supersede old active snapshot -> insert immutable published_snapshots(active, validated document_data) -> update portfolios.active_published_snapshot_id & status='published'
    PubAPI-->>Creator: { snapshotId, liveUrl: "https://portforyow-sites.<acct>.workers.dev/p/{slug}", publishedAt }

    Visitor->>Edge: GET https://portforyow-sites.<acct>.workers.dev/p/{slug}
    Note over Edge: Counts as 1 Worker request even on Cache API hit (account-wide 100K/day budget!)
    Edge->>Edge: Check per-PoP Cache API (short 60s TTL for slug HTML)
    alt Cache Miss / Expired
        Edge->>DB: Fetch active published_snapshots (read-only)
        Edge->>Edge: Deterministically render sanitized HTML + SEO/OG meta + minimal CSS
    end
    Edge-->>Visitor: 200 OK (Strict CSP + Cache-Control: public, max-age=60)
    Visitor->>Edge: GET /a/{snapshotId}/{assetId} (immutable snapshot-scoped asset URL)
    Edge->>DB: Verify snapshotId is active & references assetId (or cached authorization <= 60s)
    Edge->>R2: Native R2 binding get(objectKey) (immutable browser cache + short edge revalidation on revoke)
```

### 2.3 Worker Request Accounting, Cache Invalidation & Reliable Revocation
- **Accurate Worker Request Accounting**:
  - **Cache API hits STILL count as Cloudflare Worker requests** and share the **account-wide `100,000` requests/day** Workers Free allowance across BOTH the App/API Worker and the Public Portfolio Worker!
  - Only static files served directly by Workers Static Assets (without `run_worker_first`) are exempt from the `100K/day` count.
  - Because each published page view with `N` proxied assets consumes `1 + N` Worker requests on the `*.workers.dev` public Worker (until dedicated public R2 custom-domain CDN buckets are adopted at scale), beta publishing limits and browser `Cache-Control` caching are explicitly modeled in [COST_ANALYSIS.md](./COST_ANALYSIS.md) and [SCALABILITY.md](./SCALABILITY.md).
- **No False Global Cache-Purge Assumptions**:
  - Calling `caches.default.delete()` inside a Cloudflare Worker **only clears the single local edge PoP** handling that request — it does **NOT** globally purge other PoPs!
  - Therefore, PortForYow relies on **short bounded HTML TTLs (`60s` edge Cache API TTL on `/p/{slug}`)** + **immutable versioned asset paths (`/a/{snapshotId}/{assetId}`)** rather than assuming instant local-delete invalidation:
    - **Republish / Rollback**: Updates `published_snapshots` atomically in Postgres; every PoP naturally picks up the new snapshot within `<= 60 seconds` globally, and new snapshot HTML points to fresh `/a/{newSnapshotId}/{assetId}` URLs!
    - **Unpublish / Suspension / Asset Revocation**: Immediately sets `published_snapshots.status = 'unpublished'` (or `'suspended'`). Every PoP returns `404` on `/p/{slug}` and rejects `/a/{snapshotId}/{assetId}` within `<= 60 seconds` globally (browser asset `Cache-Control` for beta managed publishing uses `private, max-age=300` or `public, max-age=300` instead of `1-year immutable` so revoked assets stop serving promptly; `immutable` 1-year headers are reserved for content-addressed public CDN buckets post-beta).

### 2.4 Provider Terms & Commercial-Use Compliance
- **Cloudflare Workers Free & R2 Free**: Explicitly allow commercial use (no non-commercial restriction); standard CDN terms apply (normal portfolio HTML/images/bounded short clips via R2 — not bulk video piracy/streaming hubs).
- **Supabase Free**: Explicitly allows commercial use (no non-commercial prohibition); operational trade-offs (no automated backups, 7-day inactivity auto-pause) are mitigated via weekly manual `pg_dump` backups and active beta usage until Supabase Pro is justified.
- **Vercel Hobby**: Strictly **non-commercial** — MUST NOT be used for monetized or commercial public launches (reserved solely for non-commercial personal dev preview prior to migrating to Cloudflare Workers).

### 2.5 SEO, Metadata, Unpublishing & Abuse Prevention
- **SEO & Social Previews**: Public Worker injects server-rendered `<title>`, `<meta name="description">`, canonical URL, Open Graph (`og:title`, `og:description`, `og:image`), Twitter Card tags, JSON-LD `Person` schema, and `robots.txt` (respecting `seo.noIndex`).
- **Unpublish & Rollback**:
  - **Unpublish**: Marks active snapshot `unpublished`, sets `portfolios.status = 'draft'` → every global PoP returns clean `404` within the `<= 60s` bounded TTL window (and slug can optionally be held by owner for 30 days).
  - **Rollback**: Re-activates any prior snapshot row in 1 click without losing current draft edits; propagates globally within `<= 60s`.
- **Abuse Prevention**: Rate-limited publishing (`10/hr`), automated URL/phishing heuristics, public "Report Abuse" intake linked to `published_snapshots.status = 'suspended'`, and strict CSP headers on every published page.

---

## 3. Mode B: Bring Your Own Account (BYOA — Post-Beta Capability)

*(Deferred past the first Zero-Budget Beta so no OAuth app maintenance or automated deployment plumbing blocks MVP launch; users can immediately upload their Phase 4 Export ZIP manually to GitHub Pages, Cloudflare Pages, or Netlify Drop for free. Architecture preserved below for Phase 7B+.)*

Allows technical and ambitious non-technical users to publish directly to their own GitHub repository and/or chosen static host (GitHub Pages, Cloudflare Pages, or Vercel — subject to each user's own account terms) with **100% ownership portability** and **zero PortForYow vendor lock-in**.

### 3.1 Minimal-Scope OAuth & Token Security
- **GitHub Integration**: Prefer a **GitHub App** (fine-grained per-repository `Contents: Read & Write` + `Metadata: Read` permissions) over a classic OAuth `repo` scope (which grants access to *all* private repos!).
- **Vercel Integration**: Official Vercel OAuth integration scoped strictly to creating/deploying the user's selected portfolio project.
- **Token Storage & Revocation**: Access/refresh tokens are encrypted server-side (AES-256-GCM) in `oauth_connections` (never exposed to browser JS), with a 1-click **Disconnect & Revoke** button in Account Settings that revokes the token at the provider and deletes it locally.

### 3.2 BYOA Publishing Flow & Beginner-Friendly UX
1. **Guided 3-Step Wizard ("Publish to Your Own Site")** tailored for non-developers:
   - **Step 1**: Choose **"Instant PortForYow Link (Recommended for Beginners)"** OR **"Host on Your Own GitHub / Vercel (Free & Yours Forever)"**.
   - **Step 2 (BYOA)**: Click **Connect GitHub** → PortForYow creates (or lets user pick) a clean repository (e.g., `my-portfolio`) and commits the deterministic static output generated by the **Export Engine** (`index.html`, `styles.css`, `runtime.js`, `assets/*`, `README.md`) with a clean commit message (`Publish v3 from PortForYow`).
   - **Step 3 (Optional Auto-Deploy)**: Enable GitHub Pages automatically OR click **Connect Vercel** to deploy the generated repo to `*.vercel.app` (and attach a custom domain there).
2. **Updating Existing Deployments**: Subsequent publishes commit cleanly to the same branch (`main`) using GitHub Git Trees API (atomic multi-file commit with full Git version history), triggering automatic redeployment on Vercel or GitHub Pages.
3. **No User Supabase Project Needed**: Exported/BYOA static portfolios are pure static HTML/CSS/JS + bundled assets — users **never** need to create or configure their own Supabase project! *(Optional contact form submissions on static BYOA sites can point cleanly to `mailto:` or a user-provided Formspree/Web3Forms endpoint, or an optional PortForYow hosted form relay in future tiers.)*
4. **Error Recovery**: Handles expired OAuth tokens (re-auth prompt), deleted repositories (offer to recreate or relink), merge conflicts (force-option or dedicated `portforyow-published` branch), and partial upload failures with actionable plain-language recovery steps.
