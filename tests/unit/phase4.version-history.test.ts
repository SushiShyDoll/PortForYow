import { describe, expect, it, vi } from "vitest";
import { PortfolioRevisionConflictError } from "@/services/supabase/portfolios";
import {
  formatVersionError,
  portfolioVersionsService,
  summarizeVersionQuotas,
  type PortfolioVersionRecord,
} from "@/services/supabase/portfolioVersions";
import type { PortfolioRecord } from "@/types/supabase";

const ASSET_UUID = "aaaaaaaa-1111-4444-8888-111111111111";

function makePortfolioRecord(overrides: Partial<PortfolioRecord> = {}): PortfolioRecord {
  return {
    id: "pf-1",
    user_id: "user-1",
    name: "Current Portfolio",
    handle: "current-pf",
    description: "",
    template_id: "noir-monochrome",
    mode: "template",
    status: "draft",
    theme_bg: "#111111",
    theme_accent: "#E5E2DF",
    theme_text: "#E8E8E8",
    section_count: 1,
    schema_version: 2,
    doc_revision: 5,
    data: { title: "Current Portfolio", sections: [] },
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T10:00:00Z",
    ...overrides,
  };
}

function makeVersionRecord(overrides: Partial<PortfolioVersionRecord> = {}): PortfolioVersionRecord {
  return {
    id: "ver-2",
    portfolio_id: "pf-1",
    user_id: "user-1",
    version_number: 2,
    schema_version: 1,
    doc_revision: 2,
    reason: "manual",
    label: "Before Hero Redesign",
    pinned: false,
    snapshot: {
      title: "Restored Hero Title",
      handle: "current-pf",
      mode: "template",
      sections: [
        {
          id: "sec-hero",
          type: "hero",
          data: { firstName: "Ada", portrait: `pf-asset://${ASSET_UUID}` },
        },
      ],
      freeElements: [],
      elementOverrides: { desktop: {}, mobile: {} },
      inlineTextMap: {},
      richTextMap: {},
      groups: [],
    },
    created_at: "2026-12-30T05:00:00Z",
    ...overrides,
  };
}

describe("Checkpoint 4.2 — Version History & Non-Destructive Restore", () => {
  it("summarizes pinned/unpinned version quotas and formats RPC error codes clearly", () => {
    const versions = [
      makeVersionRecord({ id: "v1", version_number: 1, pinned: true }),
      makeVersionRecord({ id: "v2", version_number: 2, pinned: false }),
      makeVersionRecord({ id: "v3", version_number: 3, pinned: false }),
    ];
    const summary = summarizeVersionQuotas(versions);
    expect(summary).toEqual({ unpinnedCount: 2, maxUnpinned: 10, pinnedCount: 1, maxPinned: 5 });
    expect(formatVersionError("PINNED_LIMIT_REACHED")).toContain("5 pinned");
    expect(formatVersionError("SNAPSHOT_TOO_LARGE")).toContain("2 MiB");
    expect(formatVersionError("FORBIDDEN")).toContain("permission");
  });

  it("blocks restoring an older version when a newer cloud doc_revision exists unless explicitly confirmed", async () => {
    const createCheckpoint = vi.fn();
    const saveAtomic = vi.fn();

    await expect(
      portfolioVersionsService.restoreVersion(
        "pf-1",
        makeVersionRecord(),
        { expectedRevision: 4, allowOverwriteNewer: false },
        {
          getPortfolio: async () => makePortfolioRecord({ doc_revision: 5 }),
          createCheckpoint,
          saveAtomic,
        }
      )
    ).rejects.toThrow(PortfolioRevisionConflictError);

    // Must neither create a backup nor mutate the portfolio when a revision conflict is detected
    expect(createCheckpoint).not.toHaveBeenCalled();
    expect(saveAtomic).not.toHaveBeenCalled();
  });

  it("creates an automatic restore_backup checkpoint BEFORE atomically saving restored snapshot and asset refs", async () => {
    const callOrder: string[] = [];
    const createCheckpoint = vi.fn(async (_id, opts) => {
      callOrder.push(`backup:${opts.reason}`);
      return { versionId: "ver-backup-6", versionNumber: 6, prunedCount: 0 };
    });
    const saveAtomic = vi.fn(async (_id, _patch, opts) => {
      callOrder.push(`saveAtomic:rev=${opts.expectedRevision}:refs=${opts.assetRefs.length}`);
      return makePortfolioRecord({ doc_revision: 6, name: "Restored Hero Title" });
    });

    const result = await portfolioVersionsService.restoreVersion(
      "pf-1",
      makeVersionRecord(),
      { expectedRevision: 5, allowOverwriteNewer: false },
      {
        getPortfolio: async () => makePortfolioRecord({ doc_revision: 5 }),
        createCheckpoint,
        saveAtomic,
      }
    );

    expect(result.backupVersionNumber).toBe(6);
    expect(result.restoredRecord.doc_revision).toBe(6);
    expect(callOrder).toEqual(["backup:restore_backup", "saveAtomic:rev=5:refs=1"]);
    expect(saveAtomic.mock.calls[0][2].assetRefs).toEqual(
      expect.arrayContaining([expect.objectContaining({ assetId: ASSET_UUID })])
    );
    expect(saveAtomic.mock.calls[0][2].forceOverwrite).toBe(false);
  });

  it("allows explicit force restore after conflict confirmation while still taking a restore_backup first", async () => {
    const createCheckpoint = vi.fn(async () => ({
      versionId: "ver-backup-7",
      versionNumber: 7,
      prunedCount: 0,
    }));
    const saveAtomic = vi.fn(async () => makePortfolioRecord({ doc_revision: 7 }));

    const result = await portfolioVersionsService.restoreVersion(
      "pf-1",
      makeVersionRecord(),
      { expectedRevision: 4, allowOverwriteNewer: true },
      {
        getPortfolio: async () => makePortfolioRecord({ doc_revision: 5 }),
        createCheckpoint,
        saveAtomic,
      }
    );

    expect(result.backupVersionNumber).toBe(7);
    expect(createCheckpoint).toHaveBeenCalledTimes(1);
    expect(saveAtomic.mock.calls[0][2].forceOverwrite).toBe(true);
  });
});
