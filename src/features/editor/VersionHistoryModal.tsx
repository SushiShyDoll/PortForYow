import { useCallback, useEffect, useState } from "react";
import { PortfolioRevisionConflictError } from "@/services/supabase/portfolios";
import {
  portfolioVersionsService,
  summarizeVersionQuotas,
  type PortfolioVersionRecord,
} from "@/services/supabase/portfolioVersions";
import { useEditorStore } from "@/stores/editorStore";

interface VersionHistoryModalProps {
  open: boolean;
  portfolioId: string | null;
  onClose: () => void;
}

export function VersionHistoryModal({ open, portfolioId, onClose }: VersionHistoryModalProps) {
  const [versions, setVersions] = useState<PortfolioVersionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [pinned, setPinned] = useState(false);
  const [conflictTarget, setConflictTarget] = useState<{
    version: PortfolioVersionRecord;
    message: string;
  } | null>(null);

  const activeRecord = useEditorStore((s) => s.activeRecord);
  const showToast = useEditorStore((s) => s.showToast);

  const refresh = useCallback(async () => {
    if (!portfolioId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await portfolioVersionsService.list(portfolioId);
      setVersions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load version history.");
    } finally {
      setLoading(false);
    }
  }, [portfolioId]);

  useEffect(() => {
    if (open && portfolioId) {
      setConflictTarget(null);
      void refresh();
    }
  }, [open, portfolioId, refresh]);

  if (!open || !portfolioId) return null;

  const quotas = summarizeVersionQuotas(versions);

  const handleCreateCheckpoint = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await portfolioVersionsService.createCheckpoint(portfolioId, {
        reason: "manual",
        label: label.trim() || `Checkpoint`,
        pinned,
      });
      setLabel("");
      setPinned(false);
      await refresh();
      showToast({
        pose: "celebrating",
        tone: "success",
        title: `Saved checkpoint v${res.versionNumber}`,
        message:
          res.prunedCount > 0
            ? `Bounded retention pruned ${res.prunedCount} oldest unpinned checkpoint(s).`
            : "Snapshot saved cleanly to Version History.",
        duration: 3200,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create checkpoint.");
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (target: PortfolioVersionRecord, allowOverwriteNewer = false) => {
    setBusy(true);
    setError(null);
    try {
      const { restoredRecord, backupVersionNumber } =
        await portfolioVersionsService.restoreVersion(portfolioId, target, {
          expectedRevision: activeRecord?.doc_revision,
          expectedUpdatedAt: activeRecord?.updated_at,
          allowOverwriteNewer,
        });
      const store = useEditorStore.getState();
      store.setCloudRecord(restoredRecord);
      store.hydrateFromRecord(restoredRecord);
      setConflictTarget(null);
      await refresh();
      showToast({
        pose: "celebrating",
        tone: "success",
        title: `Restored checkpoint v${target.version_number}`,
        message: `Your previous state was preserved as auto-backup v${backupVersionNumber}.`,
        duration: 3800,
      });
      onClose();
    } catch (err) {
      if (err instanceof PortfolioRevisionConflictError) {
        setConflictTarget({
          version: target,
          message: err.message,
        });
      } else {
        setError(err instanceof Error ? err.message : "Could not restore checkpoint.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Version History"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="publish-dialog" style={{ textAlign: "left", maxWidth: 540 }}>
        <button
          type="button"
          className="modal-close"
          aria-label="Close version history"
          disabled={busy}
          onClick={onClose}
        >
          ✕
        </button>
        <span className="eyebrow-pill">Non-Destructive Checkpoints</span>
        <h2 style={{ margin: "6px 0 6px" }}>Version History</h2>
        <p style={{ margin: "0 0 12px", fontSize: 12.5, opacity: 0.72 }}>
          Unpinned: {quotas.unpinnedCount}/{quotas.maxUnpinned} · Pinned: {quotas.pinnedCount}/
          {quotas.maxPinned} · Restoring automatically creates a safety backup first.
        </p>

        <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center" }}>
          <input
            type="text"
            className="text-input"
            placeholder="Checkpoint label (e.g. Before layout redesign)"
            value={label}
            maxLength={120}
            disabled={busy}
            onChange={(e) => setLabel(e.target.value)}
            style={{ flex: 1 }}
          />
          <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12 }}>
            <input
              type="checkbox"
              checked={pinned}
              disabled={busy || quotas.pinnedCount >= quotas.maxPinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            Pin
          </label>
          <button
            type="button"
            className="btn-deploy"
            disabled={busy}
            onClick={() => void handleCreateCheckpoint()}
          >
            Save Checkpoint
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              background: "rgba(220,38,38,0.1)",
              color: "#991b1b",
              fontSize: 12.5,
              marginBottom: 10,
            }}
          >
            {error}
          </div>
        )}

        {conflictTarget && (
          <div
            role="alert"
            style={{
              padding: "10px 12px",
              borderRadius: 8,
              background: "rgba(217,119,6,0.12)",
              color: "#92400e",
              fontSize: 12.5,
              marginBottom: 10,
            }}
          >
            <strong style={{ display: "block", marginBottom: 4 }}>
              Revision Conflict Before Restore
            </strong>
            <span>{conflictTarget.message}</span>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className="btn-deploy"
                disabled={busy}
                onClick={() => void handleRestore(conflictTarget.version, true)}
              >
                Backup &amp; Restore Anyway
              </button>
              <button
                type="button"
                className="btn-topbar"
                disabled={busy}
                onClick={() => setConflictTarget(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div style={{ maxHeight: 280, overflowY: "auto", display: "grid", gap: 8 }}>
          {loading ? (
            <p style={{ fontSize: 13, opacity: 0.7 }}>Loading checkpoints...</p>
          ) : versions.length === 0 ? (
            <p style={{ fontSize: 13, opacity: 0.7 }}>
              No checkpoints saved yet. Save a manual checkpoint above anytime before major edits.
            </p>
          ) : (
            versions.map((ver) => (
              <div
                key={ver.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid rgba(0,0,0,0.1)",
                  background: "rgba(0,0,0,0.02)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    v{ver.version_number}
                    {ver.pinned ? " 📌" : ""}{" "}
                    <span style={{ fontWeight: 400, opacity: 0.85 }}>
                      {ver.label || ver.reason.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, opacity: 0.65 }}>
                    {ver.reason} · rev {ver.doc_revision} ·{" "}
                    {new Date(ver.created_at).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-topbar"
                  disabled={busy}
                  onClick={() => void handleRestore(ver, false)}
                >
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
