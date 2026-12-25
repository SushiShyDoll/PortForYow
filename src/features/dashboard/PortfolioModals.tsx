import { useEffect, useState, type FormEvent } from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import { STARTER_TEMPLATE_OPTIONS } from "@/features/portfolios/templateRegistry";
import { slugifyHandle } from "@/services/supabase/auth";
import { portfoliosService } from "@/services/supabase/portfolios";
import type { PortfolioRecord, PortfolioStatus } from "@/types/supabase";
import type { StarterTemplateOption } from "@/types/template";

interface CreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (record: PortfolioRecord, openStudio: boolean, initTemplate: string | null) => void;
}

export function CreatePortfolioModal({ open, onClose, onCreated }: CreateModalProps) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [handleManuallyEdited, setHandleManuallyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [selectedTplId, setSelectedTplId] = useState<StarterTemplateOption["id"]>("blank");
  const [createAction, setCreateAction] = useState<"studio" | "stay">("studio");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setHandle("");
    setHandleManuallyEdited(false);
    setDescription("");
    setSelectedTplId("blank");
    setCreateAction("studio");
    setError(null);
    setSubmitting(false);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Please give your PortForYow a name.");
      return;
    }

    const cleanHandle = slugifyHandle(handle || cleanName);
    const tpl =
      STARTER_TEMPLATE_OPTIONS.find((t) => t.id === selectedTplId) ?? STARTER_TEMPLATE_OPTIONS[0];

    setSubmitting(true);
    try {
      const created = await portfoliosService.create({
        name: cleanName,
        handle: cleanHandle,
        description: description.trim(),
        template_id: tpl.id === "blank" ? null : tpl.id,
        mode: tpl.mode,
        status: "draft",
        theme_bg: tpl.bg,
        theme_accent: tpl.accent,
        theme_text: tpl.text,
        section_count: 0,
        data: {},
      });
      onCreated(created, createAction === "studio", tpl.id === "blank" ? null : tpl.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create portfolio.");
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="createModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2 id="createModalTitle">Create a new PortForYow</h2>
            <p>Give your portfolio a name, handle, and starting world.</p>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="modal-error">{error}</div>}

            <div className="form-field">
              <label htmlFor="createName">Portfolio Name</label>
              <input
                type="text"
                id="createName"
                className="form-input"
                placeholder="e.g. Product Design 2026"
                maxLength={120}
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!handleManuallyEdited) {
                    setHandle(slugifyHandle(val, ""));
                  }
                }}
                autoFocus
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="createHandle">Portfolio Handle</label>
              <div className="handle-input-group">
                <span className="handle-prefix">portforyow.com/</span>
                <input
                  type="text"
                  id="createHandle"
                  placeholder="product-design-2026"
                  maxLength={48}
                  spellCheck={false}
                  value={handle}
                  onChange={(e) => {
                    setHandle(e.target.value);
                    setHandleManuallyEdited(e.target.value.trim().length > 0);
                  }}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="createDescription">
                Short Description{" "}
                <span style={{ fontWeight: 400, color: "var(--ink-muted)" }}>(optional)</span>
              </label>
              <textarea
                id="createDescription"
                className="form-textarea"
                placeholder="What is this portfolio for? (e.g. Case studies for senior frontend roles)"
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>Starting World ({STARTER_TEMPLATE_OPTIONS.length - 1} Templates + Blank)</label>
              <div
                className="template-picker"
                role="radiogroup"
                aria-label="Choose a starting world"
              >
                {STARTER_TEMPLATE_OPTIONS.map((tpl) => {
                  const selected = tpl.id === selectedTplId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`tpl-option ${selected ? "is-selected" : ""}`}
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedTplId(tpl.id)}
                    >
                      <div className="tpl-swatch-row">
                        <span className="tpl-swatch" style={{ background: tpl.bg }}>
                          <span className="tpl-swatch-dot" style={{ background: tpl.accent }} />
                        </span>
                        <strong>{tpl.name}</strong>
                      </div>
                      <small>{tpl.tagline}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => setCreateAction("stay")}
            >
              {submitting && createAction === "stay" ? "Creating..." : "Create in Dashboard"}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => setCreateAction("studio")}
            >
              {submitting && createAction === "studio"
                ? "Creating..."
                : "Create & Open Studio →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditModalProps {
  target: PortfolioRecord | null;
  onClose: () => void;
  onUpdated: (record: PortfolioRecord) => void;
}

export function EditPortfolioModal({ target, onClose, onUpdated }: EditModalProps) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<PortfolioStatus>("draft");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!target) return;
    setName(target.name || "");
    setHandle(target.handle || "");
    setDescription(target.description || "");
    setStatus(target.status === "published" ? "published" : "draft");
    setError(null);
    setSaving(false);
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Portfolio name cannot be empty.");
      return;
    }

    const nextHandle = slugifyHandle(handle || cleanName);
    const nextDesc = description.trim();
    const nextData =
      target.data && typeof target.data === "object"
        ? { ...target.data, title: cleanName, handle: nextHandle }
        : undefined;

    setSaving(true);
    try {
      const updated = await portfoliosService.update(target.id, {
        name: cleanName,
        handle: nextHandle,
        description: nextDesc,
        status,
        ...(nextData ? { data: nextData } : {}),
      });
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update portfolio.");
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card is-compact">
        <div className="modal-head">
          <div>
            <h2 id="editModalTitle">Edit PortForYow Details</h2>
            <p>Update the name, URL handle, description, or publishing status.</p>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="modal-error">{error}</div>}

            <div className="form-field">
              <label htmlFor="editName">Portfolio Name</label>
              <input
                type="text"
                id="editName"
                className="form-input"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="editHandle">Portfolio Handle</label>
              <div className="handle-input-group">
                <span className="handle-prefix">portforyow.com/</span>
                <input
                  type="text"
                  id="editHandle"
                  maxLength={48}
                  spellCheck={false}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="editDescription">Description</label>
              <textarea
                id="editDescription"
                className="form-textarea"
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="editStatus">Status</label>
              <select
                id="editStatus"
                className="form-select"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value === "published" ? "published" : "draft")
                }
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteModalProps {
  target: PortfolioRecord | null;
  onClose: () => void;
  onDeleted: (deleted: PortfolioRecord) => void;
}

export function DeletePortfolioModal({ target, onClose, onDeleted }: DeleteModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!target) return;
    setError(null);
    setDeleting(false);
  }, [target]);

  if (!target) return null;

  const handleConfirm = async () => {
    setError(null);
    setDeleting(true);
    try {
      await portfoliosService.remove(target.id);
      onDeleted(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete portfolio.");
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deleteModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card is-compact">
        <div className="modal-head">
          <div>
            <h2 id="deleteModalTitle">Delete this PortForYow?</h2>
            <p>This permanently removes the portfolio from your account.</p>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && <div className="modal-error">{error}</div>}
          <div className="delete-confirm-body">
            <MeyuMascot pose="confused" width="96px" height="96px" shadow="subtle" decorative />
            <span className="delete-target-pill">{target.name || "Untitled PortForYow"}</span>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              Once deleted, its sections and custom layout overrides cannot be recovered.
            </p>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={deleting}
          >
            Keep It
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete Permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}
