import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { PortfolioTemplate } from "@/types/template";

interface InspectModalProps {
  item: PortfolioTemplate | null;
  onClose: () => void;
}

export function InspectModal({ item, onClose }: InspectModalProps) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [loaded, setLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!item) return;
    setDevice("desktop");
    setLoaded(false);
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [item, onClose]);

  const handleDeviceChange = (next: "desktop" | "mobile") => {
    setDevice(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "pf-embed-device", device: next },
      window.location.origin
    );
  };

  if (!item) return null;

  const p = item.persona;
  const fullName = `${p.firstName} ${p.lastName}`;
  const studioUrl = `/studio?template=${encodeURIComponent(item.id)}`;
  const embedUrl = `${studioUrl}&embed=1`;

  return (
    <div
      className="inspect-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspectTitle"
    >
      <div className="inspect-backdrop" onClick={onClose} />
      <div className="inspect-dialog inspect-dialog-full">
        <div className="inspect-topbar">
          <div className="inspect-topbar-id">
            <div className="inspect-persona-compact">
              <img className="inspect-avatar-sm" src={p.portrait} alt={fullName} />
            </div>
            <div className="inspect-heading-meta">
              <span className="inspect-kicker">
                {item.styleBadge.toUpperCase()} · {fullName.toUpperCase()}
              </span>
              <h3 id="inspectTitle">{item.name}</h3>
            </div>
          </div>

          <div className="inspect-topbar-controls">
            <div className="inspect-vp-toggle" role="group" aria-label="Inspect viewport device">
              <button
                type="button"
                className={`inspect-vp-btn ${device === "desktop" ? "is-active" : ""}`}
                aria-pressed={device === "desktop"}
                onClick={() => handleDeviceChange("desktop")}
              >
                Desktop
              </button>
              <button
                type="button"
                className={`inspect-vp-btn ${device === "mobile" ? "is-active" : ""}`}
                aria-pressed={device === "mobile"}
                onClick={() => handleDeviceChange("mobile")}
              >
                Mobile
              </button>
            </div>
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inspect-popout"
              title="Open full preview in new tab"
            >
              Full Tab ↗
            </a>
            <button
              type="button"
              className="inspect-close"
              aria-label="Close preview"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="inspect-browser-bar">
          <span className="inspect-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="inspect-url-pill">
            portforyow.com/{p.handle} — {p.roleTitle} ({p.location})
          </span>
          <span className="inspect-scroll-hint">Scroll inside to explore full portfolio ↓</span>
        </div>

        <div className="inspect-stage-wrap">
          {!loaded && (
            <div className="inspect-loader">
              <span className="inspect-spinner" aria-hidden="true" />
              <span>Loading full interactive portfolio…</span>
            </div>
          )}
          <iframe
            ref={iframeRef}
            className={`inspect-iframe ${loaded ? "is-loaded" : ""}`}
            title={`${item.name} — ${fullName} full portfolio preview`}
            src={embedUrl}
            loading="eager"
            onLoad={() => {
              setLoaded(true);
              if (device === "mobile") {
                iframeRef.current?.contentWindow?.postMessage(
                  { type: "pf-embed-device", device: "mobile" },
                  window.location.origin
                );
              }
            }}
          />
        </div>

        <div className="inspect-footer">
          <p>
            {fullName} · {item.inspiredBy}. Scroll freely through the entire portfolio or open it in
            Studio to edit.
          </p>
          <div className="inspect-footer-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              Close
            </button>
            <Link to={studioUrl} className="btn btn-primary btn-sm" onClick={onClose}>
              Customize in Studio ↗
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
