import { memo, useMemo } from "react";
import type { RenderContext } from "@/engines/canvas/sectionRenderer";
import { buildSectionWrapperStyle } from "@/features/editor/sectionManager";
import type { EditorDevice, SectionInstance } from "@/types/editor";
import { getReactSectionRenderer } from "./SectionRendererRegistry";

export interface PortfolioSectionNodeProps {
  sec: SectionInstance;
  ctx: RenderContext;
  device: EditorDevice;
  isSelected: boolean;
  inSplitRow: boolean;
  assetCacheVersion: number;
}

/**
 * Shared memoized section wrapper node (Phase 3.6).
 * 100% of all 32 portfolio section types render directly through pure React JSX
 * without raw HTML injection on the editor or preview canvas.
 */
export const PortfolioSectionNode = memo(function PortfolioSectionNode({
  sec,
  ctx,
  device,
  isSelected,
  inSplitRow,
  assetCacheVersion,
}: PortfolioSectionNodeProps) {
  const ReactComp = getReactSectionRenderer(sec.type);
  const className = `pf-section-wrap${isSelected ? " is-selected" : ""}${inSplitRow ? " is-split-col" : ""}`;
  const wrapStyle = useMemo(
    () => buildSectionWrapperStyle(sec, device, ctx.isEdit),
    [sec, device, ctx.isEdit]
  );

  return (
    <div
      className={className}
      data-sec-id={sec.id}
      data-sec-type={sec.type}
      style={wrapStyle}
    >
      {ReactComp ? <ReactComp sec={sec} ctx={ctx} assetCacheVersion={assetCacheVersion} /> : null}
    </div>
  );
});
