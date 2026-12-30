import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { isAllowedUploadImageFile } from "@/domain/security/sanitizers";
import {
  AssetInUseError,
  deleteLibraryAsset,
  listAssetLibrary,
  refreshSignedAssetUrls,
  uploadFileToAssetEngine,
  type AuthoritativeQuotaUsage,
  type LibraryAssetItem,
} from "@/services/assets/assetClient";
import { assetUrlCache, formatAssetRef } from "@/services/assets/assetResolver";
import { useEditorStore } from "@/stores/editorStore";

interface AssetLibraryModalProps {
  open: boolean;
  onClose: () => void;
  onInsertAsset?: (assetRef: string, item: LibraryAssetItem) => void;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AssetLibraryModal({ open, onClose, onInsertAsset }: AssetLibraryModalProps) {
  const [tab, setTab] = useState<"user" | "platform">("user");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [items, setItems] = useState<LibraryAssetItem[]>([]);
  const [usage, setUsage] = useState<AuthoritativeQuotaUsage | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thumbVersion, setThumbVersion] = useState(0);

  const showToast = useEditorStore((s) => s.showToast);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAssetLibrary(true);
      setItems(res.items);
      setUsage(res.usage);
      const imgIds = res.items.filter((i) => i.uploadStatus === "verified").map((i) => i.id);
      if (imgIds.length > 0) {
        await refreshSignedAssetUrls(imgIds.slice(0, 32));
        setThumbVersion((v) => v + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Asset Library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  if (!open) return null;

  const filtered = items.filter((it) => {
    if (it.scope !== tab) return false;
    if (it.uploadStatus !== "verified") return false;
    if (categoryFilter !== "all" && it.category !== categoryFilter) return false;
    return true;
  });

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isVideo = file.type === "video/mp4" || file.type === "video/webm";
    if (!isVideo && !isAllowedUploadImageFile(file.type, file.name)) {
      setError("Unsupported file format. Upload PNG, JPG, WebP, AVIF, GIF, MP4, or WebM.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await uploadFileToAssetEngine(file, isVideo ? "video" : "image");
      await load();
      showToast({
        pose: "celebrating",
        tone: "success",
        title: "Uploaded to Asset Library",
        message: `${file.name} is ready to insert into any portfolio.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: LibraryAssetItem) => {
    setBusy(true);
    setError(null);
    try {
      const res = await deleteLibraryAsset(item.id);
      setUsage(res.usage);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      showToast({
        pose: "presenting",
        tone: "info",
        title: "Asset scheduled for removal",
        message: `${item.originalFilename} was soft-deleted (storage frees after retention purge).`,
      });
    } catch (err) {
      if (err instanceof AssetInUseError) {
        setError(`Cannot delete "${item.originalFilename}": ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : "Could not delete asset.");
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
      aria-label="Studio Asset Library"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="publish-dialog" style={{ textAlign: "left", maxWidth: 640 }}>
        <button
          type="button"
          className="modal-close"
          aria-label="Close asset library"
          disabled={busy}
          onClick={onClose}
        >
          ✕
        </button>
        <span className="eyebrow-pill">Cloudflare R2 Asset Library</span>
        <h2 style={{ margin: "6px 0 8px" }}>Media &amp; Platform Assets</h2>

        {usage && (
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                marginBottom: 4,
              }}
            >
              <span>
                Storage: <strong>{formatMb(usage.totalAccountedBytes)}</strong> /{" "}
                {formatMb(usage.quotaBytes)} ({usage.percentUsed}%)
              </span>
              <span style={{ opacity: 0.7 }}>
                {usage.reservedBytes > 0
                  ? `${formatMb(usage.reservedBytes)} reserved`
                  : `${usage.assetCount} asset(s)`}
              </span>
            </div>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "rgba(0,0,0,0.08)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${usage.percentUsed}%`,
                  height: "100%",
                  background: usage.percentUsed >= 85 ? "#dc2626" : "#4E7276",
                }}
              />
            </div>
            <small style={{ fontSize: 11, opacity: 0.65 }}>
              Server-authoritative quota includes finalized files, thumbnails, in-flight
              reservations, and soft-deleted items until purge.
            </small>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={tab === "user" ? "btn-deploy" : "btn-topbar"}
              onClick={() => setTab("user")}
            >
              My Uploads
            </button>
            <button
              type="button"
              className={tab === "platform" ? "btn-deploy" : "btn-topbar"}
              onClick={() => setTab("platform")}
            >
              Platform Library
            </button>
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <select
              aria-label="Filter by asset category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ fontSize: 12, padding: "5px 8px", borderRadius: 8 }}
            >
              <option value="all">All categories</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="background">Backgrounds</option>
              <option value="icon">Icons</option>
              <option value="motion">Motion</option>
            </select>

            {tab === "user" && (
              <label className="btn-topbar" style={{ cursor: busy ? "wait" : "pointer" }}>
                + Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif,video/mp4,video/webm"
                  hidden
                  disabled={busy}
                  onChange={(e) => void handleUpload(e)}
                />
              </label>
            )}
          </div>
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

        <div
          data-thumb-ver={thumbVersion}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
            gap: 10,
            maxHeight: 300,
            overflowY: "auto",
          }}
        >
          {loading ? (
            <p style={{ fontSize: 13, opacity: 0.7 }}>Loading assets...</p>
          ) : filtered.length === 0 ? (
            <p style={{ fontSize: 13, opacity: 0.7 }}>
              {tab === "user"
                ? "No uploaded assets yet. Click + Upload to store images or videos in R2."
                : "No platform assets seeded in this environment yet."}
            </p>
          ) : (
            filtered.map((item) => {
              const previewUrl = assetUrlCache.getUsableUrl(item.id);
              const isVid = item.mimeType.startsWith("video/");
              return (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid rgba(0,0,0,0.1)",
                    borderRadius: 10,
                    overflow: "hidden",
                    background: "rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      height: 92,
                      background: "#111",
                      display: "grid",
                      placeItems: "center",
                      color: "#fff",
                      fontSize: 11,
                      overflow: "hidden",
                    }}
                  >
                    {previewUrl && !isVid ? (
                      <img
                        src={previewUrl}
                        alt={item.originalFilename}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span>{isVid ? "▶ VIDEO" : item.category.toUpperCase()}</span>
                    )}
                  </div>
                  <div style={{ padding: 8, display: "grid", gap: 6 }}>
                    <div
                      title={item.originalFilename}
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.originalFilename}
                    </div>
                    <div style={{ fontSize: 11, opacity: 0.65 }}>
                      {(item.sizeBytes / 1024).toFixed(1)} KB · {item.category}
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        type="button"
                        className="btn-deploy"
                        style={{ flex: 1, fontSize: 11, padding: "4px 6px" }}
                        onClick={() => {
                          onInsertAsset?.(formatAssetRef(item.id), item);
                          onClose();
                        }}
                      >
                        Insert
                      </button>
                      {item.scope === "user" && (
                        <button
                          type="button"
                          className="btn-topbar"
                          style={{ fontSize: 11, padding: "4px 6px" }}
                          disabled={busy}
                          onClick={() => void handleDelete(item)}
                        >
                          Del
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
