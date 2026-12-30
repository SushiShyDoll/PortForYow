import { memo } from "react";
import { sanitizeDomId } from "@/domain/security/sanitizers";
import { getNavLinksFromSections, type RenderContext } from "@/engines/canvas/sectionRenderer";
import { isHexDark } from "@/features/editor/themeUtils";
import { ceProps, rawText, resolveSafeImageUrl, SafeImg } from "./renderHelpers";

export interface StickySidebarViewProps {
  ctx: RenderContext;
  assetCacheVersion?: number;
}

export const StickySidebarView = memo(function StickySidebarView({
  ctx,
}: StickySidebarViewProps) {
  const s = ctx.sidebarData;
  const isEdit = ctx.isEdit;
  const isExport = Boolean(ctx.isExport);
  const ce = ceProps(isEdit);
  const isDark = isHexDark(ctx.theme.bg);
  const navLinks = getNavLinksFromSections(ctx);
  const hasPortrait = Boolean(resolveSafeImageUrl(s.portrait, isExport));
  const socials = Array.isArray(s.socials) ? s.socials : ["GH", "IN", "DR", "✉"];

  return (
    <aside className="pf-sticky-aside">
      <div className="pf-aside-top">
        <div className="pf-aside-head">
          {hasPortrait ? (
            <div className="pf-aside-avatar">
              <SafeImg src={s.portrait} alt={s.name} isExport={isExport} />
            </div>
          ) : (
            <div className="pf-monogram" {...ce} data-aside="monogram">
              {rawText(s.monogram)}
            </div>
          )}
          <button
            type="button"
            className="pf-theme-toggle"
            data-action="toggle-pf-theme"
            title="Toggle Dark / Light Mode"
          >
            {isDark ? "☀" : "☾"}
          </button>
        </div>
        <h1 className="pf-aside-name" {...ce} data-aside="name">
          {rawText(s.name)}
        </h1>
        <p className="pf-aside-role" {...ce} data-aside="role">
          {rawText(s.role)}
        </p>
        <p className="pf-aside-bio" {...ce} data-aside="bio">
          {rawText(s.bio)}
        </p>
        <nav className="pf-aside-nav">
          {navLinks.map((l, idx) => (
            <a key={`${l.id}-${idx}`} href={`#${sanitizeDomId(l.id)}`}>
              {rawText(l.label)}
            </a>
          ))}
        </nav>
      </div>
      <div className="pf-aside-bottom">
        <div className="pf-aside-status">
          <i className="pf-avail-dot" />
          <span {...ce} data-aside="availability">
            {rawText(s.availability)}
          </span>
        </div>
        <div className="pf-socials-row">
          {socials.map((ic, idx) => (
            <span
              key={idx}
              className="pf-social-circle"
              {...ce}
              data-aside-social={String(idx)}
            >
              {rawText(ic)}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
});
