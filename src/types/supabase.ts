export type PortfolioStatus = "draft" | "published";

export type PortfolioMode = "blank" | "template" | "surprise" | "ai";

/**
 * Matches the existing Supabase `portfolios` table row schema verbatim.
 * Do not alter column names without a reviewed database migration.
 */
export interface PortfolioRecord {
  id: string;
  user_id: string;
  name: string;
  handle: string;
  description: string;
  template_id: string | null;
  mode: PortfolioMode | string;
  status: PortfolioStatus;
  theme_bg: string;
  theme_accent: string;
  theme_text: string;
  section_count: number;
  data: Record<string, unknown>;
  schema_version?: number;
  doc_revision?: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePortfolioInput {
  name?: string;
  handle?: string;
  description?: string;
  template_id?: string | null;
  mode?: PortfolioMode | string;
  status?: PortfolioStatus;
  theme_bg?: string;
  theme_accent?: string;
  theme_text?: string;
  section_count?: number;
  data?: Record<string, unknown>;
  schema_version?: number;
  doc_revision?: number;
}

export interface UpdatePortfolioInput {
  name?: string;
  handle?: string;
  description?: string;
  template_id?: string | null;
  mode?: PortfolioMode | string;
  status?: PortfolioStatus;
  theme_bg?: string;
  theme_accent?: string;
  theme_text?: string;
  section_count?: number;
  data?: Record<string, unknown>;
  schema_version?: number;
  doc_revision?: number;
}
