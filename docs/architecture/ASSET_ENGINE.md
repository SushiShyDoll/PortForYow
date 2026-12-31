# PortForYow — Cloudflare R2 Asset Engine V2.1 (Zero-Budget MVP)

**Status:** Phase 2A Local Complete / Phase 2B Controlled Staging Integration (Single Hosted Supabase Architecture)
**Active Staging Environment:** Worker `portforyow-app-staging` (`https://portforyow-app-staging.portforyow.workers.dev`) bound to private R2 bucket `portforyow-staging-assets` (`R2_KEY_PREFIX=""`), backed by the single existing Supabase project (`andshonhztmlimdgpmmh`) via modern `SUPABASE_SECRET_KEY` (`sb_secret_...`).
**Future Production Environment (Disabled):** Production Worker `portforyow-app` and private bucket `portforyow` (`R2_KEY_PREFIX="portforyow-assets/"`) remain inactive during pre-launch development so only one hosted Asset Engine writes asset references to the shared Supabase database at a time.

---

## 1. Architecture Principles & Provider-Independent Storage Adapter

- **Separation of Responsibilities**:
  - **Cloudflare R2** stores binary objects (images, videos, motion assets, thumbnails) with **\$0 egress fees** (`10 GB-mo`, `1M` Class A, `10M` Class B Always-Free).
  - **Supabase PostgreSQL** remains the single authority for authentication, ownership, asset metadata (`public.assets`), reference counting (`public.asset_references`), quotas (`public.user_storage_usage`), and RLS policies.
- **Provider Independence (`StorageAdapter`)**:
  No editor UI or API route couples directly to Cloudflare R2 APIs or AWS SDKs. All storage calls pass through `StorageAdapter` (`worker/storage/StorageAdapter.ts`).
  - **Zero-Budget Cloudflare Worker Implementation (`CloudflareR2WorkerAdapter`)**:
    - Uses the **native Cloudflare Workers `R2Bucket` binding** (`env.PORTFORYOW_BUCKET`) for in-network `headObject`, `getRange` (magic-byte verification), `copyObject` (temp → immutable finalized key), `deleteObject`, and authorized public delivery.
    - Uses lightweight **WebCrypto SigV4 (`aws4fetch`)** with the prepared bucket-scoped R2 credentials (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`) exclusively to mint short-lived presigned `PUT` and `GET` URLs — avoiding heavy Node `@aws-sdk/client-s3` overhead. *(Actual CPU timing and compatibility with `wrangler` & live R2 must be verified by real tests in Phase 1/2 before production use.)*

```ts
export interface StorageAdapter {
  readonly providerName: "cloudflare_r2" | string;
  createPresignedUploadUrl(params: {
    objectKey: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds: number;
    checksumSha256?: string;
  }): Promise<{ url: string; headers: Record<string, string>; expiresAt: string }>;

  createPresignedReadUrl(params: {
    objectKey: string;
    expiresInSeconds: number;
    responseContentDisposition?: string;
  }): Promise<{ url: string; expiresAt: string }>;

  headObject(objectKey: string): Promise<{
    exists: boolean;
    contentLength?: number;
    contentType?: string;
    etag?: string;
  }>;

  deleteObject(objectKey: string): Promise<void>;
  copyObject(sourceKey: string, destKey: string): Promise<void>;
}
```

Switching to S3, GCS, or Backblaze B2 in the future requires implementing only a new `StorageAdapter` class with zero editor or schema changes.

---

## 2. Object Key Organization

Every object key is **generated exclusively server-side** using verified Supabase user UUIDs and random ULIDs/UUIDs (`assetId`), preventing filename collisions, path traversal (`../`), and cross-user spoofing. User prefixes are virtual key paths in object storage — **no manual folder creation is ever required**.

| Prefix | Scope | Example Object Key | Purpose |
| :--- | :--- | :--- | :--- |
| `platform/images/` | Platform (SWI) | `platform/images/{assetId}.{ext}` | Curated template portraits, covers, stock imagery (shared across all users without duplication) |
| `platform/icons/` | Platform (SWI) | `platform/icons/{assetId}.svg` | Sanitized SWI UI & decorative vector icons |
| `platform/backgrounds/` | Platform (SWI) | `platform/backgrounds/{assetId}.{ext}` | Textures, gradients, abstract backdrops |
| `platform/motion/` | Platform (SWI) | `platform/motion/{assetId}.{webp\|json\|webm}` | Pre-rendered animated WebP/WebM and Lottie JSON motion assets |
| `platform/videos/` | Platform (SWI) | `platform/videos/{assetId}.mp4` | Optimized ambient/showcase platform videos |
| `users/{userId}/images/` | User-owned | `users/{userUuid}/images/{assetId}.{ext}` | User-uploaded photos, portraits, project screenshots |
| `users/{userId}/videos/` | User-owned | `users/{userUuid}/videos/{assetId}.mp4` | User-uploaded optimized videos (max 20 MB MVP) |
| `users/{userId}/generated/` | User-owned | `users/{userUuid}/generated/{assetId}.{ext}` | Future AI-generated or processed media outputs |
| `users/{userId}/thumbnails/` | User-owned | `users/{userUuid}/thumbnails/{assetId}.webp` | Poster frames and inspector preview thumbnails |
| `users/{userId}/temporary/` | User-owned | `users/{userUuid}/temporary/{assetId}.{ext}` | Short-lived scratch uploads (auto-expired via R2 Lifecycle Rule after 24h) |

**Platform Asset Reuse**: When a user applies a template or picks a platform asset, `PortfolioDocumentV2` references the shared `platform` `assetId` — **zero binary copying** and **0 bytes counted against the user's 50 MB quota**.

---

## 3. Asset Metadata Registry & Safe Reference Tracking

Backed by `public.assets` and `public.asset_references` (full DDL in [DATABASE_DESIGN.md](./DATABASE_DESIGN.md)):
- **Metadata fields**: `id`, `owner_id`, `scope`, `original_filename` (sanitized for display only, never used in key), `object_key`, `storage_provider`, `mime_type`, `size_bytes`, `width`, `height`, `duration_sec`, `visibility`, `upload_status`, `category`, `sha256_hash`, `license_meta` (source, license type, attribution text), `created_at`, `updated_at`.
- **Reference Tracking**: On every portfolio draft save (`PATCH /api/v1/portfolios/:id/draft`) and publish (`POST /api/v1/portfolios/:id/publish`), the server extracts all referenced `assetId`s from `PortfolioDocumentV2.assets` and reconciles `public.asset_references` inside the same transaction.
- **Safe Deletion Flow**:
  1. User clicks **Delete Asset** → `DELETE /api/v1/assets/:assetId`.
  2. Server checks `asset_references` (both active drafts and active `published_snapshots`).
  3. If referenced, API returns `409 ASSET_IN_USE` with the list of portfolio names/pages using it so the UI warns the user rather than silently breaking live sites.
  4. If unused (or user confirms force-detach), server sets `upload_status = 'deleting'`, marks `purge_after = NOW() + INTERVAL '7 days'`, and **keeps the asset's bytes counted in `retained_deleted_bytes` (part of both global storage accounting AND optionally user quota or soft-reclaim only after physical R2 `DeleteObject` confirms removal!)** so deleted-but-still-stored objects can never silently breach the 9 GB global R2 safeguard!

---

## 4. Direct-to-R2 Immutable Upload Lifecycle (Temp-to-Final Anti-Overwrite Flow)

Browser uploads go **directly to Cloudflare R2** via short-lived SigV4 presigned `PUT` URLs targeting a **single-use temporary upload key** (`users/{userId}/temporary/{uploadId}`), NEVER directly to a finalized asset key!

**Why Temporary Upload Keys + Immutable Finalized Objects?**
- Prevents **presigned PUT URL replay/reuse**: even if a client retains the 120-second presigned PUT URL after calling `/finalize`, re-uploading to `users/{userId}/temporary/{uploadId}` can **never overwrite or poison** the immutable finalized object at `users/{userId}/{category}/{assetId}.{ext}`!
- Guarantees that every finalized object in `images/`, `videos/`, `thumbnails/`, or `generated/` passed server-side size + magic-byte verification before ever becoming readable.

```mermaid
sequenceDiagram
    participant Browser as Studio Browser
    participant API as Cloudflare Worker API
    participant DB as Supabase Postgres
    participant R2 as Cloudflare R2 (Private Bucket)

    Browser->>API: 1. POST /api/v1/assets/upload-url (JWT + filename, mimeType, sizeBytes, category)
    API->>API: 2. Check UPLOADS_KILL_SWITCH, beta admission, rate limit (10/hr), MIME allowlist, size cap
    API->>DB: 3. Atomic TX: Lock global_storage_ledger + user_storage_usage -> check (used + reserved + retained_deleted + thumbnails + temp + sizeBytes) <= caps -> insert assets(pending, temp_key)
    DB-->>API: Reserved assetId + tempKey (users/{userId}/temporary/{uploadId})
    API->>API: 4. Sign short-lived SigV4 Presigned PUT URL for tempKey ONLY (120s TTL, exact Content-Type & Content-Length)
    API-->>Browser: { assetId, uploadUrl, requiredHeaders, expiresAt }

    Browser->>R2: 5. Direct HTTPS PUT binary bytes to tempKey (exact Content-Length)
    R2-->>Browser: 200 OK (ETag)

    Browser->>API: 6. POST /api/v1/assets/:assetId/finalize ({ width, height, durationSec })
    API->>DB: 7. Verify asset is owned by user AND upload_status = 'pending' (reject replay if already verified!)
    API->>R2: 8. Native R2 head(tempKey) + 16-byte range magic-byte check -> verify exists, actualSize <= reserved
    alt Size mismatch / missing / invalid magic bytes
        API->>R2: Native R2 delete(tempKey)
        API->>DB: Atomic TX: status='failed' & decrement reserved_bytes + global reserved
        API-->>Browser: 400 UPLOAD_VERIFICATION_FAILED
    else Verified
        API->>R2: 9. Copy tempKey -> immutable finalKey (users/{userId}/{category}/{assetId}.{ext}) & delete tempKey
        API->>DB: 10. Atomic TX: status='verified', object_key=finalKey, actual size_bytes, move reserved -> used_bytes (global & user)
        API->>API: Sign short-lived SigV4 Presigned GET URL for finalKey (15m TTL)
        API-->>Browser: { asset, signedReadUrl, storageUsage }
    end
```

### Edge-Case Hardening & Complete Storage Accounting
- **Atomic Global + Per-User Accounting**: Every reservation transaction locks BOTH `platform_storage_ledger` (single row tracking `total_used_bytes`, `total_reserved_bytes`, `total_retained_deleted_bytes`) and `user_storage_usage` (in deterministic lock order: global → user, preventing deadlocks!).
- **Every Byte Accounted Until Physical Removal**:
  - `used_bytes`: All verified user assets (`images/`, `videos/`, `generated/`, AND `thumbnails/`!).
  - `reserved_bytes`: All in-flight `pending` uploads in `temporary/`.
  - `retained_deleted_bytes`: All `deleting` objects held during the 7-day soft-delete grace window; decremented **only after** the cleanup Worker confirms physical `R2Bucket.delete(objectKey)` succeeded!
  - `platform_bytes`: All SWI `platform/*` assets tracked in `platform_storage_ledger` so global `7 GB` warning and `9 GB` upload restriction reflect **100% of actual R2 bucket occupancy**.
- **Concurrent Uploads & Cleanup Consistency**: Cleanup jobs acquire row-level locks (`FOR UPDATE SKIP LOCKED`) only on expired `pending` (`expires_at < NOW()`) or `deleting` (`purge_after < NOW()`) rows so cleanup never interferes with active concurrent uploads.
- **Presigned PUT Replay Prevention**: `finalize` strictly requires `upload_status = 'pending'` (`UPDATE assets ... WHERE id = $1 AND upload_status = 'pending' RETURNING *`) and promotes the object out of `temporary/` to a new immutable `finalKey` that never has a PUT URL issued for it. Any leftover `temporary/*` object is also swept by a 24-hour R2 bucket lifecycle rule.
- **Class A & Class B Operation Monitoring**:
  - Track estimated monthly Class A (`upload-url`, `finalize` copy, `delete`, cleanup `list`) and Class B (`sign-read`, `head`, public Worker cache-miss reads) counters in Postgres / Cloudflare R2 Analytics dashboard, alerting at `70%` of free allowances (`700K` Class A / `7M` Class B).
  - Note: Copying `tempKey → finalKey` consumes 1 extra Class A op (`PutObject`/`CopyObject`) per upload — negligible at beta (`5K` uploads/mo = `0.5%` of R2's `1M` free Class A quota) and worth the strong immutability guarantee!
- **Content Sniffing / Spoofed MIME**: Read first 16 bytes via R2 Range `GET` during `finalize` to confirm real PNG/JPEG/WebP/AVIF/GIF/MP4/WebM signatures match `mime_type`, rejecting spoofed HTML/JS payloads. **Raw user SVG uploads are blocked in MVP**.

---

## 5. Secure Retrieval & Public Delivery Architecture

### 5.1 Editor & Preview Retrieval (Private Bucket)
- **Expiring URLs are NEVER persisted** inside `PortfolioDocumentV2` or `public.portfolios.data`. Only stable `assetId` UUIDs are stored.
- When the Studio opens a portfolio, the client batches all referenced private `assetId`s to `POST /api/v1/assets/sign-read`. The API verifies `assets.owner_id = user.id` (or `scope = 'platform'`) and returns 15-minute presigned GET URLs cached in an in-memory `AssetUrlCache` (auto-refreshed 2 minutes before expiry).

```mermaid
sequenceDiagram
    participant Studio as Studio Editor / Preview
    participant Cache as In-Memory AssetUrlCache
    participant API as Cloudflare Worker API
    participant DB as Supabase Postgres
    participant R2 as Cloudflare R2 (Private Bucket)

    Studio->>Cache: resolveAssetUrl(assetId)
    alt Cache Hit (TTL > 2 min)
        Cache-->>Studio: Cached signedReadUrl
    else Cache Miss / Near Expiry
        Cache->>API: POST /api/v1/assets/sign-read ({ assetIds[] } + JWT)
        API->>DB: Verify ownership (owner_id = user.id OR scope = 'platform') & status = 'verified'
        DB-->>API: Authorized objectKeys[]
        API->>R2: Generate 15-min Presigned GET URLs
        API-->>Cache: { urls: { [assetId]: { url, expiresAt } } }
        Cache-->>Studio: Fresh signedReadUrl
    end
    Studio->>R2: GET signedReadUrl
    R2-->>Studio: Binary asset (0 egress fee)
```

### 5.2 Bucket Topology Evaluation: Single Private Bucket vs. Multi-Bucket

| Strategy | How It Works | Pros | Cons / Risks | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **MVP & Beta (Phases 2–6): Single Private R2 Bucket + Free Isolated Worker Proxy** | Keep the single prepared private R2 bucket (`portforyow-assets`) **100% private**. Private user draft assets use presigned GET URLs. Platform assets (`platform/*`) and explicitly published snapshot assets are served via the separate free `*.workers.dev` public Worker using its native `R2Bucket` binding with `Cache-Control: public, max-age=31536000, immutable` — **\$0 domain purchase and \$0 extra buckets**. | Zero new buckets or domains needed; bucket stays **100% private**; free R2 egress; Cloudflare Cache API cuts R2 Class B reads | Counts dynamic Worker requests only on cache miss (negligible within `100K/day` Free quota during 20–100 user beta) | **Recommended for Zero-Budget MVP (Solo → 100+ users)** |
| **Post-Beta Scale (1,000+ users): 3 Dedicated Buckets (`platform-public`, `user-private`, `published-public`)** | Separate public CDN buckets (attached to custom domains once purchased) from the strictly private `user-private` bucket. Publishing copies referenced user assets into `published-public/{snapshotId}/{assetId}.{ext}` (immutable snapshot isolation!). | Physical blast-radius isolation between private drafts and public sites; zero Worker invocations per image fetch; deleting a draft asset can never break a live published snapshot | Requires creating 2 additional buckets + custom domain (`~\$10–\$15/yr`) — requires owner approval | **Recommended Post-Beta Scale Upgrade (requires owner approval)** |

---

## 6. Environment Variables & Credential Isolation

Configure strictly as **server-side Cloudflare Worker Secrets** (`wrangler secret put` — NEVER `VITE_*`, NEVER in `wrangler.jsonc`, NEVER in Git, NEVER in browser logs):

- `R2_ACCOUNT_ID` — Cloudflare account identifier
- `R2_ACCESS_KEY_ID` — Bucket-scoped R2 API access key ID
- `R2_SECRET_ACCESS_KEY` — Bucket-scoped R2 API secret key
- `R2_BUCKET_NAME` — Prepared private bucket name
- `R2_ENDPOINT` — `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`

*(The project owner will configure actual secrets directly via Cloudflare Dashboard / `wrangler secret put` prior to Phase 2 implementation; no secrets are requested in conversation.)*

---

## 7. Configurable Storage Policy Safeguards & Emergency Kill Switch

All thresholds are stored in Postgres (`platform_controls` / `platform_storage_policy`) — explicitly documented as **application-level safeguards**, not provider billing hard caps (Cloudflare R2 itself bills pay-as-you-go beyond its 10 GB-month Always-Free allowance; see [COST_ANALYSIS.md](./COST_ANALYSIS.md)):

| Policy Parameter | Zero-Budget MVP Target | Enforcement Mechanism |
| :--- | :--- | :--- |
| Platform asset target size | `~1 MB` per image/motion asset (WebP/AVIF/WebM) | Admin ingestion script validates & optimizes prior to `platform/*` upload |
| Initial platform collection | `100+` curated assets (`~100 MB` total) | Seeded once under `platform/*`; reused across all users |
| Free-user storage quota | Configurable (`50 MB` default; can tighten to `25 MB` for 100+ user beta to stretch 10 GB free tier to ~350+ users!) | Enforced atomically in Postgres `reserve_asset_upload` |
| Max single image upload | `10 MB` (client-side optional WebP compression before upload recommended) | Validated in `/api/v1/assets/upload-url` + R2 `Content-Length` |
| Max single direct video upload | `20 MB` (`20,971,520` bytes) | Validated in `/api/v1/assets/upload-url` + R2 `Content-Length` |
| Upload rate limit | `10` uploads/hour, `30` uploads/day per user | Enforced via Postgres sliding-window check (zero Redis cost) |
| Global storage warning threshold | `7 GB` (`70%` of R2 10 GB free tier) | Logs high-priority warning + owner alert banner in admin view |
| Global upload restriction cap | `9 GB` (`90%` of R2 10 GB free tier) | Automatically blocks new uploads with `503 STORAGE_CAPACITY_PAUSED` |
| **Emergency Upload Kill Switch** | `UPLOADS_KILL_SWITCH=true` (env var or DB flag) | Immediately halts all new presigned PUT issuance without redeploying |

---

## 8. Existing Base64 Asset Migration Plan (Not Yet Executed)

Currently `public.portfolios` has `0` rows in production, making pre-launch cutover nearly zero-risk; however, the migration tool MUST still support migrating any user portfolio containing `data:image/...` strings cleanly:

1. **Discovery & Dry-Run**: Script scans `public.portfolios.data` JSONB for `data:image/` strings, computes SHA-256 content hashes per `(user_id, hash)` to deduplicate identical images across sections/portfolios, and prints a byte-count & quota impact report.
2. **Pre-Migration Backup**: Creates a `portfolio_versions` snapshot (`trigger_source = 'pre_r2_migration'`) of each affected portfolio's original JSONB before any mutation.
3. **Upload & Verify**: Decodes each unique Base64 payload, validates magic bytes, uploads to `users/{userId}/images/{assetId}.{ext}`, verifies via `HeadObject`, inserts `assets` (`status = 'verified'`), and updates `user_storage_usage`.
4. **Atomic Document Rewrite**: Replaces inline `data:image/...` strings with `{ assetId }` references in `portfolios.data` + populates `asset_references`.
5. **Verification & Rollback**: Re-validates migrated documents with Zod and verifies every referenced `assetId` resolves to `200 OK` on R2. Rollback simply restores the pre-migration `portfolio_versions` snapshot while leaving R2 objects untouched until confirmed.
6. **Export Compatibility**: `EXPORT_ENGINE` resolves `assetId`s to relative `./assets/` files in ZIP exports (or opt-in inline data URLs for single-file HTML export under size limits), preserving offline portability without bloating the database.
