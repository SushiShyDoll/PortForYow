import { escapeHtml } from "@/engines/canvas/sectionRenderer";
import type { PaletteDefinition, PortfolioTemplate } from "@/types/template";

/**
 * Generates the signature miniature architectural wireframe preview HTML for each
 * of the 15 PortForYow portfolio templates (used in Launcher cards and Drawer hover previews).
 */
export function buildTemplateMiniGraphic(tpl: PortfolioTemplate, pal: PaletteDefinition): string {
  const fg = pal.accent;
  const muted = pal.firstName;
  const surf = pal.surface;
  const firstHandle = escapeHtml((tpl.persona.firstName || "user").toLowerCase());

  if (tpl.arch === "terminal-cli") {
    return `<div style="display:flex;flex-direction:column;gap:5px;flex:1;margin-top:8px;padding:8px;border-radius:6px;background:#09120E;border:1px solid rgba(34,197,94,.4);font-family:monospace;font-size:9px;color:#4ADE80">
      <div>$ whoami</div>
      <div style="opacity:.75">&gt; ${firstHandle}.sys :: ok</div>
      <div style="height:4px;width:48%;background:#22C55E;border-radius:2px;margin-top:2px"></div>
    </div>`;
  }
  if (tpl.arch === "brutal-zine") {
    return `<div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:6px;flex:1;margin-top:8px">
      <div style="background:${fg};border:2px solid #111;box-shadow:3px 3px 0 #111;border-radius:3px"></div>
      <div style="background:#FF3D7F;border:2px solid #111;box-shadow:3px 3px 0 #111;border-radius:3px"></div>
    </div>`;
  }
  if (tpl.arch === "zen-minimal") {
    return `<div style="display:grid;grid-template-columns:14px 1fr;gap:8px;flex:1;margin-top:8px;align-items:stretch">
      <div style="border-right:1px solid rgba(31,29,26,.22);display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:2px"><span style="width:9px;height:9px;background:${fg};display:block"></span></div>
      <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:6px"><div style="background:rgba(31,29,26,.08)"></div><div style="background:rgba(31,29,26,.16)"></div></div>
    </div>`;
  }
  if (tpl.arch === "polaroid-board") {
    return `<div style="display:flex;gap:8px;justify-content:center;align-items:center;flex:1;margin-top:8px">
      <div style="width:42px;height:48px;background:#FFF;padding:4px 4px 12px;box-shadow:0 4px 10px rgba(0,0,0,.14);transform:rotate(-7deg)"><div style="height:100%;background:#D6CFC7"></div></div>
      <div style="width:42px;height:48px;background:#FFF;padding:4px 4px 12px;box-shadow:0 4px 10px rgba(0,0,0,.14);transform:rotate(5deg)"><div style="height:100%;background:${fg};opacity:.55"></div></div>
    </div>`;
  }
  if (tpl.arch === "cyber-hud") {
    return `<div style="display:grid;grid-template-columns:1.3fr 0.7fr;gap:6px;flex:1;margin-top:8px;padding:6px;border:1px solid rgba(0,240,181,.35);background:#080D18">
      <div style="display:flex;flex-direction:column;gap:4px;justify-content:center"><div style="height:5px;width:72%;background:#00F0B5"></div><div style="height:4px;width:50%;background:#38BDF8;opacity:.6"></div></div>
      <div style="border:1px solid rgba(56,189,248,.45);background:rgba(0,240,181,.08)"></div>
    </div>`;
  }
  if (tpl.arch === "gallery-deck") {
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;flex:1;margin-top:8px">
      <div style="display:flex;flex-direction:column;gap:5px">
        <div style="width:45%;height:6px;border-radius:99px;background:#22c55e;opacity:.8"></div>
        <div style="width:85%;height:10px;border-radius:3px;background:${muted};opacity:.55"></div>
        <div style="width:75%;height:10px;border-radius:3px;background:${fg}"></div>
      </div>
      <div style="position:relative;height:56px">
        <div style="position:absolute;inset:4px 12px;border-radius:8px;background:#EA580C;transform:rotate(-8deg)"></div>
        <div style="position:absolute;inset:4px 12px;border-radius:8px;background:#4F46E5;transform:rotate(7deg);opacity:.85"></div>
      </div>
    </div>`;
  }
  if (tpl.arch === "retro-os") {
    return `<div style="display:flex;flex-direction:column;gap:6px;flex:1;margin-top:8px">
      <div style="height:8px;background:${surf};border:1.5px solid ${pal.text};border-radius:3px"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;flex:1">
        <div style="background:${surf};border:1.5px solid ${pal.text};border-radius:4px;box-shadow:2px 2px 0 ${pal.text}"></div>
        <div style="background:${fg};border:1.5px solid ${pal.text};border-radius:4px;box-shadow:2px 2px 0 ${pal.text}"></div>
      </div>
    </div>`;
  }
  if (tpl.arch === "broadsheet") {
    return `<div style="display:flex;flex-direction:column;gap:5px;flex:1;margin-top:6px">
      <div style="height:12px;border-top:1px solid ${pal.text};border-bottom:2px double ${pal.text}"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;flex:1">
        <div style="border-right:1px solid rgba(0,0,0,.2);background:rgba(0,0,0,.06)"></div>
        <div style="border-right:1px solid rgba(0,0,0,.2);background:rgba(0,0,0,.06)"></div>
        <div style="background:${fg};opacity:.25"></div>
      </div>
    </div>`;
  }
  if (tpl.arch === "liquid-glass") {
    return `<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:6px;flex:1;margin-top:8px;padding:6px;border-radius:8px;background:linear-gradient(135deg,#312E81,#0E7490,#831843)">
      <div style="background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);border-radius:7px"></div>
      <div style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:7px"></div>
    </div>`;
  }
  if (tpl.arch === "bento") {
    return `<div style="display:grid;grid-template-columns:1.4fr 1fr;grid-template-rows:1fr 1fr;gap:6px;flex:1;margin-top:8px">
      <div style="grid-row:span 2;background:${surf};border-radius:8px;border:1px solid rgba(128,128,128,.22)"></div>
      <div style="background:${fg};border-radius:8px"></div>
      <div style="background:${surf};border-radius:8px;border:1px solid rgba(128,128,128,.22)"></div>
    </div>`;
  }
  if (tpl.arch === "sidebar") {
    return `<div style="display:grid;grid-template-columns:38% 1fr;gap:8px;flex:1;margin-top:8px">
      <div style="background:${surf};border-right:2px solid ${fg};border-radius:6px"></div>
      <div style="display:flex;flex-direction:column;gap:5px">
        <div style="flex:1;background:${surf};border-radius:6px"></div>
        <div style="flex:1;background:${surf};border-radius:6px"></div>
      </div>
    </div>`;
  }
  if (tpl.arch === "swiss-index") {
    return `<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
      <div style="height:2px;background:${fg}"></div>
      <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
      <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
      <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
    </div>`;
  }
  if (tpl.arch === "masonry") {
    return `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;flex:1;margin-top:8px">
      <div style="background:${fg};border-radius:7px;height:66px"></div>
      <div style="background:${surf};border-radius:7px;height:44px;border:1px solid rgba(128,128,128,.25)"></div>
      <div style="background:${muted};opacity:.45;border-radius:7px;height:58px"></div>
    </div>`;
  }
  if (tpl.arch === "dual-split") {
    return `<div style="display:grid;grid-template-columns:1fr 1fr;flex:1;margin-top:8px;border-radius:8px;overflow:hidden;border:1px solid rgba(128,128,128,.25)">
      <div style="background:${pal.bg}"></div>
      <div style="background:${fg}"></div>
    </div>`;
  }
  // editorial portrait
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:8px">
    <div style="width:42px;height:42px;border-radius:11px;background:${surf};border:1px solid ${fg}"></div>
    <div style="width:52%;height:8px;border-radius:99px;background:${fg};opacity:.8"></div>
  </div>`;
}
