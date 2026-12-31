import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import {
  mockIsolatedSupabaseDashboard,
  stabilizeTestNetwork,
} from "../fixtures/baselineFixtures";

test.describe("Checkpoint 5.1 — Motion Runtime Preview, Reduced Motion & Export PoC", () => {
  // Override global playwright.config.ts `reducedMotion: "reduce"` so live motion tests exercise normal motion playback
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(async ({ page }) => {
    await stabilizeTestNetwork(page);
  });

  test("executes bridged motion in Studio Preview without clobbering base transforms and restores Edit mode cleanly", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/studio?template=wabi-sabi-zen");
    const headline = page.locator("#portfolioCanvas .zen-headline").first();
    await headline.waitFor({ state: "visible" });
    await headline.click();

    // Apply a base transform (Flip Horizontal) via top floating bar to verify base `transform` stays intact
    const flipBtn = page.getByRole("button", { name: /^Flip$/i }).first();
    if (await flipBtn.isVisible()) {
      await flipBtn.click();
      const flipH = page.getByRole("button", { name: /Flip Horizontal|Horizontal/i }).first();
      if (await flipH.isVisible()) await flipH.click();
    }

    // Apply a continuous animation ("Float") from the Animate drawer
    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator("#panel-animate").waitFor({ state: "visible" });
    await page.locator("#panel-animate").getByRole("button", { name: /Float/i }).first().click();

    // Applying a motion in Edit mode triggers a bounded one-shot preview; wait for it to settle back to resting layout
    await expect
      .poll(() => headline.evaluate((el) => (el as HTMLElement).style.translate), { timeout: 3_000 })
      .toBe("");

    // Verify Edit mode stays completely clean at rest: no Preview Pause Motion button, no inline `translate`, no dead `data-pf-anim`
    const editSnapshot = await headline.evaluate((el) => ({
      transform: (el as HTMLElement).style.transform,
      translate: (el as HTMLElement).style.translate,
      hasLegacyBrokenAttr: (el as HTMLElement).hasAttribute("data-pf-anim"),
    }));
    expect(editSnapshot.translate).toBe("");
    expect(editSnapshot.hasLegacyBrokenAttr).toBe(false);
    await expect(page.locator('[data-pf-preview-motion-toggle="true"]')).toHaveCount(0);

    // Switch to Preview mode
    await page.getByRole("button", { name: "Preview", exact: true }).click();

    // Preview Pause Motion button must appear and toggle cleanly
    const pauseBtn = page.locator('[data-pf-preview-motion-toggle="true"]');
    await expect(pauseBtn).toBeVisible({ timeout: 5_000 });
    await expect(pauseBtn).toHaveAttribute("aria-pressed", "false");

    // Wait a few animation frames and verify channel-composited `translate` is actively animating
    await page.waitForTimeout(350);
    const previewSample = await headline.evaluate((el) => ({
      transform: (el as HTMLElement).style.transform,
      translate: (el as HTMLElement).style.translate,
    }));
    expect(previewSample.translate).toMatch(/px/);
    // Base transform must remain 100% preserved!
    expect(previewSample.transform).toBe(editSnapshot.transform);

    // Pause continuous motion via accessible button
    await pauseBtn.click();
    await expect(pauseBtn).toHaveAttribute("aria-pressed", "true");
    await expect(pauseBtn).toHaveText("Resume Motion");
    const pausedTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
    await page.waitForTimeout(250);
    const stillPausedTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
    expect(stillPausedTranslate).toBe(pausedTranslate);

    // Return to Edit mode -> motion runtime must destroy cleanly and restore empty `translate`
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(pauseBtn).toHaveCount(0);
    const afterEdit = await headline.evaluate((el) => ({
      transform: (el as HTMLElement).style.transform,
      translate: (el as HTMLElement).style.translate,
    }));
    expect(afterEdit.translate).toBe("");
    expect(afterEdit.transform).toBe(editSnapshot.transform);
    expect(pageErrors).toEqual([]);
  });

  test("suppresses continuous motion under prefers-reduced-motion: reduce", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/studio?template=wabi-sabi-zen");

    const headline = page.locator("#portfolioCanvas .zen-headline").first();
    await headline.waitFor({ state: "visible" });
    await headline.click();

    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator("#panel-animate").waitFor({ state: "visible" });
    await page.locator("#panel-animate").getByRole("button", { name: /Float/i }).first().click();

    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.waitForTimeout(350);

    // Under prefers-reduced-motion: reduce, continuous loop MUST NOT apply spatial translate
    const reducedTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
    expect(reducedTranslate).toBe("");
  });

  test("executes exported shared motion runtime in both Standalone HTML and Offline ZIP (file:// and static HTTP)", async ({
    page,
    context,
  }) => {
    await mockIsolatedSupabaseDashboard(page);
    await page.goto("/studio?template=wabi-sabi-zen");

    const headline = page.locator("#portfolioCanvas .zen-headline").first();
    await headline.waitFor({ state: "visible" });
    await headline.click();

    // Apply Flip Horizontal base transform + continuous Float animation
    const flipBtn = page.getByRole("button", { name: /^Flip$/i }).first();
    if (await flipBtn.isVisible()) {
      await flipBtn.click();
      const flipH = page.getByRole("button", { name: /Flip Horizontal|Horizontal/i }).first();
      if (await flipH.isVisible()) await flipH.click();
    }
    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator("#panel-animate").waitFor({ state: "visible" });
    await page.locator("#panel-animate").getByRole("button", { name: /Float/i }).first().click();

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-motion-poc-"));
    try {
      // 1. Standalone HTML downloaded directly via Studio Export button
      const [htmlDownload] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpDir, "portfolio.html");
      await htmlDownload.saveAs(htmlPath);
      const htmlContent = fs.readFileSync(htmlPath, "utf8");
      expect(htmlContent).toContain("MOTION_DATA");

      // Open exported Standalone HTML via file:// in a real Chromium tab
      const htmlPage = await context.newPage();
      const htmlErrors: string[] = [];
      htmlPage.on("pageerror", (e) => htmlErrors.push(e.message));
      await htmlPage.goto(pathToFileURL(htmlPath).href);
      await htmlPage.waitForTimeout(350);

      const htmlTranslate = await htmlPage
        .locator(".zen-headline")
        .first()
        .evaluate((el) => (el as HTMLElement).style.translate);
      expect(htmlTranslate).toMatch(/px/);

      const htmlPauseBtn = htmlPage.locator('[data-pf-motion-toggle="true"]');
      await expect(htmlPauseBtn).toBeVisible();
      await htmlPauseBtn.click();
      await expect(htmlPauseBtn).toHaveAttribute("aria-pressed", "true");
      expect(htmlErrors).toEqual([]);
      await htmlPage.close();

      // 2. Offline ZIP downloaded via Publish modal -> Download ZIP
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      const zipBtn = page.getByRole("button", { name: "Download ZIP", exact: true });
      await expect(zipBtn).toBeVisible({ timeout: 8_000 });
      const [zipDownload] = await Promise.all([
        page.waitForEvent("download"),
        zipBtn.click(),
      ]);
      const zipPath = path.join(tmpDir, "portfolio.zip");
      await zipDownload.saveAs(zipPath);
      const zipBytes = new Uint8Array(fs.readFileSync(zipPath));
      const unzipped = unzipSync(zipBytes);
      expect(unzipped["index.html"]).toBeDefined();
      expect(unzipped["styles.css"]).toBeDefined();
      expect(unzipped["runtime.js"]).toBeDefined();
      expect(strFromU8(unzipped["runtime.js"])).toContain("MOTION_DATA");

      const extractDir = path.join(tmpDir, "extracted");
      fs.mkdirSync(extractDir, { recursive: true });
      for (const [entryName, entryData] of Object.entries(unzipped)) {
        const dest = path.join(extractDir, entryName);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, entryData);
      }

      // 2a. Verify extracted ZIP under file://
      const zipFilePage = await context.newPage();
      const zipFileErrors: string[] = [];
      zipFilePage.on("pageerror", (e) => zipFileErrors.push(e.message));
      await zipFilePage.goto(pathToFileURL(path.join(extractDir, "index.html")).href);
      await zipFilePage.waitForTimeout(350);

      const zipFileTranslate = await zipFilePage
        .locator(".zen-headline")
        .first()
        .evaluate((el) => (el as HTMLElement).style.translate);
      expect(zipFileTranslate).toMatch(/px/);
      await expect(zipFilePage.locator('[data-pf-motion-toggle="true"]')).toBeVisible();
      expect(zipFileErrors).toEqual([]);
      await zipFilePage.close();

      // 2b. Verify extracted ZIP over ordinary static HTTP
      const zipHttpPage = await context.newPage();
      const zipHttpErrors: string[] = [];
      zipHttpPage.on("pageerror", (e) => zipHttpErrors.push(e.message));
      await zipHttpPage.route("https://zip-static.local/**", (route) => {
        const reqPath = new URL(route.request().url()).pathname.replace(/^\//, "") || "index.html";
        const data = unzipped[reqPath];
        if (!data) {
          return route.fulfill({ status: 404, body: "Not found" });
        }
        const ct = reqPath.endsWith(".html")
          ? "text/html; charset=utf-8"
          : reqPath.endsWith(".css")
            ? "text/css; charset=utf-8"
            : reqPath.endsWith(".js")
              ? "application/javascript; charset=utf-8"
              : "application/octet-stream";
        return route.fulfill({ status: 200, contentType: ct, body: Buffer.from(data) });
      });
      await zipHttpPage.goto("https://zip-static.local/index.html");
      await zipHttpPage.waitForTimeout(350);
      const zipHttpTranslate = await zipHttpPage
        .locator(".zen-headline")
        .first()
        .evaluate((el) => (el as HTMLElement).style.translate);
      expect(zipHttpTranslate).toMatch(/px/);
      await expect(zipHttpPage.locator('[data-pf-motion-toggle="true"]')).toBeVisible();
      expect(zipHttpErrors).toEqual([]);
      await zipHttpPage.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
