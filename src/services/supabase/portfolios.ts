import type { ExtractedDocumentAssetRef } from "@/domain/document/migrations";
import type {
  CreatePortfolioInput,
  PortfolioRecord,
  UpdatePortfolioInput,
} from "@/types/supabase";
import { authService, slugifyHandle } from "./auth";
import { supabase } from "./client";

const PORTFOLIO_COLUMNS =
  "id, user_id, name, handle, description, template_id, mode, status, theme_bg, theme_accent, theme_text, section_count, data, created_at, updated_at";
const PORTFOLIO_COLUMNS_V2 = `${PORTFOLIO_COLUMNS}, schema_version, doc_revision`;

function getPortfolioColumns(): string {
  return isAtomicSaveRpcEnabled() ? PORTFOLIO_COLUMNS_V2 : PORTFOLIO_COLUMNS;
}

export class PortfolioRevisionConflictError extends Error {
  public readonly code = "REVISION_CONFLICT";
  public readonly currentRevision?: number;
  public readonly currentUpdatedAt?: string;

  constructor(message: string, opts?: { currentRevision?: number; currentUpdatedAt?: string }) {
    super(message);
    this.name = "PortfolioRevisionConflictError";
    this.currentRevision = opts?.currentRevision;
    this.currentUpdatedAt = opts?.currentUpdatedAt;
  }
}

export class PortfolioAssetOwnershipError extends Error {
  public readonly code = "UNAUTHORIZED_ASSET_REF";

  constructor(message: string) {
    super(message);
    this.name = "PortfolioAssetOwnershipError";
  }
}

export function isAtomicSaveRpcEnabled(): boolean {
  const atomic =
    String(import.meta.env.VITE_ENABLE_ATOMIC_SAVE_RPC || "").toLowerCase() === "true";
  const r2 = String(import.meta.env.VITE_ENABLE_R2_ASSETS || "").toLowerCase() === "true";
  // Coordinate flags: enabling R2 asset references always enforces atomic RPC save so
  // asset_references stay synchronized and never hit the BEFORE UPDATE bypass guard.
  return atomic || r2;
}

export interface AtomicSaveOptions {
  expectedRevision?: number;
  expectedUpdatedAt?: string;
  schemaVersion?: number;
  assetRefs: ExtractedDocumentAssetRef[];
  forceOverwrite?: boolean;
}

export const portfoliosService = {
  async list(): Promise<PortfolioRecord[]> {
    const { data, error } = await supabase
      .from("portfolios")
      .select(getPortfolioColumns())
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as PortfolioRecord[];
  },

  async get(id: string): Promise<PortfolioRecord> {
    const { data, error } = await supabase
      .from("portfolios")
      .select(getPortfolioColumns())
      .eq("id", id)
      .single();
    if (error) throw error;
    return data as unknown as PortfolioRecord;
  },

  async create(payload: CreatePortfolioInput = {}): Promise<PortfolioRecord> {
    const user = await authService.getUser();
    if (!user) throw new Error("You must be signed in to create a PortForYow.");

    const name =
      String(payload.name ?? "Untitled PortForYow")
        .trim()
        .slice(0, 120) || "Untitled PortForYow";
    const handle = slugifyHandle(payload.handle || name);
    const description = String(payload.description ?? "")
      .trim()
      .slice(0, 500);

    const row = {
      user_id: user.id,
      name,
      handle,
      description,
      template_id: payload.template_id ?? null,
      mode: payload.mode || "blank",
      status: payload.status === "published" ? "published" : "draft",
      theme_bg: payload.theme_bg || "#111111",
      theme_accent: payload.theme_accent || "#4E7276",
      theme_text: payload.theme_text || "#E8E8E8",
      section_count: Number.isFinite(payload.section_count)
        ? Math.max(0, Number(payload.section_count))
        : 0,
      data: payload.data && typeof payload.data === "object" ? payload.data : {},
    };

    const { data, error } = await supabase
      .from("portfolios")
      .insert(row)
      .select(getPortfolioColumns())
      .single();
    if (error) throw error;
    return data as unknown as PortfolioRecord;
  },

  async update(id: string, patch: UpdatePortfolioInput = {}): Promise<PortfolioRecord> {
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) {
      const cleanName = String(patch.name).trim().slice(0, 120);
      if (!cleanName) throw new Error("Portfolio name cannot be empty.");
      updates.name = cleanName;
    }
    if (patch.handle !== undefined) updates.handle = slugifyHandle(patch.handle);
    if (patch.description !== undefined) {
      updates.description = String(patch.description).trim().slice(0, 500);
    }
    if (patch.template_id !== undefined) updates.template_id = patch.template_id;
    if (patch.mode !== undefined) updates.mode = patch.mode;
    if (patch.status !== undefined) {
      updates.status = patch.status === "published" ? "published" : "draft";
    }
    if (patch.theme_bg !== undefined) updates.theme_bg = patch.theme_bg;
    if (patch.theme_accent !== undefined) updates.theme_accent = patch.theme_accent;
    if (patch.theme_text !== undefined) updates.theme_text = patch.theme_text;
    if (patch.section_count !== undefined) {
      updates.section_count = Math.max(0, Number(patch.section_count) || 0);
    }
    if (patch.data !== undefined && typeof patch.data === "object") {
      updates.data = patch.data;
    }

    const { data, error } = await supabase
      .from("portfolios")
      .update(updates)
      .eq("id", id)
      .select(getPortfolioColumns())
      .single();
    if (error) throw error;
    return data as unknown as PortfolioRecord;
  },

  /**
   * Canonical Studio save path enforcing optimistic concurrency and atomic asset-reference
   * synchronization (prevents bypassing ownership & revision checks).
   * - When `VITE_ENABLE_ATOMIC_SAVE_RPC=true` (after Phase 3 DB migration is applied), calls
   *   `p3_save_portfolio_with_assets` atomically in a single PostgreSQL transaction.
   * - Prior to live Phase 3 migration rollout, enforces optimistic `updated_at` concurrency
   *   on the existing `portfolios` schema without breaking saved portfolios.
   */
  async saveAtomic(
    id: string,
    patch: UpdatePortfolioInput,
    opts: AtomicSaveOptions
  ): Promise<PortfolioRecord> {
    const user = await authService.getUser();
    if (!user) throw new Error("You must be signed in to save this PortForYow.");

    if (isAtomicSaveRpcEnabled()) {
      const { data: rpcRows, error: rpcError } = await supabase.rpc(
        "p3_save_portfolio_with_assets",
        {
          p_portfolio_id: id,
          p_user_id: user.id,
          p_expected_revision: opts.forceOverwrite ? null : (opts.expectedRevision ?? null),
          p_schema_version: opts.schemaVersion ?? 1,
          p_name: patch.name ?? null,
          p_handle: patch.handle ? slugifyHandle(patch.handle) : null,
          p_description: patch.description ?? null,
          p_template_id: patch.template_id ?? null,
          p_mode: patch.mode ?? null,
          p_status: patch.status ?? null,
          p_theme_bg: patch.theme_bg ?? null,
          p_theme_accent: patch.theme_accent ?? null,
          p_theme_text: patch.theme_text ?? null,
          p_section_count: patch.section_count ?? null,
          p_data: patch.data ?? null,
          p_asset_refs: opts.assetRefs,
        }
      );

      if (rpcError) throw rpcError;
      const row = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
      if (!row?.ok) {
        if (row?.error_code === "REVISION_CONFLICT") {
          throw new PortfolioRevisionConflictError(
            "This portfolio was modified in another tab or session.",
            {
              currentRevision:
                typeof row.current_revision === "number" ? row.current_revision : undefined,
              currentUpdatedAt:
                typeof row.updated_at === "string" ? row.updated_at : undefined,
            }
          );
        }
        if (row?.error_code === "UNAUTHORIZED_ASSET_REF") {
          throw new PortfolioAssetOwnershipError(
            "One or more referenced assets do not belong to your account or are not verified."
          );
        }
        throw new Error(`Atomic save rejected (${row?.error_code || "UNKNOWN_ERROR"}).`);
      }

      const refreshed = await this.get(id);
      return {
        ...refreshed,
        doc_revision:
          typeof row.new_revision === "number" ? row.new_revision : refreshed.doc_revision,
        schema_version: opts.schemaVersion ?? refreshed.schema_version,
      };
    }

    // Pre-migration optimistic concurrency fallback using `updated_at`
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) {
      const cleanName = String(patch.name).trim().slice(0, 120);
      if (!cleanName) throw new Error("Portfolio name cannot be empty.");
      updates.name = cleanName;
    }
    if (patch.handle !== undefined) updates.handle = slugifyHandle(patch.handle);
    if (patch.description !== undefined) {
      updates.description = String(patch.description).trim().slice(0, 500);
    }
    if (patch.template_id !== undefined) updates.template_id = patch.template_id;
    if (patch.mode !== undefined) updates.mode = patch.mode;
    if (patch.status !== undefined) {
      updates.status = patch.status === "published" ? "published" : "draft";
    }
    if (patch.theme_bg !== undefined) updates.theme_bg = patch.theme_bg;
    if (patch.theme_accent !== undefined) updates.theme_accent = patch.theme_accent;
    if (patch.theme_text !== undefined) updates.theme_text = patch.theme_text;
    if (patch.section_count !== undefined) {
      updates.section_count = Math.max(0, Number(patch.section_count) || 0);
    }
    if (patch.data !== undefined && typeof patch.data === "object") {
      updates.data = patch.data;
    }

    let query = supabase
      .from("portfolios")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id);

    if (!opts.forceOverwrite && opts.expectedUpdatedAt) {
      query = query.eq("updated_at", opts.expectedUpdatedAt);
    }

    const { data, error } = await query.select(getPortfolioColumns()).maybeSingle();
    if (error) throw error;
    if (!data) {
      // Distinguish revision conflict vs deleted/unauthorized portfolio
      const latest = await this.get(id).catch(() => null);
      if (latest && latest.user_id === user.id) {
        throw new PortfolioRevisionConflictError(
          "This portfolio was modified in another tab or session.",
          { currentUpdatedAt: latest.updated_at }
        );
      }
      throw new Error("Portfolio not found or you do not have permission to update it.");
    }
    return data as unknown as PortfolioRecord;
  },

  async createVersionCheckpoint(
    portfolioId: string,
    opts: {
      reason?: "manual" | "pre_migration" | "pre_publish" | "restore_backup";
      label?: string;
      pinned?: boolean;
    } = {}
  ): Promise<{ versionId: string; versionNumber: number; prunedCount: number }> {
    const user = await authService.getUser();
    if (!user) throw new Error("You must be signed in to create a version checkpoint.");
    const { data: rpcRows, error } = await supabase.rpc("p3_create_portfolio_version", {
      p_portfolio_id: portfolioId,
      p_user_id: user.id,
      p_reason: opts.reason ?? "manual",
      p_label: opts.label ?? "",
      p_pinned: Boolean(opts.pinned),
    });
    if (error) throw error;
    const row = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
    if (!row?.ok) {
      throw new Error(`Version checkpoint rejected (${row?.error_code || "UNKNOWN_ERROR"}).`);
    }
    return {
      versionId: String(row.version_id),
      versionNumber: Number(row.version_number),
      prunedCount: Number(row.pruned_count ?? 0),
    };
  },

  async duplicate(portfolio: PortfolioRecord): Promise<PortfolioRecord> {
    const copyName = `${portfolio.name || "Untitled PortForYow"} (Copy)`.slice(0, 120);
    const copyHandle = slugifyHandle(`${portfolio.handle || "portfolio"}-copy`);
    const clonedData = portfolio.data
      ? (JSON.parse(JSON.stringify(portfolio.data)) as Record<string, unknown>)
      : {};
    clonedData.title = copyName;
    clonedData.handle = copyHandle;

    return this.create({
      name: copyName,
      handle: copyHandle,
      description: portfolio.description || "",
      template_id: portfolio.template_id,
      mode: portfolio.mode || "blank",
      status: "draft",
      theme_bg: portfolio.theme_bg,
      theme_accent: portfolio.theme_accent,
      theme_text: portfolio.theme_text,
      section_count: portfolio.section_count || 0,
      data: clonedData,
    });
  },

  async remove(id: string): Promise<boolean> {
    const { error } = await supabase.from("portfolios").delete().eq("id", id);
    if (error) throw error;
    return true;
  },
};
