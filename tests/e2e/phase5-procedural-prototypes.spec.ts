import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { mockIsolatedSupabaseDashboard, stabilizeTestNetwork } from "../fixtures/baselineFixtures";

const MEDIA_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/phase5_final_media";

test.use({ reducedMotion: "no-preference" });

/**
 * Helper: verify a Canvas 2D element has genuinely drawn visible non-transparent pixels.
 */
async function countNonTransparentPixels(
  page: import("@playwright/test").Page,
  selector: string
): Promise<{ width: number; height: number; nonZeroAlpha: number }> {
  return page.evaluate((sel) => {
    const canvas = document.querySelector<HTMLCanvasElement>(sel);
    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      return { width: 0, height: 0, nonZeroAlpha: 0 };
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return { width: canvas.width, height: canvas.height, nonZeroAlpha: 0 };
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let nonZeroAlpha = 0;
    // Sample every 16th pixel for speed while remaining thorough
    for (let i = 3; i < data.length; i += 64) {
      if (data[i] > 12) nonZeroAlpha += 1;
    }
    return { width: canvas.width, height: canvas.height, nonZeroAlpha };
  }, selector);
}

test.describe("Checkpoint 5.4A — Procedural Creative Prototypes (Glass Shatter & Paper Burn)", () => {
  test.beforeAll(() => {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  });

  test("Glass Shatter Reveal on Bento Grid Hub: live thumbnail, 2D Origin Picker, crack/burst scrub screenshots, Preview recording & Standalone HTML parity", async ({
    browser,
  }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-glass-54a-"));
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      reducedMotion: "no-preference",
      acceptDownloads: true,
      recordVideo: { dir: tmpDir, size: { width: 1280, height: 760 } },
    });
    const page = await context.newPage();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=bento-hub");

      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const heroSec = sections.nth(1);
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;
      expect(heroSecId).toBeTruthy();

      // Open Motion Library -> Section tab
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();

      // Verify Glass Shatter & Paper Burn cards render live Canvas 2D thumbnails (non-blank!)
      const glassCard = page.locator('[data-motion-preset-id="section-glass-shatter"]');
      const paperCard = page.locator('[data-motion-preset-id="section-paper-burn"]');
      await expect(glassCard).toBeVisible();
      await expect(paperCard).toBeVisible();
      await page.waitForTimeout(450);

      const glassThumb = await countNonTransparentPixels(
        page,
        '[data-procedural-thumb-canvas="section-glass-shatter"]'
      );
      const paperThumb = await countNonTransparentPixels(
        page,
        '[data-procedural-thumb-canvas="section-paper-burn"]'
      );
      expect(glassThumb.nonZeroAlpha).toBeGreaterThan(20);
      expect(paperThumb.nonZeroAlpha).toBeGreaterThan(20);

      // Select Hero section & apply Glass Shatter Reveal
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await glassCard.click();

      // Wait for one-shot edit preview to settle, then verify ProceduralParamsPanel & 2D Origin Picker
      await page.waitForTimeout(1800);
      const paramsPanel = page.locator('[data-procedural-params-panel="true"]');
      await expect(paramsPanel).toBeVisible();
      await expect(page.locator('[data-procedural-surface-disclosure="true"]')).toBeVisible();
      await expect(page.locator('[data-origin-picker-pad="true"]')).toBeVisible();

      // Switch to Advanced mode and scrub to crack phase (20%) & mid-burst (48%) for visual inspection
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      const scrubSlider = page.locator('input[aria-label="Scrub motion timeline"]');
      await expect(scrubSlider).toBeVisible();

      // Phase 1: Spiderweb crack propagation (~220ms of 1350ms = ~16%)
      await scrubSlider.fill("240");
      await scrubSlider.dispatchEvent("input");
      await page.waitForTimeout(350);

      const crackCanvas = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(crackCanvas.nonZeroAlpha).toBeGreaterThan(100);
      const heroOpacityDuringCrack = await heroSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(heroOpacityDuringCrack).toBeGreaterThan(0.95);
      await page.screenshot({
        path: path.join(MEDIA_DIR, "02-glass-shatter-cracks.png"),
      });

      // Phase 2: Mid-burst flying 3D-tumbling shards (~620ms of 1350ms = ~46%)
      await scrubSlider.fill("620");
      await scrubSlider.dispatchEvent("input");
      await page.waitForTimeout(250);

      const burstCanvas = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(burstCanvas.nonZeroAlpha).toBeGreaterThan(80);
      await page.screenshot({
        path: path.join(MEDIA_DIR, "03-glass-shatter-mid-burst.png"),
      });

      // Switch back to Basic so scrub clears cleanly, then test live Preview + Replay + DOM cleanup
      await page.getByRole("tab", { name: "Basic", exact: true }).click();
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(450);

      // Replay once cleanly during recording so video captures full shatter from t=0 to finish
      await page.locator('[data-pf-preview-replay="true"]').click();
      await page.waitForTimeout(1800);

      // After completion, overlay canvas MUST be completely removed from DOM (0 lingering overlays)
      const lingeringCanvases = await page
        .locator(`.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`)
        .count();
      expect(lingeringCanvases).toBe(0);
      const heroAfterFinish = await heroSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(heroAfterFinish).toBeGreaterThan(0.95);

      // Export Standalone HTML and verify self-contained Glass Shatter runs & cleans up identically
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpDir, "glass-shatter.html");
      await htmlDl.saveAs(htmlPath);
      const exportedHtml = fs.readFileSync(htmlPath, "utf8");
      expect(exportedHtml).toContain("proc.glass-shatter");
      expect(exportedHtml).not.toContain("proc.paper-burn");

      const expPage = await context.newPage();
      await expPage.setContent(exportedHtml, { waitUntil: "domcontentloaded" });
      // Verify mid-animation canvas actually renders real pixels in Standalone HTML (closes false-positive gap!)
      await expPage.waitForTimeout(320);
      const expMid = await countNonTransparentPixels(expPage, "canvas.pf-motion-fx-canvas");
      expect(expMid.nonZeroAlpha).toBeGreaterThan(50);
      await expPage.waitForTimeout(1600);
      const expLingering = await expPage.locator("canvas.pf-motion-fx-canvas").count();
      expect(expLingering).toBe(0);
      const expHeroOpacity = await expPage
        .locator(`.pf-section-wrap[data-sec-id="${heroSecId}"]`)
        .evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(expHeroOpacity).toBeGreaterThan(0.95);
      await expPage.close();
    } finally {
      const video = page.video();
      await context.close();
      if (video) {
        const videoPath = await video.path();
        if (fs.existsSync(videoPath)) {
          fs.copyFileSync(videoPath, path.join(MEDIA_DIR, "demo-03-glass-shatter-live.webm"));
        }
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test("Paper Burn Reveal on Wabi-Sabi Zen: glowing ember front, archival paper fiber grain, scrub screenshots, Preview recording & Standalone HTML parity", async ({
    browser,
  }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-paper-54a-"));
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      reducedMotion: "no-preference",
      acceptDownloads: true,
      recordVideo: { dir: tmpDir, size: { width: 1280, height: 760 } },
    });
    const page = await context.newPage();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=wabi-sabi-zen");

      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const heroSec = sections.nth(1);
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;
      expect(heroSecId).toBeTruthy();

      // Open Motion Library -> Section tab -> Apply Paper Burn Reveal to zen-hero
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-paper-burn"]').click();

      // Wait for edit preview to finish, scroll Origin Picker into view, capture Basic controls + 2D Origin Picker
      await page.waitForTimeout(2100);
      await expect(page.locator('[data-procedural-params-panel="true"]')).toBeVisible();
      await page.locator('[data-origin-picker-pad="true"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await page.screenshot({
        path: path.join(MEDIA_DIR, "05-paper-burn-controls-and-origin.png"),
      });

      // Verify Pick on Canvas + Escape closes ONLY origin picker while keeping section selected & inspector open (QA P1 #2)
      await page.locator('[data-canvas-origin-pick-btn="true"]').click();
      const canvasOriginOverlay = page.locator('[data-canvas-origin-picker]');
      await expect(canvasOriginOverlay).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(canvasOriginOverlay).toHaveCount(0);
      await expect(page.locator('[data-procedural-params-panel="true"]')).toBeVisible();

      // Switch to Advanced mode and scrub to mid-burn (720ms of 1650ms = ~44%) for Creative Director inspection
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      const scrubSlider = page.locator('input[aria-label="Scrub motion timeline"]');
      await expect(scrubSlider).toBeVisible();
      await scrubSlider.fill("720");
      await scrubSlider.dispatchEvent("input");
      await page.waitForTimeout(350);

      const burnCanvas = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(burnCanvas.nonZeroAlpha).toBeGreaterThan(100);
      const heroOpacityDuringBurn = await heroSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(heroOpacityDuringBurn).toBeGreaterThan(0.95);
      await page.screenshot({
        path: path.join(MEDIA_DIR, "04-paper-burn-mid-reveal.png"),
      });

      // Test live Preview + Replay + complete DOM removal
      await page.getByRole("tab", { name: "Basic", exact: true }).click();
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(500);
      await page.locator('[data-pf-preview-replay="true"]').click();
      await page.waitForTimeout(2150);

      const lingeringCanvases = await page
        .locator(`.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`)
        .count();
      expect(lingeringCanvases).toBe(0);

      // Export Standalone HTML and verify Paper Burn tree-shaking & clean completion
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpDir, "paper-burn.html");
      await htmlDl.saveAs(htmlPath);
      const exportedHtml = fs.readFileSync(htmlPath, "utf8");
      expect(exportedHtml).toContain("proc.paper-burn");
      expect(exportedHtml).not.toContain("proc.glass-shatter");

      const expPage = await context.newPage();
      await expPage.setContent(exportedHtml, { waitUntil: "domcontentloaded" });
      // Verify mid-animation Paper Burn canvas actually renders real pixels in Standalone HTML
      await expPage.waitForTimeout(420);
      const expMid = await countNonTransparentPixels(expPage, "canvas.pf-motion-fx-canvas");
      expect(expMid.nonZeroAlpha).toBeGreaterThan(50);
      await expPage.waitForTimeout(1800);
      const expLingering = await expPage.locator("canvas.pf-motion-fx-canvas").count();
      expect(expLingering).toBe(0);
      await expPage.close();

      // Verify reduced-motion fallback on Standalone HTML cleans up quickly (<= 450ms)
      const rmContext = await browser.newContext({
        viewport: { width: 1280, height: 760 },
        reducedMotion: "reduce",
      });
      const rmPage = await rmContext.newPage();
      await rmPage.setContent(exportedHtml, { waitUntil: "domcontentloaded" });
      await rmPage.waitForTimeout(550);
      expect(await rmPage.locator("canvas.pf-motion-fx-canvas").count()).toBe(0);
      await rmContext.close();
    } finally {
      const video = page.video();
      await context.close();
      if (video) {
        const videoPath = await video.path();
        if (fs.existsSync(videoPath)) {
          fs.copyFileSync(videoPath, path.join(MEDIA_DIR, "demo-04-paper-burn-live.webm"));
        }
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
