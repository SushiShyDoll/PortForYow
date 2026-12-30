# PortForYow — Scalability & Controlled Free-Tier Growth Architecture V2.1

**Status:** Proposed Target Architecture — V2.1 Zero-Budget MVP Revision (Pending Owner Approval)
**Design Philosophy:** Run a clean, secure, **\$0/month** MVP from solo development through a 100-user early launch using Cloudflare Workers Free + Cloudflare R2 Free + Supabase Free, governed by strict application guardrails and measurable paid-upgrade triggers.

---

## 1. Controlled Growth Cohorts (Solo → 1,000 Users + Long-Term Horizon)

Explicitly separating **Registered Users**, **Monthly Active Creators (MAU)**, **Peak Concurrent Editors**, **Published Sites**, and **Public Portfolio Visitors** (assuming `15 MB` average user storage within configurable `25–50 MB` caps, `40%` publish rate, `50` avg monthly visits per published site, and `~250 KB` DB footprint per user across JSONB drafts + versions + asset metadata):

| Metric | Solo Dev (`1`) | 20-User Private Beta | 50-User Private Beta | 100-User Early Launch | 1,000-User Growth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Registered Users** | `1` | `20` | `50` | `100` | `1,000` |
| **Monthly Active Creators (MAU)** | `1` | `15` (75% beta) | `30` (60% beta) | `40` (40%) | `300` (30%) |
| **Peak Concurrent Studio Editors** | `1` | `2–4` | `4–8` | `5–12` | `15–35` |
| **Active Published Portfolios** | `1–3` | `8` | `20` | `40` | `400` |
| **Monthly Public Portfolio Visits** | `50` | `400` | `1,000` | `2,500` | `20,000` |
| **Est. R2 Storage (User + 0.1 GB Platform)** | `0.12 GB` | `0.40 GB` | `0.85 GB` | `1.60 GB` | `15.2 GB` *(exceeds 10 GB free)* |
| **Est. Supabase DB Size (No Base64!)** | `~2 MB` | `~5 MB` | `~13 MB` | `~25 MB` | `~250 MB` *(50% of 500 MB free)* |
| **Est. Supabase Monthly DB Egress** | `< 10 MB` | `~50 MB` | `~150 MB` | `~350 MB` | `~3.2 GB` *(64% of 5 GB free)* |
| **Cloudflare Worker Account-Wide Dynamic API Calls / Day** *(App API + Public Worker HTML + Proxied Assets — Cache API hits STILL count!)* | `~60` | `~500` | `~1,200` | `~2,800` | `~22,000` *(22% of 100K/day account-wide free cap; drops to `~8K` once public R2 CDN buckets bypass Worker)* |
| **R2 Class A Ops / Month (Uploads/Lists)** | `~100` | `~1,000` | `~2,500` | `~5,000` | `~50,000` *(5% of 1M free)* |
| **R2 Class B Ops / Month (Reads, Edge Cached)** | `~500` | `~5,000` | `~12,500` | `~25,000` | `~250,000` *(2.5% of 10M free)* |
| **Meyu AI Paid Calls (MVP Flag = OFF)** | `0` (`\$0`) | `0` (`\$0`) | `0` (`\$0`) | `0` (`\$0`) | Optional: `3,000` (`10/MAU`) if approved |

*(Long-Term Horizon: At `10,000` users → ~`150 GB` R2, ~`2.5 GB` DB, ~`80K` Worker req/day; at `100,000` users → ~`1.5 TB` R2, ~`25 GB` DB, ~`500K` Worker req/day. The Modular Monolith transitions smoothly without re-architecture.)*

---

## 2. Controlled Free-Tier-First Beta Safeguards

Free-tier allowances are **not guaranteed billing hard caps** (especially on R2 pay-as-you-go where exceeding 10 GB incurs metered charges!). Every beta rollout MUST enforce these zero-cost controls via `public.platform_controls` + Cloudflare Worker middleware:

1. **Configurable User Admission Caps**: Gate signups via invite codes (`beta_invites`) and `max_registered_users` (`20` → `50` → `100`) so organic spikes cannot overwhelm free quotas unexpectedly.
2. **Per-User Storage Quotas**: `25 MB`–`50 MB` per user enforced atomically in Postgres (`reserve_asset_upload`); max `10 MB` image, max `15–20 MB` direct video.
3. **Global R2 Safeguards**: `7 GB` warning alert → `9 GB` hard upload pause (`503 STORAGE_CAPACITY_PAUSED`), keeping usage safely below Cloudflare R2's `10 GB` Always-Free ceiling until the owner approves metered storage.
4. **Zero-Cost Upload & API Rate Limits**: Postgres sliding-window counters (`10` uploads/hr, `30`/day per user; `10` publishes/hr; `60` req/min per IP) — zero paid Redis needed up to `1,000+` users.
5. **Manual Database Backups & Recovery Drills (Supabase Free)**: Weekly `pg_dump --format=custom` script + quarterly local `pg_restore` drill (since Supabase Free has no automated backups). Monitor Supabase dashboard weekly to avoid accidental 7-day inactivity auto-pause during quiet development weeks.
6. **Feature Flags & Emergency Kill Switches**: Instant DB/env toggles (`UPLOADS_KILL_SWITCH`, `AI_KILL_SWITCH`, `PUBLISH_KILL_SWITCH`, `ENABLE_R2_UPLOADS`, `ENABLE_MANAGED_PUBLISH`, `ENABLE_MEYU_LLM`, `ENABLE_BYOA_PUBLISH`) halt risky operations immediately with zero redeploy.
7. **Zero-Cost Usage Monitoring & Account-Wide Worker Accounting**: Weekly checklist reviewing Cloudflare R2 Storage & Class A/B Ops dashboard, Cloudflare Workers **account-wide** Daily Requests (across BOTH App Worker and Public Worker, noting Cache API hits still count as Worker requests!) & CPU p99, Supabase DB Size/Egress/Auth MAUs, plus a single SQL admin view summarizing top storage users and active published sites.

---

## 3. Bottlenecks & Measurable Paid-Upgrade Triggers

Do **NOT** upgrade prematurely. Trigger each paid upgrade ONLY when its objective metric is crossed:

| Infrastructure Component | Free-Tier Ceiling | Measurable Upgrade Trigger | Recommended Next Step & Cost |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | `100,000` dynamic req/day, `10 ms` CPU/req, 20K static files | Dynamic traffic hits `> 70,000 req/day` OR p99 Worker CPU approaches `> 7 ms` (e.g. heavy server SSR or LLM streaming) | **Cloudflare Workers Paid (`\$5/month`)** — unlocks `10M` req/mo and `30s+` CPU time |
| **Cloudflare R2 Storage** | `10 GB-month`, `1M` Class A, `10M` Class B, `\$0` egress | Global storage hits `7 GB` warning / `9 GB` cap (~`500–600` users at `15 MB` avg) | Owner raises global cap & pays metered R2 (`\$0.0185/GB-mo` in 2027 → only `\$0.10/mo` at `15 GB`, `\$2.60/mo` at `150 GB`) |
| **Branded Custom Domains** | Free `*.workers.dev` origins (`portforyow-app` + `portforyow-sites`) | Ready for public brand launch beyond invite beta | Register 2 domains (app + isolated published sites, `~\$20–\$30/year` total) via Cloudflare Registrar |
| **Supabase Database & Backups** | `500 MB` DB, `5 GB` egress, no auto-backups, 7-day auto-pause | **Any of**: DB reaches `> 350 MB` (`70%`), egress hits `> 3.5 GB/mo`, OR first paying Pro subscribers require automated daily backups & zero auto-pause | **Supabase Pro (`\$25/month`)** — `8 GB` DB, `250 GB` egress, daily backups, never pauses |
| **Meyu LLM APIs** | `\$0` (local deterministic regex only) | Owner approves dedicated monthly AI budget OR paying Pro tier launches | Enable `ENABLE_MEYU_LLM=true` with hard monthly spend cap (`\$5–\$20/mo` starter cap) |
| **Observability & Redis Rate Limiting** | Cloudflare/Supabase native dashboards + Postgres rate limits | Concurrent editors `> 100` (`~5,000+` users) causing Postgres rate-limit write contention or debugging blind spots | Sentry Free (`\$0`) → Sentry Team (`\$26/mo`) + Upstash Redis Free/PayGo (`\$0–\$10/mo`) |
