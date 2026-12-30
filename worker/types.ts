import type { R2BucketLike } from "./storage/StorageAdapter";

export interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS?: AssetsFetcher;
  PORTFOLIO_ASSETS?: R2BucketLike;
  APP_ENV?: string;
  FLAG_R2_UPLOADS?: string;
  FLAG_MANAGED_PUBLISH?: string;
  FLAG_MEYU_LLM?: string;
  FLAG_BYOA_PUBLISH?: string;
  FLAG_BETA_INVITE_ONLY?: string;
  UPLOADS_KILL_SWITCH?: string;

  // Server-side Supabase credentials (set via `wrangler secret put` in Phase 2B)
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string; // Modern opaque `sb_secret_...` key (maps to Postgres `service_role`)
  // Optional: ONLY for unit tests / legacy HS256 projects (NOT required for Supabase ES256 JWKS)
  SUPABASE_JWT_SECRET?: string;

  // Server-side R2 presigning credentials (set via `wrangler secret put` in Phase 2B)
  R2_ACCOUNT_ID?: string;
  R2_BUCKET_NAME?: string;
  R2_ENDPOINT?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  // Optional server-controlled namespace isolation prefix (e.g. "staging/" when sharing a private bucket)
  R2_KEY_PREFIX?: string;
}

export interface RuntimeFeatureFlags {
  r2Uploads: boolean;
  managedPublish: boolean;
  meyuLlm: boolean;
  byoaPublish: boolean;
  betaInviteOnly: boolean;
  uploadsKillSwitch: boolean;
}
