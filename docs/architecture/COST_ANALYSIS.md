# PortForYow — Zero-Budget Cost Analysis & Upgrade Economics V2.1

**Pricing Verification Date:** 2026-12-27 / 2026-12-28 (verified via official provider pricing & terms documentation)
**Core Goal:** Achieve a **\$0.00/month** mandatory fixed cost from Solo Development through a controlled 100-user Early Launch — without compromising security or long-term architecture.
**Important Warning:** Free-tier allowances are **not guaranteed provider billing hard caps** (especially Cloudflare R2 pay-as-you-go once billing is enabled). Application-level quotas (`25–50 MB`/user, `7 GB` warning, `9 GB` upload pause) and emergency kill switches are mandatory safeguards.

---

## 1. Verified Official Provider Pricing & Terms (2026-12-27 / 2026-12-28)

| Provider | Free Tier Allowance | Commercial Use Allowed on Free? | Paid Upgrade Entry | Key Overage / Caveat |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Workers + Static Assets** *(Target Host & API)* | Unlimited static asset requests & bandwidth (20K files, 25 MiB/file); `100,000` dynamic Worker req/day (`~3M`/mo); `10 ms` CPU/req (I/O wait excluded); `128 MB` RAM; 5 cron triggers | **Yes** | **Workers Paid: `\$5/month`** (`10M` req/mo, `30M` CPU-ms, up to `30s+` CPU) | Free tier hard-caps daily dynamic requests at `100K/day` (`429` beyond limit) — no surprise Worker bill on Free |
| **Cloudflare R2** *(Existing Private Bucket)* | `10 GB-month` storage, `1M` Class A ops, `10M` Class B ops, **`\$0` egress (unlimited)** | **Yes** | Metered PayGo beyond free tier: **`\$0.0185 / GB-mo`** (effective Jan 1 / Mar 15, 2027; `\$0.015` prior), `\$4.50 / 1M` Class A, `\$0.36 / 1M` Class B | **Metered billing is active** — exceeding `10 GB` or ops incurs pay-as-you-go charges; guarded by `7 GB` warn / `9 GB` hard stop |
| **Supabase** *(Auth + PostgreSQL 17)* | `500 MB` DB, `50,000` MAUs, `5 GB` DB egress + `5 GB` cached egress, `500K` Edge Function invokes | **Yes** | **Supabase Pro: `\$25/month`** (`8 GB` DB, `100K` MAUs, `250 GB` egress, daily backups, never pauses) | **Auto-pauses after 7 days of inactivity**; **no automated backups** (requires weekly manual `pg_dump` script) |
| **Vercel Hobby** *(Temporary Dev Only)* | `100 GB` Fast Data Transfer, `1M` Fluid invocations | **No** (strictly non-commercial) | **Vercel Pro: `\$20/seat/month`** | Cannot legally run commercial beta/product on Hobby; target migration to Cloudflare Workers Free eliminates this `\$20/mo` floor |
| **LLM APIs (Optional Future)** | None guaranteed for production commercial use *(consumer subscriptions do NOT include API credits)* | N/A (Pay-as-you-go API) | Lightweight tier (e.g. Gemini Flash-Lite / Claude Haiku): `~\$0.10–\$0.25` in / `\$0.40–\$1.50` out per 1M tokens → **`\$0.0012 / req`** blended | Disabled in MVP (`ENABLE_MEYU_LLM = false` → `\$0/mo`); requires hard spend cap when enabled later |

---

## 2. Consistent Modeling Assumptions Across All 5 Scenarios

- **Storage per User (Expected vs. Maximum Permitted)**:
  - **Expected average usage**: `15 MB` per user (`+0.10 GB` platform assets) including images, thumbnails, temporary/pending uploads, and retained 7-day soft-deleted objects.
  - **Maximum permitted usage (worst-case ceiling)**: If every admitted user fills 100% of their quota (`50 MB`/user → `1.0 GB` at 20 users, `2.5 GB` at 50 users, `5.0 GB` at 100 users, `50 GB` at 1,000 users — capped globally at `9.0 GB` by the application upload safeguard!).
- **Account-Wide Cloudflare Worker Requests**:
  - Account-wide `100,000 req/day` (`~3M/mo`) is shared across BOTH `portforyow-app` (API) and `portforyow-sites` (published HTML + proxied assets; **Cache API hits still count as Worker requests**). Expected daily load is `~60` (Solo) → `~500` (20 users) → `~1,200` (50 users) → `~2,800` (100 users) → `~22,000` (1,000 users), leaving >75% headroom even at 1,000 users.
- **Database Footprint**: `~250 KB` per registered user across `PortfolioDocumentV2` JSONB (zero Base64!), `portfolio_versions` (capped at 20 auto-checkpoints), `assets`, `asset_references`, and `published_snapshots`.
- **Published Traffic**: `40%` of registered users publish a site averaging `50` visits/month (static assets + edge-cached R2 media = `\$0` egress).
- **Consistent Meyu AI Assumption**:
  - **MVP Baseline (Zero-Budget)**: `ENABLE_MEYU_LLM = false` → **`\$0.00/month`** (100% local deterministic regex Meyu).
  - **Optional Budget-Approved LLM Add-On**: Free quota capped at `5 req/day`, `25 req/month`, projected realistic average **`10 requests / MAU / month`** at `2,500` input + `600` output tokens = **`\$0.0012 / request`** (blended lightweight + occasional mid-tier with prompt caching).

---

## 3. Detailed Cost Projections (5 Required Scenarios)

### Scenario Comparison Table (Monthly USD)

| Cost Dimension | 1. Solo Dev (`1` user) | 2. 20-User Private Beta | 3. 50-User Private Beta | 4. 100-User Early Launch | 5. 1,000-User Growth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Registered / MAU / Public Visits** | `1` / `1` / `50` | `20` / `15` / `400` | `50` / `30` / `1,000` | `100` / `40` / `2,500` | `1,000` / `300` / `20,000` |
| **Est. R2 Storage (Expected 15 MB/user / Max Permitted Ceiling)** | `0.12 GB` / `0.15 GB` | `0.40 GB` / `1.1 GB` | `0.85 GB` / `2.6 GB` | `1.60 GB` / `5.1 GB` | `15.2 GB` / `9.0 GB*` *(capped by app guard)* |
| **Est. Account-Wide Worker Req/Day (App + Public, incl. Cache API hits)** | `~60` | `~500` | `~1,200` | `~2,800` | `~22,000` *(22% of 100K/day)* |
| **MANDATORY SUBSCRIPTIONS (Fixed)** | **`\$0.00`** | **`\$0.00`** | **`\$0.00`** | **`\$0.00`** | **`\$0.00`** *(or `\$30.00` once Pro triggers hit)* |
| — Cloudflare Workers Free (App + API + Public Origin) | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` (`~8K`/day << `100K`/day) |
| — Supabase Free (Auth + Postgres 17) | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` (`250 MB` < `500 MB`; Pro strongly advised for backups) |
| — Domain / Monitoring / Redis | `\$0.00` (`*.workers.dev`, Postgres rate limits, native dashboards) | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` (minimum) |
| **VARIABLE USAGE COSTS (MVP Baseline)** | **`\$0.00`** | **`\$0.00`** | **`\$0.00`** | **`\$0.00`** | **`\$0.10`** |
| — Cloudflare R2 Storage beyond 10 GB (`\$0.0185/GB`) | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.10` (`5.2 GB` billable; `\$0` if cap tightened to `9 MB`/user) |
| — Cloudflare R2 Class A + Class B Ops | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` (`50K` A / `250K` B << free caps) |
| — Cloudflare R2 Egress | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` (unlimited free) |
| — Meyu LLM API (`ENABLE_MEYU_LLM = false`) | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` | `\$0.00` |
| **TOTAL ZERO-BUDGET BASELINE** | **`\$0.00 / mo`** | **`\$0.00 / mo`** | **`\$0.00 / mo`** | **`\$0.00 / mo`** | **`\$0.10 / mo`** *(minimum free-tier floor)* |
| **Potential Overage If Safeguards Fail (Worst-Case Uncapped)** | `\$0` | `\$0` | `\$0` | `\$0` (`5.1 GB` max < `10 GB`) | `\$0.74/mo` if 1K users hit `50 GB` (`40 GB` billable × `\$0.0185`) without `9 GB` cap |
| **OPTIONAL EXPENSES (Only When Justified)** | | | | | |
| — Branded Domains (`portforyow.com` + `.site`) | `\$0` | `\$0` | `~\$2/mo` amortized (`\$24/yr`) | `~\$2/mo` amortized | `~\$2/mo` amortized |
| — Cloudflare Workers Paid (`30s+` CPU, `10M` req) | `\$0` | `\$0` | `\$0` | `\$0` | `\$5.00 / mo` |
| — Supabase Pro (Daily Backups + No Auto-Pause) | `\$0` | `\$0` | `\$0` | `\$0` (manual backups) | **`\$25.00 / mo`** *(recommended at 1K users)* |
| — Optional Meyu Paid LLM (`10 req/MAU` × `\$0.0012`) | `\$0.01` (`10` reqs) | `\$0.18` (`150` reqs) | `\$0.36` (`300` reqs) | `\$0.48` (`400` reqs) | `\$3.60` (`3,000` reqs) |
| **RECOMMENDED GROWTH STACK TOTAL (If Paid Upgrades Activated)** | `\$0.00 / mo` | `\$0.00 / mo` | `\$0.00–\$2.36 / mo` | `\$0.00–\$2.48 / mo` | **`~\$35.70 / mo`** *(vs `\$52/mo` on V2.0 Vercel Pro!)* |

---

## 4. Potential Overage & Operational Risks (Must Be Actively Guarded)

| Risk Vector | Why It Could Happen | Exact Financial / Uptime Impact | Required Zero-Cost Mitigation |
| :--- | :--- | :--- | :--- |
| **R2 Storage Exceeds 10 GB** | 250+ users uploading full 50 MB quotas (`12.5 GB`) | `\$0.0185 / GB-mo` metered charge (very small: `\$0.05` per 2.5 GB, but billed to card on file) | `7 GB` warning + **`9 GB` hard upload pause** + `UPLOADS_KILL_SWITCH` |
| **R2 Class A Abuse Loop** | Buggy client retry loop or malicious user spamming `PutObject` | `\$4.50 / 1M` Class A ops beyond `1M`/mo free | Per-user Postgres rate limit (`10` uploads/hr, `30`/day) + JWT auth required for presign |
| **Supabase 7-Day Auto-Pause** | Zero DB activity for 7 straight days during exam week / quiet dev | App goes temporarily offline until manually resumed in Supabase dashboard | Organic weekly usage + weekly manual `pg_dump` backup script; upgrade to Supabase Pro before paying users arrive |
| **Supabase Free 500 MB DB / 5 GB Egress Cap** | Unpruned `portfolio_versions`, accidental Base64 upload, or uncached public portfolio reads | Project enters read-only / throttled state until upgraded or pruned | Zero Base64 in JSONB (Phase 2), 20-version retention cap, Cloudflare Cache API on published snapshots |
| **Workers Free 10 ms CPU Spike** | Heavy regex/JSON parsing or SSR on large portfolio | Request returns Cloudflare `1102` CPU-limit error | Strict JSON body caps (`<= 512 KB`), client-side ZIP export, pre-rendered HTML caching, upgrade to Workers Paid (`\$5/mo`) if p99 CPU > 7 ms |
| **Unexpected Paid LLM Spend** | Enabling Meyu LLM without hard limits | Unbounded token bill | Keep `ENABLE_MEYU_LLM = false` in MVP; require provider hard monthly cap + `AI_KILL_SWITCH` before enabling |

---

## 5. Measurable Conditions Justifying Each Paid Upgrade

1. **Branded Domains (`~\$20–\$30/year`)**: Justified only when transitioning from invite-only student beta (`20–50` users) to public portfolio sharing (`100+` users) where `*.workers.dev` URLs hurt user trust.
2. **Cloudflare Workers Paid (`\$5/month`)**: Justified ONLY when dynamic Worker traffic exceeds `70,000 req/day` (`70%` of free cap) OR p99 Worker CPU exceeds `7 ms` (e.g., launching server-side SSR or LLM streaming).
3. **Cloudflare R2 Metered Storage (`\$0.0185/GB-mo`)**: Justified ONLY when verified global storage hits the `7–9 GB` safeguard (`~500–600` active users) — incremental cost is under `\$3/month` even at `150 GB`!
4. **Supabase Pro (`\$25/month`)**: Justified ONLY when **(a)** DB disk hits `> 350 MB` (`70%`), **(b)** monthly DB egress hits `> 3.5 GB`, OR **(c)** paying Pro subscribers generate `>= \$30/month` MRR (e.g., just **4 paying users** at `\$8/month` completely fund Supabase Pro + Workers Paid!).
5. **Meyu Paid LLM API Budget (`\$5–\$20/month`)**: Justified ONLY when user revenue or an explicitly approved student research/grant budget covers token spend with hard daily/monthly caps.
6. **Paid Monitoring / Redis (`\$25–\$35/month`)**: Deferred until `> 5,000` users or `> 100` concurrent editors when Postgres rate-limit contention or production debugging complexity measurably justifies it.
