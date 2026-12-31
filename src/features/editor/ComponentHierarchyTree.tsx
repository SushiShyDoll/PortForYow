import { useEffect, useMemo, useRef, useState } from "react";
import { IconMotion } from "@/components/common/EditorActionIcons";
import { getAppIconMeta } from "@/engines/canvas/overrideEngine";
import {
  getSectionDisplayName,
  isSectionHiddenForDevice,
  readSectionAdvanced,
} from "@/features/editor/sectionManager";
import { useEditorStore, type SubPartKind } from "@/stores/editorStore";

interface TreeNode {
  id: string;
  elId?: string;
  secId?: string;
  label: string;
  kind: "section" | "container" | "logo" | "icon" | "button" | "text" | "image" | "element";
  locked?: boolean;
  hidden?: boolean;
  children: TreeNode[];
}

function truncateLabel(text: string, max = 22): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function classifyDomNode(el: HTMLElement): { label: string; kind: TreeNode["kind"] } {
  const tag = el.tagName.toLowerCase();
  const cls = typeof el.className === "string" ? el.className : "";
  const txt = truncateLabel(el.textContent || "");
  const dataLabel = el.dataset.elLabel || "";

  if (cls.includes("pf-pill-brand") || cls.includes("pf-brand") || cls.includes("pf-monogram")) {
    return { label: txt ? `Logo (${txt})` : "Logo", kind: "logo" };
  }
  if (cls.includes("pf-typewriter-pill")) {
    return { label: txt ? `Typewriter: ${txt}` : "Typewriter Pill", kind: "element" };
  }
  if (cls.includes("pf-portrait-box") || cls.includes("pf-about-photo") || cls.includes("pf-aside-avatar")) {
    return { label: dataLabel || "Portrait Photo", kind: "image" };
  }
  if (tag === "img" || tag === "figure") {
    const alt = (el as HTMLImageElement).alt || el.querySelector("img")?.alt || "";
    return { label: alt ? `Image: ${truncateLabel(alt, 18)}` : dataLabel || "Image", kind: "image" };
  }
  if (cls.includes("pf-social-circle")) {
    return { label: txt ? `Social: ${txt}` : "Social Button", kind: "button" };
  }
  if (tag === "button" || cls.includes("btn") || cls.includes("cta")) {
    return { label: txt ? `Button: ${txt}` : dataLabel || "Button", kind: "button" };
  }
  if (tag === "a") {
    return { label: txt ? `Link: ${txt}` : dataLabel || "Link", kind: "button" };
  }
  if (/^h[1-4]$/.test(tag)) {
    return { label: txt ? `Heading: ${txt}` : dataLabel || tag.toUpperCase(), kind: "text" };
  }
  if (tag === "p") {
    return { label: txt ? `Text: ${txt}` : dataLabel || "Paragraph", kind: "text" };
  }
  if (
    cls.includes("card") ||
    cls.includes("tile") ||
    cls.includes("window") ||
    cls.includes("item") ||
    cls.includes("row")
  ) {
    const heading = truncateLabel(el.querySelector("h2, h3, h4, strong")?.textContent || "");
    if (dataLabel) return { label: heading ? `${dataLabel}: ${heading}` : dataLabel, kind: "container" };
    return { label: heading ? `Card: ${heading}` : "Container", kind: "container" };
  }
  if (dataLabel) {
    return { label: txt && txt.length <= 18 ? `${dataLabel}: ${txt}` : dataLabel, kind: "element" };
  }
  return { label: txt || `<${tag}>`, kind: "element" };
}

function buildContainerElementTree(container: HTMLElement, secId?: string): TreeNode[] {
  const tagged = Array.from(container.querySelectorAll<HTMLElement>("[data-el-id]")).filter(
    (el) => el.style.display !== "none"
  );
  const nodeMap = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  tagged.forEach((el) => {
    const elId = el.dataset.elId;
    if (!elId) return;
    const { label, kind } = classifyDomNode(el);
    const children: TreeNode[] = [];

    const hasTaggedDescendant = el.querySelector("[data-el-id]") !== null;
    if (!hasTaggedDescendant) {
      if (kind === "logo") {
        children.push({
          id: `${elId}__part-icon`,
          elId,
          secId,
          label: "Logo Icon",
          kind: "icon",
          children: [],
        });
      } else if (kind === "button") {
        children.push(
          {
            id: `${elId}__part-text`,
            elId,
            secId,
            label: "Text",
            kind: "text",
            children: [],
          },
          {
            id: `${elId}__part-box`,
            elId,
            secId,
            label: "Container",
            kind: "container",
            children: [],
          }
        );
      }
    }

    nodeMap.set(elId, {
      id: elId,
      elId,
      secId,
      label,
      kind,
      children,
    });
  });

  tagged.forEach((el) => {
    const elId = el.dataset.elId;
    if (!elId) return;
    const node = nodeMap.get(elId);
    if (!node) return;
    const parentEl = el.parentElement?.closest<HTMLElement>("[data-el-id]");
    const parentId = parentEl && container.contains(parentEl) ? parentEl.dataset.elId : undefined;
    if (parentId && nodeMap.has(parentId) && parentId !== elId) {
      nodeMap.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

function findAncestorIds(nodes: TreeNode[], targetElIds: string[], targetSecId: string | null): string[] {
  const ancestors: string[] = [];
  const walk = (node: TreeNode, path: string[]): boolean => {
    const isDirectHit =
      (node.elId && !node.id.includes("__part-") && targetElIds.includes(node.elId)) ||
      (node.kind === "section" && targetElIds.length === 0 && Boolean(node.secId && node.secId === targetSecId));
    let childHit = false;
    for (const child of node.children) {
      if (walk(child, [...path, node.id])) childHit = true;
    }
    if (isDirectHit || childHit) {
      path.forEach((p) => {
        if (!ancestors.includes(p)) ancestors.push(p);
      });
      if (childHit && !ancestors.includes(node.id)) ancestors.push(node.id);
      return true;
    }
    return false;
  };
  nodes.forEach((n) => walk(n, []));
  return ancestors;
}

function nodeIconGlyph(kind: TreeNode["kind"]): string {
  switch (kind) {
    case "section":
      return "▤";
    case "logo":
      return "◈";
    case "icon":
      return "◎";
    case "button":
      return "⬭";
    case "text":
      return "T";
    case "image":
      return "◫";
    case "container":
      return "▢";
    default:
      return "•";
  }
}

export function ComponentHierarchyTree() {
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const themeShell = useEditorStore((s) => s.theme.shell);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const motions = useEditorStore((s) => s.motions);
  const device = useEditorStore((s) => s.device);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const inlineTextMap = useEditorStore((s) => s.inlineTextMap);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);
  const selectSubPart = useEditorStore((s) => s.selectSubPart);
  const focusInspectorSection = useEditorStore((s) => s.focusInspectorSection);

  const motionsByTargetId = useMemo(() => {
    const map = new Map<string, Array<{ label: string; enabled: boolean }>>();
    for (const b of motions.bindings) {
      if (b.kind === "procedural") continue;
      const entry = { label: b.label || b.presetId || "Motion", enabled: b.enabled };
      const list = map.get(b.targetId);
      if (list) list.push(entry);
      else map.set(b.targetId, [entry]);
    }
    const devOverrides = elementOverrides[device] ?? {};
    for (const [elId, ov] of Object.entries(devOverrides)) {
      const legacyName = ov?.anim?.name?.trim();
      if (!legacyName || legacyName === "none" || map.has(elId)) continue;
      map.set(elId, [{ label: legacyName, enabled: true }]);
    }
    return map;
  }, [motions, elementOverrides, device]);

  const countDescendantMotions = (node: TreeNode): { total: number; enabled: number; names: string[] } => {
    let total = 0;
    let enabled = 0;
    const names: string[] = [];
    const walk = (n: TreeNode) => {
      for (const ch of n.children) {
        if (!ch.id.includes("__part-")) {
          const tid = ch.kind === "section" ? ch.secId : ch.elId;
          if (tid) {
            const list = motionsByTargetId.get(tid);
            if (list && list.length > 0) {
              total += list.length;
              for (const b of list) {
                if (b.enabled) enabled += 1;
                names.push(`${ch.label}: ${b.label}`);
              }
            }
          }
        }
        walk(ch);
      }
    };
    walk(node);
    return { total, enabled, names };
  };

  const [treeRoots, setTreeRoots] = useState<TreeNode[]>([]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  // Build live component hierarchy from rendered canvas DOM + sticky sidebar + freeform layer
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const roots: TreeNode[] = [];
      const canvas = document.getElementById("portfolioCanvas") ?? document.querySelector(".pf-canvas");

      if (themeShell === "sidebar" && canvas) {
        const asideEl = canvas.querySelector<HTMLElement>(".pf-sticky-aside");
        if (asideEl) {
          roots.push({
            id: "sec-tree-sidebar",
            label: "STICKY SIDEBAR",
            kind: "section",
            children: buildContainerElementTree(asideEl),
          });
        }
      }

      sections.forEach((sec, idx) => {
        const wrap = canvas?.querySelector<HTMLElement>(`[data-sec-id="${CSS.escape(sec.id)}"]`) ?? null;
        const displayName = getSectionDisplayName(sec);
        const secLabel = `${displayName.toUpperCase()} (${idx + 1})`;
        const adv = readSectionAdvanced(sec);
        const children = wrap ? buildContainerElementTree(wrap, sec.id) : [];
        roots.push({
          id: `sec-tree-${sec.id}`,
          secId: sec.id,
          label: secLabel,
          kind: "section",
          locked: Boolean(adv.locked),
          hidden: isSectionHiddenForDevice(sec, device),
          children,
        });
      });

      if (freeElements.length > 0) {
        const freeChildren: TreeNode[] = freeElements.map((f) => {
          if (f.kind === "icon") {
            const meta = getAppIconMeta(String(f.appKey || "website"));
            return {
              id: f.id,
              elId: f.id,
              label: `${meta.name} Icon`,
              kind: "icon",
              children: [
                { id: `${f.id}__part-glyph`, elId: f.id, label: "Vector Icon", kind: "icon", children: [] },
                { id: `${f.id}__part-badge`, elId: f.id, label: "Container", kind: "container", children: [] },
              ],
            };
          }
          if (f.kind === "button") {
            return {
              id: f.id,
              elId: f.id,
              label: `Button: ${truncateLabel(String(f.text || "CTA"), 18)}`,
              kind: "button",
              children: [
                { id: `${f.id}__part-text`, elId: f.id, label: "Text", kind: "text", children: [] },
                { id: `${f.id}__part-box`, elId: f.id, label: "Container", kind: "container", children: [] },
              ],
            };
          }
          if (f.kind === "card") {
            return {
              id: f.id,
              elId: f.id,
              label: `Card: ${truncateLabel(String(f.title || "Custom Card"), 18)}`,
              kind: "container",
              children: [
                { id: `${f.id}__part-title`, elId: f.id, label: "Heading", kind: "text", children: [] },
                { id: `${f.id}__part-body`, elId: f.id, label: "Body Text", kind: "text", children: [] },
              ],
            };
          }
          if (f.kind === "video") {
            return {
              id: f.id,
              elId: f.id,
              label: `Video: ${truncateLabel(String(f.title || "Portfolio Video"), 18)}`,
              kind: "image",
              children: [],
            };
          }
          return {
            id: f.id,
            elId: f.id,
            label: `${f.kind.charAt(0).toUpperCase() + f.kind.slice(1)}${f.text ? `: ${truncateLabel(String(f.text), 16)}` : ""}`,
            kind: f.kind === "image" ? "image" : f.kind === "text" ? "text" : "element",
            children: [],
          };
        });

        roots.push({
          id: "sec-tree-freeform",
          label: "FREEFORM CANVAS",
          kind: "section",
          children: freeChildren,
        });
      }

      setTreeRoots(roots);
    });

    return () => window.cancelAnimationFrame(raf);
  }, [sections, freeElements, themeShell, elementOverrides, device, inlineTextMap, selectedSectionId, selectedElementIds]);

  // Auto-expand ancestors and smoothly scroll the tree box to the clicked/selected component
  useEffect(() => {
    if (selectedElementIds.length === 0 && !selectedSectionId) return;
    const ancestors = findAncestorIds(treeRoots, selectedElementIds, selectedSectionId);
    if (ancestors.length > 0) {
      setCollapsed((prev) => {
        let changed = false;
        const next = { ...prev };
        ancestors.forEach((aid) => {
          if (next[aid]) {
            next[aid] = false;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }

    const raf = window.requestAnimationFrame(() => {
      const box = scrollBoxRef.current;
      if (!box) return;
      const hit = box.querySelector<HTMLElement>('[data-tree-selected="true"]');
      if (!hit) return;
      const boxRect = box.getBoundingClientRect();
      const hitRect = hit.getBoundingClientRect();
      const offsetWithinBox = hitRect.top - boxRect.top + box.scrollTop;
      const targetScrollTop = Math.max(0, offsetWithinBox - box.clientHeight / 2 + hitRect.height / 2);
      box.scrollTo({ top: targetScrollTop, behavior: "smooth" });
    });

    return () => window.cancelAnimationFrame(raf);
  }, [selectedElementIds, selectedSectionId, treeRoots]);

  if (treeRoots.length === 0) return null;

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resolveSubPartKind = (nodeId: string): SubPartKind => {
    if (nodeId.endsWith("__part-icon") || nodeId.endsWith("__part-glyph")) return "icon";
    if (nodeId.endsWith("__part-box") || nodeId.endsWith("__part-badge")) return "container";
    if (nodeId.endsWith("__part-title")) return "heading";
    if (nodeId.endsWith("__part-body")) return "body";
    return "text";
  };

  const renderNode = (node: TreeNode, depth: number, isLast: boolean) => {
    const isSectionNode = node.kind === "section";
    const isPartNode = node.id.includes("__part-");
    const isSelected = isSectionNode
      ? Boolean(node.secId && node.secId === selectedSectionId && selectedElementIds.length === 0)
      : isPartNode
        ? Boolean(selectedSubPart && selectedSubPart.nodeId === node.id)
        : Boolean(
            !selectedSubPart && node.elId && selectedElementIds.includes(node.elId)
          );
    const isParentOfSelectedPart = Boolean(
      !isSectionNode && !isPartNode && selectedSubPart && selectedSubPart.elId === node.elId
    );
    const hasChildren = node.children.length > 0;
    const isClosed = Boolean(collapsed[node.id]);
    const motionTargetId = isPartNode ? undefined : isSectionNode ? node.secId : node.elId;
    const directMotions = motionTargetId ? (motionsByTargetId.get(motionTargetId) ?? []) : [];
    const collapsedChildMotions =
      isClosed && hasChildren ? countDescendantMotions(node) : { total: 0, enabled: 0, names: [] };
    const activeDirectCount = directMotions.filter((b) => b.enabled).length;
    const allDirectDisabled = directMotions.length > 0 && activeDirectCount === 0;
    const directMotionNames = directMotions.map((b) =>
      `${b.label}${b.enabled ? "" : " (disabled)"}`
    );

    const openTargetMotionInspector = (ev: React.MouseEvent) => {
      ev.stopPropagation();
      if (isSectionNode && node.secId) {
        selectSection(node.secId);
      } else if (node.elId) {
        selectElements([node.elId]);
      } else {
        return;
      }
      focusInspectorSection("motion");
    };

    return (
      <div key={node.id} style={{ position: "relative" }}>
        <div
          data-tree-selected={isSelected ? "true" : undefined}
          data-tree-sec-id={isSectionNode && node.secId ? node.secId : undefined}
          data-tree-el-id={!isSectionNode && !isPartNode && node.elId ? node.elId : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 6px",
            paddingLeft: depth === 0 ? 6 : 6 + (depth - 1) * 14,
            borderRadius: 6,
            cursor: "pointer",
            background: isSelected
              ? "rgba(78, 114, 118, 0.2)"
              : isParentOfSelectedPart
                ? "rgba(78, 114, 118, 0.08)"
                : "transparent",
            borderLeft: isSelected ? "2.5px solid #4E7276" : "2.5px solid transparent",
            color: isSelected ? "#0F172A" : isPartNode ? "#475569" : "#334155",
            fontWeight: isSectionNode || isSelected ? 700 : 500,
            fontSize: isSectionNode ? "0.7rem" : isPartNode ? "0.7rem" : "0.73rem",
            letterSpacing: isSectionNode ? "0.05em" : "0",
            lineHeight: 1.35,
            userSelect: "none",
            transition: "background-color 0.14s ease",
          }}
          onClick={(e) => {
            if (isSectionNode) {
              if (node.secId) {
                selectSection(node.secId);
                const canvas =
                  document.getElementById("portfolioCanvas") ??
                  document.querySelector<HTMLElement>(".pf-canvas");
                canvas
                  ?.querySelector<HTMLElement>(
                    `.pf-section-wrap[data-sec-id="${CSS.escape(node.secId)}"]`
                  )
                  ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              } else {
                toggleCollapse(node.id);
              }
              return;
            }
            if (!node.elId) return;
            if (isPartNode) {
              selectSubPart({
                nodeId: node.id,
                elId: node.elId,
                part: resolveSubPartKind(node.id),
                label: node.label,
              });
              return;
            }
            if (e.shiftKey || e.ctrlKey || e.metaKey) {
              const next = selectedElementIds.includes(node.elId)
                ? selectedElementIds.filter((id) => id !== node.elId)
                : [...selectedElementIds, node.elId];
              selectElements(next);
            } else {
              selectElements([node.elId]);
            }
          }}
        >
          {depth > 0 && (
            <span
              aria-hidden="true"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: isSelected ? "#4E7276" : "#94A3B8",
                flexShrink: 0,
                width: 14,
              }}
            >
              {isLast ? "└─" : "├─"}
            </span>
          )}
          {hasChildren ? (
            <button
              type="button"
              aria-label={isClosed ? "Expand" : "Collapse"}
              onClick={(ev) => {
                ev.stopPropagation();
                toggleCollapse(node.id);
              }}
              style={{
                border: "none",
                background: "transparent",
                padding: 0,
                width: 12,
                fontSize: "0.62rem",
                color: "#64748B",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              {isClosed ? "▸" : "▾"}
            </button>
          ) : (
            <span style={{ width: 6, flexShrink: 0 }} />
          )}
          <span
            aria-hidden="true"
            style={{
              fontSize: "0.68rem",
              opacity: isSelected ? 1 : 0.65,
              color: isSelected ? "#4E7276" : "inherit",
              flexShrink: 0,
            }}
          >
            {nodeIconGlyph(node.kind)}
          </span>
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              flex: 1,
              opacity: node.hidden ? 0.55 : 1,
              textDecoration: node.hidden ? "line-through" : "none",
            }}
            title={node.label}
          >
            {node.label}
          </span>
          {directMotions.length > 0 && motionTargetId && (
            <button
              type="button"
              data-tree-motion-indicator={motionTargetId}
              data-tree-motion-disabled={allDirectDisabled ? "true" : "false"}
              aria-label={`Open Motion Inspector for ${node.label}: ${directMotions.length} animation${directMotions.length > 1 ? "s" : ""} (${directMotionNames.join(", ")})`}
              title={`${directMotionNames.join(", ")} — Click to edit motion`}
              onClick={openTargetMotionInspector}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                padding: "1px 5px",
                borderRadius: 999,
                border: allDirectDisabled
                  ? "1px dashed rgba(100, 116, 139, 0.55)"
                  : "1px solid rgba(30, 34, 38, 0.22)",
                background: allDirectDisabled ? "transparent" : "rgba(30, 34, 38, 0.06)",
                color: allDirectDisabled ? "#94A3B8" : "#1E2226",
                fontSize: "0.59rem",
                fontWeight: 700,
                lineHeight: 1.2,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <IconMotion size={10} />
              <span>{directMotions.length}</span>
            </button>
          )}
          {directMotions.length === 0 && collapsedChildMotions.total > 0 && (
            <span
              data-tree-descendant-motion-indicator={node.id}
              title={`Nested animations (${collapsedChildMotions.total}): ${collapsedChildMotions.names.slice(0, 4).join(", ")}${collapsedChildMotions.names.length > 4 ? "…" : ""}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                padding: "1px 4px",
                borderRadius: 999,
                border: "1px dashed rgba(100, 116, 139, 0.45)",
                color: collapsedChildMotions.enabled > 0 ? "#475569" : "#94A3B8",
                fontSize: "0.56rem",
                fontWeight: 600,
                lineHeight: 1.2,
                flexShrink: 0,
              }}
            >
              <IconMotion size={9} />
              <span>{collapsedChildMotions.total}</span>
            </span>
          )}
          {node.locked && (
            <span
              title="Locked section"
              style={{
                fontSize: "0.62rem",
                color: "#D97706",
                flexShrink: 0,
              }}
            >
              🔒
            </span>
          )}
          {node.hidden && (
            <span
              title="Hidden section"
              style={{
                fontSize: "0.6rem",
                color: "#64748B",
                background: "rgba(100,116,139,0.14)",
                padding: "0 4px",
                borderRadius: 4,
                flexShrink: 0,
              }}
            >
              Hide
            </span>
          )}
          {isSelected && (
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#4E7276",
                flexShrink: 0,
              }}
            />
          )}
        </div>
        {hasChildren && !isClosed && (
          <div
            style={{
              marginLeft: depth === 0 ? 10 : 12 + (depth - 1) * 14,
              borderLeft: "1px solid rgba(148, 163, 184, 0.35)",
            }}
          >
            {node.children.map((child, idx) =>
              renderNode(child, depth + 1, idx === node.children.length - 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="control-group"
      style={{
        marginBottom: 14,
        paddingBottom: 12,
        borderBottom: "1px solid var(--ui-border)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <label className="control-label" style={{ margin: 0 }}>
          Component Tree
        </label>
        {selectedElementIds.length > 0 ? (
          <span
            style={{
              fontSize: "0.66rem",
              fontWeight: 700,
              color: "#4E7276",
              background: "rgba(78, 114, 118, 0.14)",
              padding: "2px 7px",
              borderRadius: 999,
            }}
          >
            {selectedElementIds.length === 1 ? "Selected" : `${selectedElementIds.length} Selected`}
          </span>
        ) : selectedSectionId ? (
          <span
            style={{
              fontSize: "0.66rem",
              fontWeight: 700,
              color: "#4E7276",
              background: "rgba(78, 114, 118, 0.14)",
              padding: "2px 7px",
              borderRadius: 999,
            }}
          >
            Section
          </span>
        ) : null}
      </div>
      <div
        ref={scrollBoxRef}
        style={{
          maxHeight: 210,
          overflowY: "auto",
          background: "var(--ui-panel-alt)",
          border: "1px solid var(--ui-border)",
          borderRadius: 8,
          padding: "6px 4px",
        }}
      >
        {treeRoots.map((root, idx) => renderNode(root, 0, idx === treeRoots.length - 1))}
      </div>
    </div>
  );
}
