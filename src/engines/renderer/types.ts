import type { ComponentType } from "react";
import type { SectionInstance } from "@/types/editor";
import type { RenderContext } from "./navHelpers";

export interface SectionRenderProps {
  sec: SectionInstance;
  ctx: RenderContext;
  assetCacheVersion?: number;
}

export type SectionComponent = ComponentType<SectionRenderProps>;
