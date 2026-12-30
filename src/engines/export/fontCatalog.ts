import { getResolvedFonts } from "@/features/editor/themeUtils";
import type { EditorDocumentSnapshot } from "@/types/editor";

export interface FontCatalogEntry {
  family: string;
  googleSpec: string;
  license: "SIL OFL 1.1" | "Apache-2.0";
  copyright: string;
}

export const PORTFORYOW_FONT_CATALOG: Readonly<Record<string, FontCatalogEntry>> = {
  "Bebas Neue": {
    family: "Bebas Neue",
    googleSpec: "Bebas+Neue",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Ryoichi Tsunekawa (Dharma Type)",
  },
  "Bricolage Grotesque": {
    family: "Bricolage Grotesque",
    googleSpec: "Bricolage+Grotesque:wght@400;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Mathieu Triay",
  },
  Caveat: {
    family: "Caveat",
    googleSpec: "Caveat:wght@500;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Impallari Type",
  },
  "Cormorant Garamond": {
    family: "Cormorant Garamond",
    googleSpec: "Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Christian Thalmann (Catharsis Fonts)",
  },
  "DM Sans": {
    family: "DM Sans",
    googleSpec: "DM+Sans:ital,wght@0,400;0,500;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Colophon Foundry",
  },
  "DM Serif Display": {
    family: "DM Serif Display",
    googleSpec: "DM+Serif+Display:ital@0;1",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Colophon Foundry",
  },
  "Dancing Script": {
    family: "Dancing Script",
    googleSpec: "Dancing+Script:wght@500;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Impallari Type",
  },
  "Fira Code": {
    family: "Fira Code",
    googleSpec: "Fira+Code:wght@400;600;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Nikita Prokopov",
  },
  Fraunces: {
    family: "Fraunces",
    googleSpec: "Fraunces:ital,wght@0,400;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Undercase Type",
  },
  "IBM Plex Mono": {
    family: "IBM Plex Mono",
    googleSpec: "IBM+Plex+Mono:wght@400;600;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) IBM Corp.",
  },
  "Instrument Serif": {
    family: "Instrument Serif",
    googleSpec: "Instrument+Serif:ital@0;1",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Instrument",
  },
  Inter: {
    family: "Inter",
    googleSpec: "Inter:wght@300;400;500;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Rasmus Andersson",
  },
  "JetBrains Mono": {
    family: "JetBrains Mono",
    googleSpec: "JetBrains+Mono:wght@400;500;600;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) JetBrains s.r.o.",
  },
  Lora: {
    family: "Lora",
    googleSpec: "Lora:ital,wght@0,400;0,600;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Cyreal",
  },
  Manrope: {
    family: "Manrope",
    googleSpec: "Manrope:wght@400;500;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Mikhail Sharanda",
  },
  Merriweather: {
    family: "Merriweather",
    googleSpec: "Merriweather:ital,wght@0,400;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Sorkin Type",
  },
  Montserrat: {
    family: "Montserrat",
    googleSpec: "Montserrat:wght@300;400;500;600;700;800;900",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Julieta Ulanovsky",
  },
  Oswald: {
    family: "Oswald",
    googleSpec: "Oswald:wght@400;500;600;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Vernon Adams",
  },
  Outfit: {
    family: "Outfit",
    googleSpec: "Outfit:wght@400;500;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Rodrigo Fuenzalida",
  },
  Pacifico: {
    family: "Pacifico",
    googleSpec: "Pacifico",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Vernon Adams",
  },
  "Playfair Display": {
    family: "Playfair Display",
    googleSpec: "Playfair+Display:ital,wght@0,400;0,600;0,700;1,400",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Claus Eggers Sorensen",
  },
  "Plus Jakarta Sans": {
    family: "Plus Jakarta Sans",
    googleSpec: "Plus+Jakarta+Sans:wght@400;500;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Tokotype",
  },
  Poppins: {
    family: "Poppins",
    googleSpec: "Poppins:wght@300;400;500;600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Indian Type Foundry",
  },
  Righteous: {
    family: "Righteous",
    googleSpec: "Righteous",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Astigmatic",
  },
  "Space Grotesk": {
    family: "Space Grotesk",
    googleSpec: "Space+Grotesk:wght@400;500;600;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Florian Karsten",
  },
  "Space Mono": {
    family: "Space Mono",
    googleSpec: "Space+Mono:wght@400;700",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Colophon Foundry",
  },
  Syne: {
    family: "Syne",
    googleSpec: "Syne:wght@600;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Bonjour Monde",
  },
  Unbounded: {
    family: "Unbounded",
    googleSpec: "Unbounded:wght@500;700;800",
    license: "SIL OFL 1.1",
    copyright: "Copyright (c) Studio Koto & NaN",
  },
};

const LOWER_TO_CANONICAL = new Map<string, FontCatalogEntry>(
  Object.values(PORTFORYOW_FONT_CATALOG).map((entry) => [entry.family.toLowerCase(), entry])
);

function extractCatalogFamiliesFromCssStack(stack: string | undefined, out: Set<string>): void {
  if (!stack) return;
  for (const part of stack.split(",")) {
    const clean = part.trim().replace(/^["']|["']$/g, "").toLowerCase();
    const match = LOWER_TO_CANONICAL.get(clean);
    if (match) out.add(match.family);
  }
}

/**
 * Collects ONLY the Google Font families actually referenced by the portfolio's
 * theme preset, custom heading/body fonts, and desktop/mobile element overrides.
 */
export function collectUsedFontFamilies(snapshot: EditorDocumentSnapshot): FontCatalogEntry[] {
  const used = new Set<string>();
  const resolved = getResolvedFonts(snapshot.theme);
  extractCatalogFamiliesFromCssStack(resolved.body, used);
  extractCatalogFamiliesFromCssStack(resolved.heading, used);
  extractCatalogFamiliesFromCssStack(resolved.serif, used);
  extractCatalogFamiliesFromCssStack(snapshot.theme.headingFont, used);
  extractCatalogFamiliesFromCssStack(snapshot.theme.bodyFont, used);

  for (const map of [snapshot.elementOverrides?.desktop, snapshot.elementOverrides?.mobile]) {
    if (!map) continue;
    for (const ov of Object.values(map)) {
      extractCatalogFamiliesFromCssStack(ov?.fontFamily, used);
    }
  }

  // Fallback to Inter if a custom stack only specified system fonts
  if (used.size === 0) {
    used.add("Inter");
  }

  return Array.from(used)
    .sort()
    .map((name) => PORTFORYOW_FONT_CATALOG[name])
    .filter((e): e is FontCatalogEntry => Boolean(e));
}

export function buildFilteredGoogleFontsUrl(entries: FontCatalogEntry[]): string {
  if (entries.length === 0) return "";
  const qs = entries.map((e) => `family=${e.googleSpec}`).join("&");
  return `https://fonts.googleapis.com/css2?${qs}&display=swap`;
}

export function buildFontLicenseNotice(
  entries: FontCatalogEntry[],
  packagedOffline: boolean
): string {
  const lines: string[] = [
    "PortForYow Export — Font & Asset License Notices",
    "================================================",
    "",
    packagedOffline
      ? "Packaged Fonts (bundled under ./assets/fonts/ for offline use):"
      : "Referenced Fonts (loaded via Google Fonts stylesheet when online; system fallbacks used offline):",
    "",
  ];
  for (const e of entries) {
    lines.push(`- ${e.family}`);
    lines.push(`  License: ${e.license}`);
    lines.push(`  Attribution: ${e.copyright}`);
  }
  lines.push("");
  lines.push(
    "SIL Open Font License 1.1 full text: https://openfontlicense.org/open-font-license-official-text/"
  );
  lines.push("Apache License 2.0 full text: https://www.apache.org/licenses/LICENSE-2.0");
  return lines.join("\n");
}

export interface OfflineFontBundle {
  fontFaceCss: string;
  files: Record<string, Uint8Array>;
  packagedOffline: boolean;
  warnings: string[];
}

/**
 * Attempts to fetch the filtered Google Fonts CSS2 stylesheet and referenced WOFF2 binaries
 * so exported ZIP archives render the exact licensed typography completely offline.
 * Never fails silently: returns explicit warnings if font files could not be fetched.
 */
export async function fetchOfflineFontsForZip(
  entries: FontCatalogEntry[],
  fetchImpl: typeof fetch = fetch
): Promise<OfflineFontBundle> {
  const cssUrl = buildFilteredGoogleFontsUrl(entries);
  if (!cssUrl) {
    return { fontFaceCss: "", files: {}, packagedOffline: false, warnings: [] };
  }

  try {
    const cssRes = await fetchImpl(cssUrl);
    if (!cssRes.ok) {
      return {
        fontFaceCss: "",
        files: {},
        packagedOffline: false,
        warnings: [
          `Could not download offline font stylesheet (HTTP ${cssRes.status}); exported ZIP will use system font fallbacks when offline.`,
        ],
      };
    }

    const rawCss = await cssRes.text();
    const urlRegex = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g;
    const remoteUrls = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = urlRegex.exec(rawCss)) !== null) {
      remoteUrls.add(m[1].replace(/^["']|["']$/g, ""));
    }

    if (remoteUrls.size === 0) {
      return {
        fontFaceCss: "",
        files: {},
        packagedOffline: false,
        warnings: [
          "Font stylesheet contained no downloadable font binaries; system fallbacks will apply offline.",
        ],
      };
    }

    const files: Record<string, Uint8Array> = {};
    const urlToLocal = new Map<string, string>();
    let idx = 0;
    let failedCount = 0;

    for (const remoteUrl of remoteUrls) {
      try {
        const res = await fetchImpl(remoteUrl);
        if (!res.ok) {
          failedCount++;
          continue;
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.byteLength === 0) {
          failedCount++;
          continue;
        }
        const extMatch = remoteUrl.match(/\.(woff2|woff|ttf|otf)(?:$|\?)/i);
        const ext = extMatch ? extMatch[1].toLowerCase() : "woff2";
        const filename = `font-${++idx}.${ext}`;
        const zipPath = `assets/fonts/${filename}`;
        files[zipPath] = bytes;
        urlToLocal.set(remoteUrl, `./assets/fonts/${filename}`);
      } catch {
        failedCount++;
      }
    }

    if (Object.keys(files).length === 0) {
      return {
        fontFaceCss: "",
        files: {},
        packagedOffline: false,
        warnings: [
          "Offline font binary download failed; exported ZIP will use system font fallbacks offline.",
        ],
      };
    }

    const rewrittenCss = rawCss.replace(urlRegex, (full, captured) => {
      const clean = String(captured).replace(/^["']|["']$/g, "");
      const local = urlToLocal.get(clean);
      return local ? `url(${local})` : full;
    });

    const warnings =
      failedCount > 0
        ? [`${failedCount} font subset file(s) could not be fetched for offline bundling.`]
        : [];

    return {
      fontFaceCss: rewrittenCss,
      files,
      packagedOffline: true,
      warnings,
    };
  } catch {
    return {
      fontFaceCss: "",
      files: {},
      packagedOffline: false,
      warnings: [
        "Offline font packaging was unavailable in this environment; exported ZIP will fall back to system fonts when offline.",
      ],
    };
  }
}
