import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 3.4 — Split studio.css into portfolio-runtime.css & studio-chrome.css", () => {
  it("keeps portable portfolio runtime rules cleanly separated from Studio editor chrome", () => {
    const runtimeCss = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/portfolio-runtime.css"),
      "utf8"
    );
    const chromeCss = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/studio-chrome.css"),
      "utf8"
    );
    const studioEntryCss = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/studio.css"),
      "utf8"
    );

    // Entry barrel composes both files in deterministic cascade order
    expect(studioEntryCss).toContain('@import "./portfolio-runtime.css"');
    expect(studioEntryCss).toContain('@import "./studio-chrome.css"');

    // Portable portfolio runtime styles MUST live in portfolio-runtime.css
    expect(runtimeCss).toContain(".pf-canvas");
    expect(runtimeCss).toContain(".zen-portrait-frame");
    expect(runtimeCss).toContain(".free-el");
    expect(runtimeCss).toContain(".pf-app-icon-link");
    expect(runtimeCss).toContain(".pf-split-row");
    expect(runtimeCss).toContain("@keyframes");

    // Editor-only Studio chrome styles MUST live strictly in studio-chrome.css
    expect(runtimeCss).not.toContain(".left-panel");
    expect(runtimeCss).not.toContain(".right-panel-meyu");
    expect(runtimeCss).not.toContain(".meyu-compact-btn");
    expect(runtimeCss).not.toContain(".selection-float-bar");

    expect(chromeCss).toContain(".topbar");
    expect(chromeCss).toContain(".left-panel");
    expect(chromeCss).toContain(".right-panel-meyu");
    expect(chromeCss).toContain(".meyu-compact-btn");
    expect(chromeCss).toContain(".selection-float-bar");

    // Standalone exporter builds valid HTML without editor chrome
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const html = buildStandaloneHtml(useEditorStore.getState().serializeSnapshot());
    expect(html).toContain(".pf-canvas");
    expect(html).not.toContain(".meyu-chat-panel");
    expect(html).not.toContain(".right-inspector");
  });
});
