import type { ComponentType } from "react";
import type { RenderContext } from "@/engines/canvas/sectionRenderer";
import type { SectionInstance } from "@/types/editor";

export interface SectionRenderProps {
  sec: SectionInstance;
  ctx: RenderContext;
  assetCacheVersion?: number;
}

export type SectionComponent = ComponentType<SectionRenderProps>;
