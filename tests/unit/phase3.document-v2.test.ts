import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  detectDocumentSchemaVersion,
  extractAssetReferencesFromDocumentV2,
  migrateV1ToV2,
  v2ToV1Snapshot,
  validateAndNormalizeDocument,
} from "@/domain/document/migrations";
import {
  PORTFOLIO_SCHEMA_VERSION_V2,
  PortfolioDocumentV2Schema,
} from "@/domain/document/schemaV2";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore } from "@/stores/editorStore";
import type { EditorDocumentSnapshot } from "@/types/editor";

const ASSET_UUID_1 = "11111111-1111-4111-8111-111111111111";
const ASSET_UUID_2 = "22222222-2222-4222-8222-222222222222";
const TINY_LEGACY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("Checkpoint 3.1 — Canonical PortfolioDocumentV2 Schema & Lossless V1->V2 Migrations", () => {
  it("migrates all 15 portfolio templates V1 -> V2 -> V1 with 100% lossless round-trip parity", () => {
    expect(TEMPLATE_CATALOG.length).toBe(15);

    for (const tpl of TEMPLATE_CATALOG) {
      const store = useEditorStore.getState();
      const applied = store.applyTemplate(tpl.id);
      expect(applied).toBe(true);

      const v1 = useEditorStore.getState().serializeSnapshot();
      expect(detectDocumentSchemaVersion(v1)).toBe(1);

      const res1 = validateAndNormalizeDocument(v1, {
        documentId: `doc_${tpl.id}`,
        templateId: tpl.id,
      });
      expect(res1.ok, `Template ${tpl.id} failed validation: ${res1.errors?.join("; ")}`).toBe(true);
      expect(res1.migratedFromVersion).toBe(1);

      const v2 = res1.document!;
      expect(v2.schemaVersion).toBe(PORTFOLIO_SCHEMA_VERSION_V2);
      expect(v2.meta.templateId).toBe(tpl.id);
      expect(v2.pages[0].rootSectionIds).toEqual(v1.sections.map((s) => s.id));

      // Re-validating V2 is idempotent
      const res2 = validateAndNormalizeDocument(v2);
      expect(res2.ok).toBe(true);
      expect(res2.migratedFromVersion).toBe(2);
      expect(res2.document).toEqual(v2);

      // Lossless V2 -> V1 bridge preserves every field verbatim
      const roundTrippedV1 = v2ToV1Snapshot(v2);
      expect(roundTrippedV1).toEqual(v1);
    }
  });

  it("migrates Blank Canvas and Surprise Me snapshots losslessly", () => {
    const store = useEditorStore.getState();

    // Blank canvas
    store.startFromBlank();
    const blankV1 = useEditorStore.getState().serializeSnapshot();
    const blankRes = validateAndNormalizeDocument(blankV1, { documentId: "doc_blank" });
    expect(blankRes.ok).toBe(true);
    expect(v2ToV1Snapshot(blankRes.document!)).toEqual(blankV1);

    // Surprise Me
    store.generateSurprisePortfolio({
      role: "designer",
      mood: "editorial",
      layout: "top-down",
      surface: "solid",
      typography: "editorial",
    });
    const surpriseV1 = useEditorStore.getState().serializeSnapshot();
    const surpriseRes = validateAndNormalizeDocument(surpriseV1, { documentId: "doc_surprise" });
    expect(surpriseRes.ok).toBe(true);
    expect(v2ToV1Snapshot(surpriseRes.document!)).toEqual(surpriseV1);
  });

  it("preserves asymmetric corners, desktop/mobile overrides, legacy inline text, free elements, pf-asset:// refs, and legacy Base64 without data loss", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("wabi-sabi-zen");
    const base = useEditorStore.getState().serializeSnapshot();
    const firstSecId = base.sections[0].id;

    const customizedV1: EditorDocumentSnapshot = {
      ...base,
      sidebarData: {
        ...base.sidebarData,
        portrait: `pf-asset://${ASSET_UUID_2}`,
      },
      sections: base.sections.map((sec, idx) =>
        idx === 0
          ? {
              ...sec,
              name: "Custom Hero Title",
              data: {
                ...sec.data,
                portrait: `pf-asset://${ASSET_UUID_1}`,
                legacyThumb: TINY_LEGACY_PNG,
                customLegacyField: { preserved: true, count: 42 },
                _appearance: { bgColor: "#FAF6F0", paddingY: 64, contentAlign: "left" },
                _layout: { desktopMaxWidth: "wide", hideOnMobile: false },
                _advanced: { locked: true, hidden: false },
              },
            }
          : sec
      ),
      freeElements: [
        {
          id: "free_img_1",
          kind: "image",
          x: 120,
          y: 240,
          cx: -40,
          width: 320,
          height: 240,
          src: `pf-asset://${ASSET_UUID_1}`,
          customExtra: "keep-me",
        },
      ],
      elementOverrides: {
        desktop: {
          [`${firstSecId}__portrait_0`]: {
            corners: {
              linked: false,
              topLeft: { style: "rounded", value: 56, unit: "px" },
              topRight: { style: "square", value: 0, unit: "px" },
              bottomRight: { style: "beveled", value: 40, unit: "px" },
              bottomLeft: { style: "square", value: 0, unit: "px" },
            },
            opacity: 95,
          },
          free_img_1: {
            rot: 12,
            scale: 1.05,
            locked: true,
          },
        },
        mobile: {
          [`${firstSecId}__portrait_0`]: {
            width: 280,
          },
        },
      },
      inlineTextMap: { [`${firstSecId}__h1_0`]: "Edited Zen Headline" },
      richTextMap: { [`${firstSecId}__bio_0`]: "<strong>Edited</strong> bio" },
      groups: [{ id: "grp_1", memberIds: ["free_img_1", `${firstSecId}__portrait_0`] }],
    };

    const validated = validateAndNormalizeDocument(customizedV1, {
      documentId: "doc_custom_zen",
      templateId: "wabi-sabi-zen",
    });
    expect(validated.ok, validated.errors?.join("; ")).toBe(true);

    const v2 = validated.document!;
    const secNode = v2.pages[0].nodes[firstSecId];
    expect(secNode.name).toBe("Custom Hero Title");
    expect(secNode.state.locked).toBe(true);
    expect(secNode.styles.base.layout?.paddingY).toBe(64);
    expect(secNode.styles.base.appearance?.background).toBe("#FAF6F0");

    const freeNode = v2.pages[0].nodes["free_img_1"];
    expect(freeNode.kind).toBe("image");
    expect(freeNode.styles.desktop?.transform?.rotate).toBe(12);
    expect(freeNode.state.locked).toBe(true);

    // Assets manifest captures both R2 UUIDs and legacy Base64 without stripping them from props
    expect(v2.assets[ASSET_UUID_1]?.source).toBe("r2_user");
    expect(v2.assets[ASSET_UUID_2]?.source).toBe("r2_user");
    expect(Object.values(v2.assets).some((a) => a.source === "legacy_base64")).toBe(true);

    // Structured asset reference extractor finds all unique (assetId, nodeId, fieldPath) bindings
    const refs = extractAssetReferencesFromDocumentV2(v2);
    expect(refs).toEqual(
      expect.arrayContaining([
        { assetId: ASSET_UUID_1, nodeId: firstSecId, fieldPath: "props.portrait" },
        { assetId: ASSET_UUID_1, nodeId: "free_img_1", fieldPath: "props.src" },
        { assetId: ASSET_UUID_2, nodeId: "layout_sidebar", fieldPath: "sidebarData.portrait" },
      ])
    );

    // Round-trip back to V1 preserves every single legacy field, override, corner, and inline edit
    expect(v2ToV1Snapshot(v2)).toEqual(customizedV1);
  });

  it("rejects invalid schemas, cycles, dangling node refs, >50% corners, CSS breakout, and expiring R2 URLs", () => {
    const store = useEditorStore.getState();
    store.startFromBlank();
    const validV2 = migrateV1ToV2(useEditorStore.getState().serializeSnapshot(), {
      documentId: "doc_neg",
    });

    // 1. Expiring SigV4 URL inside assets manifest
    const withExpiringUrl = structuredClone(validV2);
    withExpiringUrl.assets["ext_1"] = {
      assetId: "ext_1",
      kind: "image",
      source: "external_url",
      externalUrl: "https://acct.r2.cloudflarestorage.com/b/k?X-Amz-Signature=abc123",
    };
    expect(PortfolioDocumentV2Schema.safeParse(withExpiringUrl).success).toBe(false);

    // 2. Dangling rootSectionIds reference
    const withDangling = structuredClone(validV2);
    withDangling.pages[0].rootSectionIds.push("sec_does_not_exist");
    expect(PortfolioDocumentV2Schema.safeParse(withDangling).success).toBe(false);

    // 3. Parent-child cycle (A -> B -> A)
    const withCycle = structuredClone(validV2);
    withCycle.pages[0].nodes["nd_a"] = {
      id: "nd_a",
      parentId: "nd_b",
      childIds: ["nd_b"],
      kind: "container",
      componentType: "core.box",
      componentVersion: 1,
      props: {},
      styles: { base: {} },
      state: {},
    };
    withCycle.pages[0].nodes["nd_b"] = {
      id: "nd_b",
      parentId: "nd_a",
      childIds: ["nd_a"],
      kind: "container",
      componentType: "core.box",
      componentVersion: 1,
      props: {},
      styles: { base: {} },
      state: {},
    };
    expect(PortfolioDocumentV2Schema.safeParse(withCycle).success).toBe(false);

    // 4. Percentage corner > 50%
    const withBadCorner = structuredClone(validV2);
    const secId = withBadCorner.pages[0].rootSectionIds[0];
    if (secId) {
      withBadCorner.pages[0].nodes[secId].styles.base.appearance = {
        corners: {
          linked: true,
          topLeft: { style: "rounded", value: 75, unit: "%" },
          topRight: { style: "rounded", value: 75, unit: "%" },
          bottomRight: { style: "rounded", value: 75, unit: "%" },
          bottomLeft: { style: "rounded", value: 75, unit: "%" },
        },
      };
      expect(PortfolioDocumentV2Schema.safeParse(withBadCorner).success).toBe(false);
    }

    // 5. CSS style-tag breakout in appearance color
    const withCssBreakout = structuredClone(validV2);
    if (secId) {
      withCssBreakout.pages[0].nodes[secId].styles.base.appearance = {
        background: "#fff;</style><script>alert(1)</script>",
      };
      expect(PortfolioDocumentV2Schema.safeParse(withCssBreakout).success).toBe(false);
    }

    // 6. Unrecognized garbage payload
    expect(validateAndNormalizeDocument({ hello: "world" }).ok).toBe(false);
  });

  it("verifies drafted Phase 3 SQL migration security, optimistic concurrency, and bounded version retention invariants", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20261231000001_phase3_document_v2_versions.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    // Backward-compatible column additions
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS schema_version integer NOT NULL DEFAULT 1");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS doc_revision integer NOT NULL DEFAULT 1");

    // Bounded versions table + RLS with initPlan-cached auth.uid()
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.portfolio_versions");
    expect(sql).toContain("ALTER TABLE public.portfolio_versions ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("(SELECT auth.uid())");

    // Multi-version safe asset_references uniqueness + legacy bypass guards
    expect(sql).toContain(
      "UNIQUE NULLS NOT DISTINCT (asset_id, portfolio_id, ref_source, source_record_id, node_id, field_path)"
    );
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.p3_extract_pf_asset_ids");
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.p3_guard_portfolio_asset_bypass");
    expect(sql).toContain("ATOMIC_SAVE_REQUIRED");

    // Atomic save RPC: ownership check, optimistic revision lock, asset ownership validation, atomic ref sync
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.p3_save_portfolio_with_assets");
    expect(sql).toContain("REVISION_CONFLICT");
    expect(sql).toContain("UNAUTHORIZED_ASSET_REF");
    expect(sql).toContain("DELETE FROM public.asset_references");
    expect(sql).toContain("SET search_path = ''");

    // Bounded version retention RPC (never autosave, cap default 10 unpinned versions)
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.p3_create_portfolio_version");
    expect(sql).toContain("p_max_unpinned integer DEFAULT 10");
    expect(sql).toContain("OFFSET v_cap");

    // Least-privilege function grants
    expect(sql).toContain("FROM PUBLIC, anon");
  });
});
