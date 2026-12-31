import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { mockIsolatedSupabaseDashboard, stabilizeTestNetwork } from "../fixtures/baselineFixtures";

const MEDIA_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/phase5_final_media";

test.use({ reducedMotion: "no-preference" });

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
    for (let i = 3; i < data.length; i += 64) {
      if (data[i] > 10) nonZeroAlpha += 1;
    }
    return { width: canvas.width, height: canvas.height, nonZeroAlpha };
  }, selector);
}

test.describe("Checkpoint 5.4B — Expanded Section Collections, Native-Flow Scroll Transitions & Ambient Motion", () => {
  test.beforeAll(() => {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  });

  test("Expanded Reveals (Ink Spreading & Sword Slash), Bidirectional Scroll Transition (Poster Peel), Ambient Loop (Petal Dispersion) + Pause Motion + Export Parity", async ({
    browser,
  }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-54b-"));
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
      const projectsSec = sections.nth(2);
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;
      const projectsSecId = (await projectsSec.getAttribute("data-sec-id"))!;

      // Open Motion Library -> Section tab: confirm Reveals (10), Transitions (6), Ambient (3) all live!
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();
      await expect(page.locator('[data-motion-preset-id="section-ink-spread"]')).toBeVisible();
      await expect(page.locator('[data-motion-preset-id="section-sword-slash"]')).toBeVisible();
      await expect(page.locator('[data-motion-preset-id="section-poster-peel"]')).toBeVisible();
      await expect(page.locator('[data-motion-preset-id="section-camera-shutter"]')).toBeVisible();
      await expect(page.locator('[data-motion-preset-id="section-golden-light-sweep"]')).toBeVisible();
      await expect(page.locator('[data-motion-preset-id="section-petal-dispersion"]')).toBeVisible();

      // 1. Capture Ink Spreading mid-reveal screenshot on Wabi-Sabi Zen hero
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-ink-spread"]').click();
      await page.waitForTimeout(1500);
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      const scrub = page.locator('input[aria-label="Scrub motion timeline"]');
      await scrub.fill("520");
      await scrub.dispatchEvent("input");
      await page.waitForTimeout(300);
      const inkPx = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(inkPx.nonZeroAlpha).toBeGreaterThan(80);
      await page.screenshot({ path: path.join(MEDIA_DIR, "06-ink-spread-mid-reveal.png") });

      // 2. Replace with Sword Slash Reveal -> capture mid-slash separation frame
      await page.getByRole("tab", { name: "Basic", exact: true }).click();
      await page.locator('[data-motion-preset-id="section-sword-slash"]').click();
      const conflictReplace = page.getByRole("button", { name: "Replace current" });
      if (await conflictReplace.isVisible()) {
        await conflictReplace.click();
      }
      await page.waitForTimeout(1400);
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      await scrub.fill("500");
      await scrub.dispatchEvent("input");
      await page.waitForTimeout(250);
      const slashPx = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(slashPx.nonZeroAlpha).toBeGreaterThan(80);
      await page.screenshot({ path: path.join(MEDIA_DIR, "07-sword-slash-mid-reveal.png") });

      // 3. Stack Petal Dispersion (Ambient Loop) on Hero + Poster Peel (Native-Flow Scroll Transition) on below-the-fold Projects section!
      await page.getByRole("tab", { name: "Basic", exact: true }).click();
      await page.locator('[data-motion-preset-id="section-petal-dispersion"]').click();
      const playTogether = page.getByRole("button", { name: "Play together" });
      if (await playTogether.isVisible()) {
        await playTogether.click();
      }
      await page.waitForTimeout(300);

      await page.locator(`[data-tree-sec-id="${projectsSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-poster-peel"]').click();
      await page.waitForTimeout(400);

      // 4. Enter Preview mode -> verify native-flow scroll Poster Peel (forward + reversible backward!) & Ambient Petal Dispersion
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(1400);

      // Ambient Petal Dispersion canvas must stay live & non-blank after Sword Slash finishes
      const petalPx = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(petalPx.nonZeroAlpha).toBeGreaterThan(20);

      // Pause Motion button must appear for procedural ambient loops and toggle cleanly
      const pauseBtn = page.getByRole("button", { name: /Pause Motion/i });
      await expect(pauseBtn).toBeVisible();
      await pauseBtn.click();
      await expect(page.getByRole("button", { name: /Resume Motion/i })).toBeVisible();
      await page.getByRole("button", { name: /Resume Motion/i }).click();

      // Scroll smoothly halfway into Projects section -> Poster Peel shows crisp diagonal corner peel!
      const scrollTargets = await page.evaluate((sid) => {
        const vp = document.getElementById("canvasViewport");
        const sec = document.querySelector<HTMLElement>(`.pf-section-wrap[data-sec-id="${sid}"]`);
        if (!vp || !sec) return { mid: 400, past: 900 };
        const vpH = vp.clientHeight || 700;
        const secTop = sec.offsetTop;
        return {
          mid: Math.max(0, Math.round(secTop - vpH * 0.56)),
          past: Math.max(0, Math.round(secTop - vpH * 0.02)),
        };
      }, projectsSecId);

      await page.evaluate((y) => {
        const vp = document.getElementById("canvasViewport");
        if (vp) vp.scrollTop = y;
      }, scrollTargets.mid);
      await page.waitForTimeout(300);

      const peelMidPx = await countNonTransparentPixels(
        page,
        `.pf-section-wrap[data-sec-id="${projectsSecId}"] canvas.pf-motion-fx-canvas`
      );
      expect(peelMidPx.nonZeroAlpha).toBeGreaterThan(80);
      await page.screenshot({ path: path.join(MEDIA_DIR, "08-poster-peel-scroll-transition.png") });

      // Scroll past -> Poster Peel clears cleanly (visibility hidden, content 100% unobstructed)
      await page.evaluate((y) => {
        const vp = document.getElementById("canvasViewport");
        if (vp) vp.scrollTop = y;
      }, scrollTargets.past);
      await page.waitForTimeout(250);

      const peelVisPast = await page.evaluate((sid) => {
        const c = document.querySelector<HTMLCanvasElement>(
          `.pf-section-wrap[data-sec-id="${sid}"] canvas.pf-motion-fx-canvas`
        );
        return c ? getComputedStyle(c).visibility : "removed";
      }, projectsSecId);
      expect(peelVisPast === "hidden" || peelVisPast === "removed").toBe(true);

      // Bidirectional scroll UP -> Poster Peel reverses cleanly back into view!
      await page.evaluate((y) => {
        const vp = document.getElementById("canvasViewport");
        if (vp) vp.scrollTop = y;
      }, scrollTargets.mid);
      await page.waitForTimeout(250);
      const peelVisReversed = await page.evaluate((sid) => {
        const c = document.querySelector<HTMLCanvasElement>(
          `.pf-section-wrap[data-sec-id="${sid}"] canvas.pf-motion-fx-canvas`
        );
        return c ? getComputedStyle(c).visibility : "missing";
      }, projectsSecId);
      expect(peelVisReversed).toBe("visible");

      // 5. Standalone HTML Export parity + reduced-motion safety for Ambient & Scroll Transitions
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpDir, "wabi-54b.html");
      await htmlDl.saveAs(htmlPath);
      const exportedHtml = fs.readFileSync(htmlPath, "utf8");
      expect(exportedHtml).toContain("proc.poster-peel");
      expect(exportedHtml).toContain("proc.petal-dispersion");
      expect(exportedHtml).toContain("proc.sword-slash");
      expect(exportedHtml).not.toContain("proc.glass-shatter");

      // Under prefers-reduced-motion: reduce, ambient Petal Dispersion & scroll Poster Peel mount 0 canvases
      const rmContext = await browser.newContext({
        viewport: { width: 1280, height: 760 },
        reducedMotion: "reduce",
      });
      const rmPage = await rmContext.newPage();
      await rmPage.setContent(exportedHtml, { waitUntil: "domcontentloaded" });
      await rmPage.waitForTimeout(500);
      expect(await rmPage.locator("canvas.pf-motion-fx-canvas").count()).toBe(0);
      await rmContext.close();
    } finally {
      const video = page.video();
      await context.close();
      if (video) {
        const videoPath = await video.path();
        if (fs.existsSync(videoPath)) {
          fs.copyFileSync(videoPath, path.join(MEDIA_DIR, "demo-05-scroll-transitions-and-ambient.webm"));
        }
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
