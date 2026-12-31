import { z } from "zod";
import { MotionDocumentSliceSchema } from "@/domain/motion/schema";
import type { MotionDocumentSlice } from "@/domain/motion/types";
import type {
  CornersConfig,
  ElementGroup,
  ResponsiveElementOverrides,
  SidebarData,
  ThemeConfig,
} from "@/types/editor";

export const PORTFOLIO_SCHEMA_VERSION_V2 = 2 as const;

const SAFE_COLOR_OR_TOKEN_RE = /^[^;{}<>\r\n\0]{1,256}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const CornerValueSchema = z
  .object({
    style: z.enum(["square", "rounded", "beveled"]),
    value: z.number().finite().min(0).max(999),
    unit: z.enum(["px", "%"]),
  })
  .superRefine((v, ctx) => {
    if (v.unit === "%" && v.value > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Percentage corner values must not exceed 50%.",
        path: ["value"],
      });
    }
  });

export const CornersConfigSchema: z.ZodType<CornersConfig> = z.object({
  linked: z.boolean(),
  topLeft: CornerValueSchema,
  topRight: CornerValueSchema,
  bottomRight: CornerValueSchema,
  bottomLeft: CornerValueSchema,
});

export const ElementNodeKindSchema = z.enum([
  "section",
  "container",
  "text",
  "heading",
  "button",
  "image",
  "video",
  "icon",
  "card",
  "divider",
  "form",
  "motion",
  "embed",
]);

export type ElementNodeKind = z.infer<typeof ElementNodeKindSchema>;

export const MotionConfigSchema = z
  .object({
    name: z.string().min(1).max(64),
    duration: z.number().finite().min(0).max(30).optional(),
    delay: z.number().finite().min(0).max(30).optional(),
    easing: z.string().max(128).optional(),
    trigger: z.enum(["mount", "inView", "hover", "ambient"]).optional(),
    reducedMotionFallback: z.enum(["none", "fade"]).optional(),
  })
  .passthrough();

export type MotionConfig = z.infer<typeof MotionConfigSchema>;

export const InteractionBindingSchema = z
  .object({
    event: z.enum(["click", "hover", "submit"]),
    action: z.enum(["scrollTo", "openUrl", "toggleAccordion", "copyEmail", "filterList", "switchTab"]),
    target: z.string().max(256).optional(),
    value: z.string().max(512).optional(),
  })
  .passthrough();

export type InteractionBinding = z.infer<typeof InteractionBindingSchema>;

export const ElementStylePropsSchema = z
  .object({
    layout: z
      .object({
        x: z.number().finite().optional(),
        y: z.number().finite().optional(),
        cx: z.number().finite().optional(),
        width: z.union([z.number().finite(), z.string().max(64)]).optional(),
        height: z.union([z.number().finite(), z.string().max(64)]).optional(),
        colSpan: z.number().int().min(1).max(12).optional(),
        desktopMaxWidth: z.enum(["full", "wide", "standard", "narrow"]).optional(),
        mobileWidth: z.enum(["full", "compact"]).optional(),
        mobilePadding: z.enum(["auto", "compact", "roomy"]).optional(),
        paddingX: z.number().finite().min(0).max(400).optional(),
        paddingY: z.number().finite().min(0).max(400).optional(),
        spacingBottom: z.number().finite().min(0).max(400).optional(),
        contentAlign: z.enum(["auto", "left", "center", "right"]).optional(),
        zIndex: z.number().int().min(-1000).max(10000).optional(),
      })
      .passthrough()
      .optional(),
    transform: z
      .object({
        rotate: z.number().finite().min(-3600).max(3600).optional(),
        scale: z.number().finite().min(0.05).max(10).optional(),
        flipX: z.boolean().optional(),
        flipY: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
    appearance: z
      .object({
        opacity: z.number().finite().min(0).max(100).optional(),
        color: z.string().regex(SAFE_COLOR_OR_TOKEN_RE).optional(),
        background: z.string().regex(SAFE_COLOR_OR_TOKEN_RE).optional(),
        borderColor: z.string().regex(SAFE_COLOR_OR_TOKEN_RE).optional(),
        borderWidth: z.number().finite().min(0).max(64).optional(),
        borderStyle: z.string().max(32).optional(),
        radius: z.number().finite().min(0).max(999).optional(),
        corners: CornersConfigSchema.optional(),
        shadow: z.string().max(256).optional(),
      })
      .passthrough()
      .optional(),
    typography: z
      .object({
        fontFamily: z.string().max(160).optional(),
        fontSize: z.number().finite().min(6).max(400).optional(),
        fontWeight: z.union([z.number().int().min(100).max(900), z.string().max(32)]).optional(),
        italic: z.boolean().optional(),
        uppercase: z.boolean().optional(),
        letterSpacing: z.number().finite().min(-20).max(100).optional(),
        lineHeight: z.number().finite().min(0.5).max(5).optional(),
        textAlign: z.string().max(32).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type ElementStyleProps = z.infer<typeof ElementStylePropsSchema>;

export const ResponsiveStyleSetSchema = z.object({
  base: ElementStylePropsSchema,
  desktop: ElementStylePropsSchema.optional(),
  mobile: ElementStylePropsSchema.optional(),
});

export type ResponsiveStyleSet = z.infer<typeof ResponsiveStyleSetSchema>;

export const DocumentAssetRefSchema = z
  .object({
    assetId: z.string().min(1).max(128),
    kind: z.enum(["image", "video", "motion", "icon"]),
    source: z.enum(["r2_user", "r2_platform", "external_url", "legacy_base64"]),
    externalUrl: z.string().max(2048).optional(),
    alt: z.string().max(512).optional(),
    focalPoint: z
      .object({
        x: z.number().finite().min(0).max(1),
        y: z.number().finite().min(0).max(1),
      })
      .optional(),
    objectFit: z.enum(["cover", "contain", "fill"]).optional(),
  })
  .superRefine((ref, ctx) => {
    if (ref.source === "r2_user" || ref.source === "r2_platform") {
      if (!UUID_RE.test(ref.assetId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `R2 asset reference must use a valid UUID assetId (got "${ref.assetId}").`,
          path: ["assetId"],
        });
      }
    }
    if (ref.externalUrl && ref.externalUrl.includes("X-Amz-Signature=")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Expiring SigV4 presigned URLs must never be persisted inside portfolio documents.",
        path: ["externalUrl"],
      });
    }
  });

export type DocumentAssetRef = z.infer<typeof DocumentAssetRefSchema>;

export const ElementNodeSchema = z.object({
  id: z.string().min(1).max(128),
  parentId: z.string().min(1).max(128).nullable(),
  childIds: z.array(z.string().min(1).max(128)),
  kind: ElementNodeKindSchema,
  componentType: z.string().min(1).max(128),
  componentVersion: z.number().int().min(1).default(1),
  name: z.string().max(128).optional(),
  slot: z.string().max(128).optional(),
  props: z.record(z.string(), z.unknown()),
  styles: ResponsiveStyleSetSchema,
  motion: MotionConfigSchema.optional(),
  interactions: z.array(InteractionBindingSchema).optional(),
  state: z.object({
    locked: z.boolean().optional(),
    hidden: z.boolean().optional(),
    hideOnDesktop: z.boolean().optional(),
    hideOnMobile: z.boolean().optional(),
  }),
});

export type ElementNode = z.infer<typeof ElementNodeSchema>;

export const ElementGroupV2Schema: z.ZodType<ElementGroup> = z.object({
  id: z.string().min(1).max(128),
  memberIds: z.array(z.string().min(1).max(128)),
});

export const PortfolioPageNodeSchema = z
  .object({
    id: z.string().min(1).max(128),
    slug: z.string().min(1).max(128),
    title: z.string().max(160),
    rootSectionIds: z.array(z.string().min(1).max(128)),
    freeLayerNodeIds: z.array(z.string().min(1).max(128)),
    nodes: z.record(z.string(), ElementNodeSchema),
    groups: z.array(ElementGroupV2Schema),
    /**
     * Lossless V1 compatibility fields: preserves DOM-keyed child element overrides
     * (`secId__key_0`), richTextMap, and inlineTextMap verbatim so existing V1 portfolios
     * suffer zero data loss while templates migrate incrementally to React nodes.
     */
    legacyOverrides: z
      .object({
        desktop: z.record(z.string(), z.record(z.string(), z.unknown())),
        mobile: z.record(z.string(), z.record(z.string(), z.unknown())),
      })
      .optional(),
    legacyRichTextMap: z.record(z.string(), z.string()).optional(),
    legacyInlineTextMap: z.record(z.string(), z.string()).optional(),
  })
  .superRefine((page, ctx) => {
    const nodeKeys = new Set(Object.keys(page.nodes));

    for (const secId of page.rootSectionIds) {
      if (!nodeKeys.has(secId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `rootSectionIds references missing node "${secId}".`,
          path: ["rootSectionIds"],
        });
      }
    }

    for (const freeId of page.freeLayerNodeIds) {
      if (!nodeKeys.has(freeId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `freeLayerNodeIds references missing node "${freeId}".`,
          path: ["freeLayerNodeIds"],
        });
      }
    }

    // Verify child links exist and there are no parent-child cycles
    for (const [key, node] of Object.entries(page.nodes)) {
      if (node.id !== key) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Node map key "${key}" does not match node.id "${node.id}".`,
          path: ["nodes", key],
        });
      }
      if (node.parentId === node.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Node "${node.id}" cannot be its own parent.`,
          path: ["nodes", key, "parentId"],
        });
      }
      for (const childId of node.childIds) {
        if (!nodeKeys.has(childId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Node "${node.id}" references missing child "${childId}".`,
            path: ["nodes", key, "childIds"],
          });
        }
      }
    }

    // Cycle detection across childIds
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const hasCycle = (id: string): boolean => {
      if (visiting.has(id)) return true;
      if (visited.has(id)) return false;
      visiting.add(id);
      const node = page.nodes[id];
      if (node) {
        for (const childId of node.childIds) {
          if (hasCycle(childId)) return true;
        }
      }
      visiting.delete(id);
      visited.add(id);
      return false;
    };

    for (const id of nodeKeys) {
      if (hasCycle(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Cycle detected in node hierarchy involving "${id}".`,
          path: ["nodes", id],
        });
        break;
      }
    }
  });

export type PortfolioPageNode = Omit<
  z.infer<typeof PortfolioPageNodeSchema>,
  "legacyOverrides"
> & {
  legacyOverrides?: ResponsiveElementOverrides;
};

export const ThemeConfigV2Schema = z
  .object({
    shell: z.enum(["standard", "sidebar"]),
    bg: z.string(),
    surface: z.string(),
    text: z.string(),
    muted: z.string(),
    accent: z.string(),
    firstName: z.string(),
    font: z.string(),
    headingFont: z.string(),
    bodyFont: z.string(),
    surfaceStyle: z.string(),
    headingStyle: z.string(),
    radius: z.string(),
  })
  .passthrough();

export const SidebarDataV2Schema = z
  .object({
    monogram: z.string(),
    initial: z.string().optional(),
    portrait: z.string().optional(),
    name: z.string(),
    role: z.string(),
    bio: z.string(),
    availability: z.string(),
    socials: z.array(z.string()),
  })
  .passthrough();

export const PortfolioMetaV2Schema = z
  .object({
    title: z.string().max(160),
    handle: z.string().max(64),
    description: z.string().max(500).default(""),
    templateId: z.string().max(64).nullable().default(null),
    creationMode: z.string().default("blank"),
    paletteKey: z.string().optional(),
    seo: z
      .object({
        metaTitle: z.string().max(160).optional(),
        metaDescription: z.string().max(320).optional(),
        ogImageAssetId: z.string().max(128).optional(),
        faviconAssetId: z.string().max(128).optional(),
        noIndex: z.boolean().optional(),
      })
      .default({}),
    surprisePrefs: z.record(z.string(), z.unknown()).default({}),
  })
  .passthrough();

export const PortfolioDocumentV2Schema = z.object({
  schemaVersion: z.literal(PORTFOLIO_SCHEMA_VERSION_V2),
  documentId: z.string().min(1).max(128),
  meta: PortfolioMetaV2Schema,
  theme: ThemeConfigV2Schema,
  layout: z.object({
    shell: z.enum(["standard", "sidebar"]),
    sidebarData: SidebarDataV2Schema,
  }),
  pages: z.array(PortfolioPageNodeSchema).min(1),
  assets: z.record(z.string(), DocumentAssetRefSchema),
  motions: MotionDocumentSliceSchema.optional(),
  settings: z
    .object({
      reducedMotionRespect: z.boolean().default(true),
      exportStandaloneJs: z.boolean().default(true),
    })
    .passthrough(),
});

export interface PortfolioDocumentV2 {
  schemaVersion: 2;
  documentId: string;
  meta: z.infer<typeof PortfolioMetaV2Schema>;
  theme: ThemeConfig;
  layout: {
    shell: "standard" | "sidebar";
    sidebarData: SidebarData;
  };
  pages: PortfolioPageNode[];
  assets: Record<string, DocumentAssetRef>;
  motions?: MotionDocumentSlice;
  settings: {
    reducedMotionRespect: boolean;
    exportStandaloneJs: boolean;
    [key: string]: unknown;
  };
}
