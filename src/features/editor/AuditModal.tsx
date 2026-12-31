import { useMemo } from "react";
import { auditPortfolioSnapshot, type AuditFinding } from "@/domain/audit/portfolioAuditor";
import { useEditorStore } from "@/stores/editorStore";

interface AuditModalProps {
  open: boolean;
  onClose: () => void;
}

function FindingGroup({
  title,
  badgeColor,
  items,
}: {
  title: string;
  badgeColor: string;
  items: AuditFinding[];
}) {
  if (items.length === 0) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <h3
        style={{
          fontSize: 12,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          margin: "0 0 8px",
          color: badgeColor,
        }}
      >
        {title} ({items.length})
      </h3>
      <div style={{ display: "grid", gap: 6 }}>
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid rgba(0,0,0,0.1)",
              background: "rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</div>
            <div style={{ fontSize: 12, opacity: 0.78, marginTop: 2, lineHeight: 1.45 }}>
              {item.detail}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuditModal({ open, onClose }: AuditModalProps) {
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const theme = useEditorStore((s) => s.theme);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const title = useEditorStore((s) => s.title);

  const report = useMemo(() => {
    if (!open) return null;
    return auditPortfolioSnapshot(useEditorStore.getState().serializeSnapshot());
    // Re-evaluate deterministically whenever portfolio inputs change while open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sections, freeElements, theme, elementOverrides, title]);

  if (!open || !report) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio Audit Report"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="publish-dialog" style={{ textAlign: "left", maxWidth: 560 }}>
        <button
          type="button"
          className="modal-close"
          aria-label="Close audit report"
          onClick={onClose}
        >
          ✕
        </button>
        <span className="eyebrow-pill">Local Deterministic Audit ($0)</span>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 12,
            margin: "6px 0 10px",
          }}
        >
          <h2 style={{ margin: 0 }}>Portfolio Quality Audit</h2>
          <strong style={{ fontSize: 20, color: report.score >= 85 ? "#15803d" : "#b45309" }}>
            {report.score}/100
          </strong>
        </div>

        <p style={{ margin: "0 0 12px", fontSize: 12, opacity: 0.72 }}>
          {report.metrics.sectionCount} section(s) ·{" "}
          {(report.metrics.estimatedSnapshotBytes / 1024).toFixed(1)} KB payload · Theme contrast:{" "}
          {report.metrics.themeContrastRatio ? `${report.metrics.themeContrastRatio}:1` : "n/a"}
        </p>

        <div style={{ maxHeight: 340, overflowY: "auto" }}>
          {report.allFindings.length === 0 ? (
            <div
              style={{
                padding: "14px 12px",
                borderRadius: 10,
                background: "rgba(21,128,61,0.08)",
                color: "#166534",
                fontSize: 13,
              }}
            >
              No confirmed errors, warnings, or manual review items found. Your portfolio is ready
              for export!
            </div>
          ) : (
            <>
              <FindingGroup
                title="Confirmed Errors"
                badgeColor="#b91c1c"
                items={report.errors}
              />
              <FindingGroup
                title="Warnings"
                badgeColor="#b45309"
                items={report.warnings}
              />
              <FindingGroup
                title="Requires Manual Review"
                badgeColor="#334155"
                items={report.manualReview}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
