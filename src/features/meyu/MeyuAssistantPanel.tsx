import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  MeyuMascot,
  type MeyuAnimation,
  type MeyuPose,
} from "@/components/common/MeyuMascot";
import type { MeyuCommandProvider } from "@/features/meyu/regexCommandParser";
import { useEditorStore } from "@/stores/editorStore";

interface ChatMessage {
  id: number;
  role: "user" | "meyu";
  text: string;
  receipts?: string[];
  allowUndo?: boolean;
  reverted?: boolean;
}

const STARTER_CHIPS = [
  "Design a light bento portfolio for Maya Lin, product designer",
  "Switch to terminal CLI",
  "Add an experience timeline and contact section",
  "Switch to Meyu icy teal theme and serif font",
];

const MOOD_ANIMATIONS: Record<MeyuPose, MeyuAnimation> = {
  welcome: "breathe",
  working: "breathe",
  thinking: "nod",
  presenting: "breathe",
  encouraging: "breathe",
  celebrating: "celebrate",
  confused: "tilt",
  sleeping: "breathe",
  default: "breathe",
};

let msgUid = 1;

function createGreeting(): ChatMessage {
  return {
    id: msgUid++,
    role: "meyu",
    text: "Hi! I'm **Meyu**, your PortForYow design assistant.\nTell me what you'd like to build or change — I can **design a full portfolio**, **switch across all 15 worlds**, **add or delete sections**, **rewrite copy**, or **adjust colors & typography** live on the canvas.",
  };
}

function renderBoldText(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

interface MeyuAssistantPanelProps {
  provider?: MeyuCommandProvider;
}

/**
 * Renders the pinned bottom-right Meyu cutout stage inside `.right-panel-meyu`
 * AND the expandable Meyu AI chat panel — matching legacy `studio.html` / `studio.css`.
 */
export function MeyuAssistantPanel({ provider }: MeyuAssistantPanelProps) {
  const undo = useEditorStore((s) => s.undo);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [mood, setMood] = useState<MeyuPose>("working");
  const [status, setStatus] = useState("Ready to design on live canvas");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreeting()]);
  const [compactMeyu, setCompactMeyu] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.innerHeight <= 800 || window.innerWidth <= 1460
      : false
  );
  const [minimized, setMinimized] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const moodTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const checkCompact = () => {
      setCompactMeyu(window.innerHeight <= 800 || window.innerWidth <= 1460);
    };
    window.addEventListener("resize", checkCompact);
    return () => window.removeEventListener("resize", checkCompact);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    };
  }, []);

  const flashMood = (nextMood: MeyuPose, revertMs = 2400) => {
    setMood(nextMood);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setMood("working"), revertMs);
  };

  const submitPrompt = async (raw: string) => {
    const clean = raw.trim();
    if (!clean || thinking) return;

    setMessages((prev) => [...prev, { id: msgUid++, role: "user", text: clean }]);
    setInput("");
    setThinking(true);
    setMood("thinking");
    setStatus("Meyu is sketching changes...");

    await new Promise((r) => window.setTimeout(r, 240));
    const activeProvider =
      provider ?? (await import("@/features/meyu/regexCommandParser")).regexMeyuProvider;
    const reply = await activeProvider.processPrompt(clean);

    setThinking(false);
    setMessages((prev) => [
      ...prev,
      {
        id: msgUid++,
        role: "meyu",
        text: reply.text,
        receipts: reply.receipts,
        allowUndo: reply.allowUndo,
      },
    ]);
    flashMood(reply.mood);
    setStatus(reply.status);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(input);
  };

  const handleInlineUndo = (msgId: number) => {
    if (undo()) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, reverted: true } : m))
      );
      setStatus("Reverted last change");
    }
  };

  return (
    <>
      <div className={`right-panel-meyu${compactMeyu || minimized ? " is-compact" : ""}`} style={{ position: "relative" }}>
        <button
          type="button"
          data-meyu-collapse-toggle="true"
          aria-label={minimized ? "Expand Meyu panel" : "Minimize Meyu panel"}
          title={minimized ? "Expand Meyu panel" : "Minimize Meyu for more inspector space"}
          onClick={() => setMinimized((v) => !v)}
          style={{
            position: "absolute",
            top: minimized ? "50%" : 6,
            right: 8,
            transform: minimized ? "translateY(-50%)" : undefined,
            zIndex: 4,
            width: 22,
            height: 22,
            borderRadius: 6,
            border: "1px solid var(--ui-border, #e2e8f0)",
            background: "var(--ui-panel, #ffffff)",
            color: "#64748B",
            fontSize: "0.66rem",
            fontWeight: 700,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            padding: 0,
          }}
        >
          {minimized ? "▴" : "▾"}
        </button>
        {minimized ? (
          <button
            type="button"
            className="meyu-compact-btn"
            id="meyuFab"
            aria-expanded={open}
            aria-controls="meyuPanel"
            title="Chat with Meyu AI"
            onClick={() => setOpen((v) => !v)}
            style={{ minHeight: 32, padding: "4px 34px 4px 8px" }}
          >
            <span className="meyu-compact-copy">
              <strong className="meyu-compact-title">
                <i aria-hidden="true" /> Meyu AI
              </strong>
            </span>
          </button>
        ) : compactMeyu ? (
          <button
            type="button"
            className="meyu-compact-btn"
            id="meyuFab"
            aria-expanded={open}
            aria-controls="meyuPanel"
            title="Chat with Meyu AI"
            onClick={() => setOpen((v) => !v)}
            style={{ paddingRight: 32 }}
          >
            <span className="meyu-compact-avatar" aria-hidden="true">
              <MeyuMascot
                id="meyuSprite"
                pose={mood}
                width={38}
                height={38}
                animation="none"
                decorative
              />
            </span>
            <span className="meyu-compact-copy">
              <strong className="meyu-compact-title">
                <i aria-hidden="true" /> Meyu AI
              </strong>
              <small className="meyu-compact-sub">Click to design, edit, or delete</small>
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="meyu-fab"
            id="meyuFab"
            aria-expanded={open}
            aria-controls="meyuPanel"
            title="Chat with Meyu AI"
            onClick={() => setOpen((v) => !v)}
          >
            <MeyuMascot
              id="meyuSprite"
              className="meyu-cutout-img"
              pose={mood}
              width="100%"
              animation={MOOD_ANIMATIONS[mood]}
              alt="Meyu AI Studio Assistant working alongside you"
            />
            <span className="meyu-cutout-pill">
              <i aria-hidden="true" /> Meyu · AI
            </span>
            <span className="meyu-cutout-hint">Click to design, edit, or delete</span>
          </button>
        )}
      </div>

      {open && (
        <aside
          className="meyu-panel"
          id="meyuPanel"
          aria-label="Meyu Design Assistant"
          style={{
            position: "fixed",
            right: 24,
            bottom: 24,
            width: "min(380px, calc(100vw - 32px))",
            maxHeight: "min(560px, calc(100vh - 96px))",
            display: "flex",
            flexDirection: "column",
            background: "#FFFFFF",
            color: "#1E2226",
            borderRadius: 18,
            border: "1px solid rgba(30,34,38,0.14)",
            boxShadow: "0 24px 60px rgba(15,23,42,0.24)",
            zIndex: 220,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderBottom: "1px solid rgba(30,34,38,0.08)",
              background: "#F7F7F5",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <MeyuMascot
                pose={mood}
                width={36}
                height={36}
                animation={mood === "thinking" ? "nod" : "none"}
                decorative
              />
              <div>
                <strong style={{ display: "block", fontSize: 14 }}>Meyu Assistant</strong>
                <small style={{ fontSize: 11, color: "#505860" }}>{status}</small>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="btn-topbar"
                title="Clear chat"
                onClick={() => {
                  setMessages([createGreeting()]);
                  setStatus("Ready to design on live canvas");
                  flashMood("welcome", 1800);
                }}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn-topbar"
                aria-label="Close Meyu panel"
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                  padding: "10px 12px",
                  borderRadius: 14,
                  background: msg.role === "user" ? "#1E2226" : "#F3F5F6",
                  color: msg.role === "user" ? "#FFFFFF" : "#1E2226",
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {msg.text.split(/\n+/).map((line, idx) => (
                  <p key={idx} style={{ margin: idx === 0 ? 0 : "6px 0 0" }}>
                    {renderBoldText(line)}
                  </p>
                ))}

                {msg.receipts && msg.receipts.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 5,
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: "1px solid rgba(30,34,38,0.1)",
                    }}
                  >
                    {msg.receipts.map((act, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 999,
                          background: "#DCE7E9",
                          color: "#2C4548",
                          fontWeight: 600,
                        }}
                      >
                        ✦ {act}
                      </span>
                    ))}
                    {msg.allowUndo && (
                      <button
                        type="button"
                        disabled={msg.reverted}
                        onClick={() => handleInlineUndo(msg.id)}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 999,
                          border: "1px solid rgba(30,34,38,0.18)",
                          background: "#FFFFFF",
                          cursor: msg.reverted ? "default" : "pointer",
                        }}
                      >
                        {msg.reverted ? "✓ Reverted" : "↶ Undo"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            {thinking && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#505860" }}>
                <MeyuMascot pose="thinking" width={28} height={28} animation="nod" decorative />
                <span>Meyu is sketching changes…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div
            style={{
              display: "flex",
              gap: 6,
              overflowX: "auto",
              padding: "6px 12px",
              borderTop: "1px solid rgba(30,34,38,0.06)",
            }}
          >
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void submitPrompt(chip)}
                style={{
                  whiteSpace: "nowrap",
                  fontSize: 11,
                  padding: "5px 10px",
                  borderRadius: 999,
                  border: "1px solid rgba(30,34,38,0.14)",
                  background: "#FAF9F6",
                  cursor: "pointer",
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleFormSubmit}
            style={{
              display: "flex",
              gap: 8,
              padding: 10,
              borderTop: "1px solid rgba(30,34,38,0.08)",
              background: "#FFFFFF",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Meyu to design, add, or restyle..."
              style={{
                flex: 1,
                padding: "9px 12px",
                borderRadius: 10,
                border: "1px solid rgba(30,34,38,0.18)",
                fontSize: 13,
              }}
            />
            <button type="submit" className="btn-deploy" disabled={thinking || !input.trim()}>
              Send
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
