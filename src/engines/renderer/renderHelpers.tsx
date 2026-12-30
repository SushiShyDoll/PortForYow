import type { CSSProperties, ReactNode } from "react";
import { sanitizeImageUrl } from "@/domain/security/sanitizers";
import { extractAssetId, resolveAssetUrlSync } from "@/services/assets/assetResolver";

export interface EditableDomAttrs {
  contentEditable?: false;
  "data-ce-ready"?: "true";
  spellCheck?: false;
  suppressContentEditableWarning?: true;
}

/**
 * Emits the exact editable leaf attributes expected by PortfolioCanvas double-click
 * inline editing in Edit mode, and an empty object in Preview/Export mode.
 */
export function ceProps(isEdit: boolean): EditableDomAttrs {
  if (!isEdit) return {};
  return {
    contentEditable: false,
    "data-ce-ready": "true",
    spellCheck: false,
    suppressContentEditableWarning: true,
  };
}

/**
 * Mirrors sectionRenderer.ts text coercion so null/undefined render as empty string.
 */
export function textVal(value: unknown, fallback = ""): string {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }
  return String(value);
}

/**
 * Raw text coercion without empty-string fallback (matches escapeHtml(d.field)).
 */
export function rawText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

export function resolveSafeImageUrl(src: unknown, isExport = false): string {
  const assetId = extractAssetId(src);
  if (isExport) {
    if (assetId || (typeof src === "string" && src.includes("X-Amz-Signature="))) {
      return "";
    }
    return sanitizeImageUrl(src);
  }
  const candidate = assetId ? resolveAssetUrlSync(src) : src;
  return sanitizeImageUrl(candidate);
}

export function SafeImg({
  src,
  alt,
  fallback = null,
  isExport = false,
  className,
  style,
}: {
  src: unknown;
  alt: unknown;
  fallback?: ReactNode;
  isExport?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const assetId = extractAssetId(src);
  const safeSrc = resolveSafeImageUrl(src, isExport);
  if (!safeSrc) return <>{fallback}</>;
  return (
    <img
      src={safeSrc}
      alt={rawText(alt)}
      className={className}
      style={style}
      data-asset-id={!isExport && assetId ? assetId : undefined}
    />
  );
}
