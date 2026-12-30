export interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS?: AssetsFetcher;
  APP_ENV?: string;
  FLAG_R2_UPLOADS?: string;
  FLAG_MANAGED_PUBLISH?: string;
  FLAG_MEYU_LLM?: string;
  FLAG_BYOA_PUBLISH?: string;
  FLAG_BETA_INVITE_ONLY?: string;
  SUPABASE_URL?: string;
  SUPABASE_JWT_SECRET?: string;
}

export interface RuntimeFeatureFlags {
  r2Uploads: boolean;
  managedPublish: boolean;
  meyuLlm: boolean;
  byoaPublish: boolean;
  betaInviteOnly: boolean;
}
