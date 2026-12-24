import type {
  CreatePortfolioInput,
  PortfolioRecord,
  UpdatePortfolioInput,
} from "@/types/supabase";
import { authService, slugifyHandle } from "./auth";
import { supabase } from "./client";

const PORTFOLIO_COLUMNS =
  "id, user_id, name, handle, description, template_id, mode, status, theme_bg, theme_accent, theme_text, section_count, data, created_at, updated_at";

export const portfoliosService = {
  async list(): Promise<PortfolioRecord[]> {
    const { data, error } = await supabase
      .from("portfolios")
      .select(PORTFOLIO_COLUMNS)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as PortfolioRecord[];
  },

  async get(id: string): Promise<PortfolioRecord> {
    const { data, error } = await supabase
      .from("portfolios")
      .select(PORTFOLIO_COLUMNS)
      .eq("id", id)
      .single();
    if (error) throw error;
    return data as PortfolioRecord;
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
      .select(PORTFOLIO_COLUMNS)
      .single();
    if (error) throw error;
    return data as PortfolioRecord;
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
      .select(PORTFOLIO_COLUMNS)
      .single();
    if (error) throw error;
    return data as PortfolioRecord;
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
