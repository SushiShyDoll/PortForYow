import { memo, useMemo } from "react";
import { renderSectionContent, type RenderContext } from "@/engines/canvas/sectionRenderer";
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
 * Shared memoized section wrapper node.
 * Renders migrated section types directly via pure React JSX (zero dangerouslySetInnerHTML),
 * falling back to legacy HTML rendering only for section types awaiting later 3.6 tranches.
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

  if (ReactComp) {
    return (
      <div
        className={className}
        data-sec-id={sec.id}
        data-sec-type={sec.type}
        style={wrapStyle}
      >
        <ReactComp sec={sec} ctx={ctx} assetCacheVersion={assetCacheVersion} />
      </div>
    );
  }

  const html = renderSectionContent(sec, ctx);
  return (
    <div
      className={className}
      data-sec-id={sec.id}
      data-sec-type={sec.type}
      style={wrapStyle}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});
