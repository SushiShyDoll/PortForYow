import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  isAllowedUploadImageFile,
  sanitizeCssColor,
  sanitizeCssValue,
  sanitizeDomId,
  sanitizeHref,
  sanitizeImageUrl,
} from "@/domain/security/sanitizers";
import { renderSectionContent } from "@/engines/canvas/sectionRenderer";
import { serializeOverrideRules } from "@/engines/canvas/overrideEngine";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { createSection } from "@/features/editor/sectionFactory";
import { useEditorStore } from "@/stores/editorStore";

describe("Workstream B — Security Sanitizers & XSS/CSS/SVG Defense", () => {
  it("blocks XSS attribute breakout and unsafe schemes in sanitizeImageUrl", () => {
    expect(sanitizeImageUrl('https://example.com/a.png" onerror="alert(1)')).toBe("");
    expect(sanitizeImageUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeImageUrl("data:text/html,<script>alert(1)</script>")).toBe("");
    expect(sanitizeImageUrl("data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==")).toBe("");

    expect(sanitizeImageUrl("https://images.unsplash.com/photo-123")).toBe(
      "https://images.unsplash.com/photo-123"
    );
    expect(sanitizeImageUrl("/assets/Meyu/Meyu_welcome.webp")).toBe(
      "/assets/Meyu/Meyu_welcome.webp"
    );
    expect(sanitizeImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(
      "data:image/png;base64,iVBORw0KGgo="
    );
  });

  it("blocks javascript:, data:, and protocol-relative URLs in sanitizeHref", () => {
    expect(sanitizeHref("javascript:alert(1)")).toBe("#");
    expect(sanitizeHref("JAVASCRIPT:alert(1)")).toBe("#");
    expect(sanitizeHref("data:text/html,<script>alert(1)</script>")).toBe("#");
    expect(sanitizeHref("//evil.example/phish")).toBe("#");
    expect(sanitizeHref("https://github.com/SushiShyDoll")).toBe("https://github.com/SushiShyDoll");
    expect(sanitizeHref("mailto:hello@portforyow.com")).toBe("mailto:hello@portforyow.com");
    expect(sanitizeHref("#pf-contact")).toBe("#pf-contact");
  });

  it("blocks </style> breakout and CSS injection in sanitizeCssValue & sanitizeCssColor", () => {
    expect(sanitizeCssValue("#111111}</style><script>alert(1)</script>")).toBe("");
    expect(sanitizeCssValue("red; background: url(javascript:alert(1))")).toBe("");
    expect(sanitizeCssValue("expression(alert(1))")).toBe("");
    expect(sanitizeCssColor("#4E7276")).toBe("#4E7276");
    expect(sanitizeCssColor("linear-gradient(135deg, #4E7276 0%, #9AB8C9 100%)")).toBe(
      "linear-gradient(135deg, #4E7276 0%, #9AB8C9 100%)"
    );
    expect(sanitizeCssColor("red}</style><script>x</script>", "#111111")).toBe("#111111");
  });

  it("blocks raw SVG user uploads while allowing safe raster formats", () => {
    expect(isAllowedUploadImageFile("image/svg+xml", "icon.svg")).toBe(false);
    expect(isAllowedUploadImageFile("image/png", "evil.svg")).toBe(false);
    expect(isAllowedUploadImageFile("text/html", "x.html")).toBe(false);
    expect(isAllowedUploadImageFile("image/png", "photo.png")).toBe(true);
    expect(isAllowedUploadImageFile("image/jpeg", "photo.jpg")).toBe(true);
    expect(isAllowedUploadImageFile("image/webp", "photo.webp")).toBe(true);
    expect(isAllowedUploadImageFile("image/avif", "photo.avif")).toBe(true);
    expect(isAllowedUploadImageFile("image/gif", "anim.gif")).toBe(true);
  });

  it("sanitizes DOM IDs and escapes HTML entities", () => {
    expect(sanitizeDomId('sec_1" onclick="alert(1)')).toBe("sec_1_onclick_alert_1_");
    expect(escapeHtml('<script>"test"</script>')).toBe("&lt;script&gt;&quot;test&quot;&lt;/script&gt;");
  });

  it("prevents stored XSS in sectionRenderer for malicious portrait, link, and section ID", () => {
    const evilSec = createSection("zen-hero", {
      portrait: 'https://x.com/a.jpg" onerror="alert(1)',
      name: '<img src=x onerror=alert(1)>',
    });
    evilSec.id = 'sec_evil" onmouseover="alert(1)';
    const evilNav = createSection("navbar", {
      navItems: [{ label: "Click", href: "javascript:alert(1)" }],
    });

    const theme = useEditorStore.getState().theme;
    const htmlZen = renderSectionContent(evilSec, { isEdit: false, theme, sections: [evilSec] });
    const htmlNav = renderSectionContent(evilNav, { isEdit: false, theme, sections: [evilNav] });

    expect(htmlZen).not.toContain('onerror="alert(1)');
    expect(htmlZen).not.toContain('onmouseover="alert(1)');
    expect(htmlNav).not.toContain("javascript:alert");
  });

  it("prevents </style> breakout in override serialization and standalone export", () => {
    const css = serializeOverrideRules({
      'el_1"]{}</style><script>alert(1)</script>': {
        color: 'red}</style><script>alert(1)</script>',
        bg: 'blue; background: url(javascript:alert(1))',
      },
    });
    expect(css).not.toContain("</style>");
    expect(css).not.toContain("<script>");

    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const s = useEditorStore.getState();
    const exported = buildStandaloneHtml({
      mode: s.mode,
      title: "</title><script>alert(1)</script>",
      handle: s.handle,
      paletteKey: s.paletteKey,
      theme: {
        ...s.theme,
        bg: "#111111}</style><script>alert(1)</script>",
      },
      sidebarData: s.sidebarData,
      sections: s.sections,
      freeElements: s.freeElements,
      elementOverrides: s.elementOverrides,
      richTextMap: s.richTextMap,
      inlineTextMap: s.inlineTextMap,
      groups: s.groups,
      surprisePrefs: s.surprisePrefs,
    });
    expect(exported).not.toContain("<script>alert(1)</script>");
  });
});
