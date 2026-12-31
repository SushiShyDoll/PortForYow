import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { PortfolioTemplate } from "@/types/template";

interface InspectModalProps {
  item: PortfolioTemplate | null;
  onClose: () => void;
}

type InspectLoadStatus = "loading" | "ready" | "error";

const INSPECT_INIT_TIMEOUT_MS = 10_000;

export function InspectModal({ item, onClose }: InspectModalProps) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [readyToken, setReadyToken] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ token: string; message: string } | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const onCloseRef = useRef(onClose);
  const deviceRef = useRef(device);

  const itemId = item?.id ?? null;
  const inspectToken = itemId ? `${itemId}__r${retryCount}` : "";
  const status: InspectLoadStatus =
    errorState && errorState.token === inspectToken
      ? "error"
      : readyToken === inspectToken
        ? "ready"
        : "loading";
  const errorMessage = errorState && errorState.token === inspectToken ? errorState.message : null;

  const statusRef = useRef<InspectLoadStatus>(status);
  onCloseRef.current = onClose;
  deviceRef.current = device;
  statusRef.current = status;

  // Lock body scroll and bind Escape key while modal is open — decoupled from onClose identity
  useEffect(() => {
    if (!itemId) return;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [itemId]);

  // Reset modal device & retry count ONLY when switching to a different portfolio item (never on parent re-renders)
  useEffect(() => {
    setDevice("desktop");
    setRetryCount(0);
    if (!itemId) {
      setReadyToken(null);
      setErrorState(null);
    }
  }, [itemId]);

  // Strict same-origin readiness handshake + timeout guard (prevents indefinite loading)
  useEffect(() => {
    if (!itemId || !inspectToken) return;

    const markReady = () => {
      if (statusRef.current === "ready") return;
      setReadyToken(inspectToken);
      setErrorState(null);
      if (deviceRef.current === "mobile") {
        iframeRef.current?.contentWindow?.postMessage(
          { type: "pf-embed-device", device: "mobile" },
          window.location.origin
        );
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as
        | { type?: unknown; inspectToken?: unknown; sectionCount?: unknown }
        | null
        | undefined;
      if (!data || typeof data !== "object") return;
      if (data.type === "pf-embed-ready") {
        if (typeof data.inspectToken === "string" && data.inspectToken && data.inspectToken !== inspectToken) {
          return;
        }
        if (typeof data.sectionCount === "number" && data.sectionCount <= 0) {
          return;
        }
        markReady();
      }
    };

    window.addEventListener("message", onMessage);

    const timeoutId = window.setTimeout(() => {
      if (statusRef.current === "loading") {
        setErrorState({
          token: inspectToken,
          message: "The interactive portfolio preview timed out before finishing initialization.",
        });
      }
    }, INSPECT_INIT_TIMEOUT_MS);

    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timeoutId);
    };
  }, [itemId, inspectToken]);

  const handleDeviceChange = (next: "desktop" | "mobile") => {
    setDevice(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "pf-embed-device", device: next },
      window.location.origin
    );
  };

  const handleRetry = () => {
    setErrorState(null);
    setReadyToken(null);
    setRetryCount((c) => c + 1);
  };

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    // Detect broken same-origin error pages (e.g. HTTP 500 HTML missing the SPA #root) immediately
    try {
      const doc = iframeRef.current?.contentDocument;
      if (doc && doc.readyState === "complete") {
        const hasSpaRoot = Boolean(doc.getElementById("root"));
        if (!hasSpaRoot) {
          setErrorState({
            token: inspectToken,
            message: "The portfolio preview failed to initialize.",
          });
          return;
        }
        // If Studio already mounted sections synchronously/prior to listener, reveal immediately
        const renderedSections = doc.querySelectorAll("#portfolioCanvas .pf-section-wrap").length;
        if (renderedSections > 0) {
          setReadyToken(inspectToken);
          setErrorState(null);
          if (deviceRef.current === "mobile") {
            win?.postMessage({ type: "pf-embed-device", device: "mobile" }, window.location.origin);
          }
          return;
        }
      }
    } catch {
      // Cross-origin or inaccessible document; fall through to same-origin postMessage ping + timeout
    }

    win?.postMessage(
      { type: "pf-embed-ping", inspectToken },
      window.location.origin
    );
  };

  if (!item) return null;

  const p = item.persona;
  const fullName = `${p.firstName} ${p.lastName}`;
  const studioUrl = `/studio?template=${encodeURIComponent(item.id)}`;
  const fullTabUrl = `${studioUrl}&embed=1`;
  const iframeSrc = `${fullTabUrl}&inspectToken=${encodeURIComponent(inspectToken)}`;
  const isReady = status === "ready";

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
              href={fullTabUrl}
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
          {status === "loading" && (
            <div className="inspect-loader" role="status" aria-live="polite">
              <span className="inspect-spinner" aria-hidden="true" />
              <span>Loading full interactive portfolio…</span>
            </div>
          )}
          {status === "error" && (
            <div className="inspect-loader" role="alert" aria-live="assertive">
              <strong style={{ color: "var(--ink)", fontSize: "0.92rem" }}>
                Couldn&apos;t load interactive preview
              </strong>
              <span style={{ maxWidth: 420, textAlign: "center" }}>
                {errorMessage || "The portfolio preview failed to initialize."}
              </span>
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleRetry}
                >
                  Retry Preview
                </button>
                <a
                  href={fullTabUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  Open in New Tab ↗
                </a>
              </div>
            </div>
          )}
          <iframe
            key={inspectToken}
            ref={iframeRef}
            className={`inspect-iframe ${isReady ? "is-loaded" : ""}`}
            title={`${item.name} — ${fullName} full portfolio preview`}
            src={iframeSrc}
            loading="eager"
            onLoad={handleIframeLoad}
            onError={() => {
              setErrorState({
                token: inspectToken,
                message: "Network or framing error prevented the portfolio preview from loading.",
              });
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
