import { useEffect, useState } from "react";
import { getAppIconMeta } from "@/engines/canvas/overrideEngine";
import { useEditorStore } from "@/stores/editorStore";

interface TreeNode {
  id: string;
  elId?: string;
  secId?: string;
  label: string;
  kind: "section" | "container" | "logo" | "icon" | "button" | "text" | "image" | "element";
  children: TreeNode[];
}

function truncateLabel(text: string, max = 24): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function classifyDomNode(el: HTMLElement): { label: string; kind: TreeNode["kind"] } {
  const tag = el.tagName.toLowerCase();
  const cls = typeof el.className === "string" ? el.className : "";
  const txt = truncateLabel(el.textContent || "");

  if (cls.includes("pf-pill-brand") || cls.includes("pf-brand") || cls.includes("pf-monogram")) {
    return { label: txt ? `Logo (${txt})` : "Logo", kind: "logo" };
  }
  if (tag === "img" || tag === "figure") {
    const alt = (el as HTMLImageElement).alt || el.querySelector("img")?.alt || "";
    return { label: alt ? `Image: ${truncateLabel(alt, 18)}` : "Image", kind: "image" };
  }
  if (tag === "button" || (tag === "a" && (cls.includes("btn") || cls.includes("cta")))) {
    return { label: txt ? `Button: ${txt}` : "Button", kind: "button" };
  }
  if (tag === "a") {
    return { label: txt ? `Link: ${txt}` : "Link", kind: "button" };
  }
  if (/^h[1-4]$/.test(tag)) {
    return { label: txt ? `Heading: ${txt}` : tag.toUpperCase(), kind: "text" };
  }
  if (tag === "p") {
    return { label: txt ? `Text: ${txt}` : "Paragraph", kind: "text" };
  }
  if (
    cls.includes("pf-card") ||
    cls.includes("pf-proj-card") ||
    cls.includes("pf-bento-card") ||
    cls.includes("pf-cert-card") ||
    cls.includes("pf-exp-item")
  ) {
    const heading = truncateLabel(el.querySelector("h2, h3, h4, strong")?.textContent || "");
    return { label: heading ? `Card: ${heading}` : "Card Container", kind: "container" };
  }
  if (cls.includes("pf-badge") || cls.includes("pf-skill-pill") || cls.includes("pf-tech-item")) {
    return { label: txt ? `Pill: ${txt}` : "Badge", kind: "element" };
  }
  if (cls.includes("pf-stat")) {
    return { label: txt ? `Stat: ${txt}` : "Stat Block", kind: "container" };
  }
  return { label: txt || `<${tag}>`, kind: "element" };
}

function buildSectionElementTree(wrap: HTMLElement, secId: string): TreeNode[] {
  const tagged = Array.from(wrap.querySelectorAll<HTMLElement>("[data-el-id]"));
  const nodeMap = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  tagged.forEach((el) => {
    const elId = el.dataset.elId;
    if (!elId) return;
    const { label, kind } = classifyDomNode(el);
    const children: TreeNode[] = [];

    // Add visual sub-parts for Logo and Button components when they have no deeper [data-el-id] children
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
    const parentId = parentEl && wrap.contains(parentEl) ? parentEl.dataset.elId : undefined;
    if (parentId && nodeMap.has(parentId) && parentId !== elId) {
      nodeMap.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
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
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const inlineTextMap = useEditorStore((s) => s.inlineTextMap);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);

  const [treeRoots, setTreeRoots] = useState<TreeNode[]>([]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Build live component hierarchy from the rendered canvas DOM + freeform layer
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const roots: TreeNode[] = [];
      const canvas = document.getElementById("portfolioCanvas") ?? document.querySelector(".pf-canvas");

      sections.forEach((sec, idx) => {
        const wrap = canvas?.querySelector<HTMLElement>(`[data-sec-id="${CSS.escape(sec.id)}"]`) ?? null;
        const secLabel = `${sec.type.replace(/-/g, " ").toUpperCase()} (${idx + 1})`;
        const children = wrap ? buildSectionElementTree(wrap, sec.id) : [];
        roots.push({
          id: `sec-tree-${sec.id}`,
          secId: sec.id,
          label: secLabel,
          kind: "section",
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
                {
                  id: `${f.id}__part-glyph`,
                  elId: f.id,
                  label: "Vector Icon",
                  kind: "icon",
                  children: [],
                },
                {
                  id: `${f.id}__part-badge`,
                  elId: f.id,
                  label: "Container",
                  kind: "container",
                  children: [],
                },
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
  }, [sections, freeElements, inlineTextMap, selectedSectionId, selectedElementIds]);

  if (treeRoots.length === 0) return null;

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNode = (node: TreeNode, depth: number, isLast: boolean) => {
    const isSectionNode = node.kind === "section";
    const isPartNode = node.id.includes("__part-");
    const isSelected = isSectionNode
      ? Boolean(node.secId && node.secId === selectedSectionId && selectedElementIds.length === 0)
      : Boolean(!isPartNode && node.elId && selectedElementIds.includes(node.elId));
    const hasChildren = node.children.length > 0;
    const isClosed = Boolean(collapsed[node.id]);

    return (
      <div key={node.id} style={{ position: "relative" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "3px 6px",
            paddingLeft: depth === 0 ? 4 : 6 + (depth - 1) * 14,
            borderRadius: 5,
            cursor: "pointer",
            background: isSelected ? "rgba(78, 114, 118, 0.14)" : "transparent",
            color: isSelected ? "#1E2226" : isPartNode ? "#64748B" : "#334155",
            fontWeight: isSectionNode || isSelected ? 700 : 500,
            fontSize: isSectionNode ? "0.7rem" : isPartNode ? "0.7rem" : "0.73rem",
            letterSpacing: isSectionNode ? "0.05em" : "0",
            lineHeight: 1.35,
            userSelect: "none",
          }}
          onClick={(e) => {
            if (isSectionNode) {
              if (node.secId) {
                selectSection(node.secId);
                selectElements([]);
              } else {
                toggleCollapse(node.id);
              }
              return;
            }
            if (!node.elId) return;
            if (e.shiftKey) {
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
                color: "#94A3B8",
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
            }}
            title={node.label}
          >
            {node.label}
          </span>
          {isSelected && (
            <span
              style={{
                width: 6,
                height: 6,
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
        {selectedElementIds.length > 0 && (
          <span
            style={{
              fontSize: "0.66rem",
              fontWeight: 700,
              color: "#4E7276",
              background: "rgba(78, 114, 118, 0.12)",
              padding: "2px 7px",
              borderRadius: 999,
            }}
          >
            {selectedElementIds.length === 1 ? "Selected" : `${selectedElementIds.length} Selected`}
          </span>
        )}
      </div>
      <div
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
