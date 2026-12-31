import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { mockIsolatedSupabaseDashboard, stabilizeTestNetwork } from "../fixtures/baselineFixtures";

const MEDIA_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/checkpoint531_media";

test.use({ reducedMotion: "no-preference" });

test.describe("Checkpoint 5.3.1 — Motion UX, Preview Scroll-Reveal, Tree Indicators & Undo-First Delete", () => {
  test.beforeAll(() => {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  });

  test("Bento Grid Hub: redesigned Motion Library, smart apply, Component Tree motion indicators, collapsible Meyu, standardized icons, Undo-first Delete & Backspace protection", async ({
    browser,
  }) => {
    const videoTmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-531-ux-"));
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "no-preference",
      recordVideo: { dir: videoTmp, size: { width: 1280, height: 800 } },
    });
    const page = await context.newPage();
    const video = page.video();

    try {
      await page.goto("/studio?template=bento-hub");
      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const initialSecCount = await sections.count();
      expect(initialSecCount).toBeGreaterThanOrEqual(3);

      // 1. Open redesigned Motion Library: sticky controls, compact Style dropdown, collapsible Section groups
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await expect(page.locator('[data-motion-sticky-controls="true"]')).toBeVisible();
      await expect(page.getByLabel("Design collection filter")).toBeVisible();

      // Switch to Component filter, then select a Section -> contextual mismatch helper appears!
      await page.getByRole("tab", { name: "Component", exact: true }).click();
      const secondSecWrap = sections.nth(1);
      const secondSecId = await secondSecWrap.getAttribute("data-sec-id");
      expect(secondSecId).toBeTruthy();

      // Click section in Component Tree via deterministic data-tree-sec-id
      await page.locator(`[data-tree-sec-id="${secondSecId}"]`).click();

      // Verify contextual mismatch banner & one-click switch to Section Effects
      const mismatchBanner = page.locator('[data-motion-mismatch-banner="true"]');
      await expect(mismatchBanner).toBeVisible();
      await mismatchBanner.getByRole("button", { name: /Section Effects/i }).click();
      await expect(page.locator('[data-section-category-groups="true"]')).toBeVisible();
      await page.waitForTimeout(200);

      // Screenshot 1: Redesigned Motion Library (sticky compact filters + collapsible Section groups) & standardized Section Actions icons
      await page.screenshot({
        path: path.join(MEDIA_DIR, "01-redesigned-motion-library-and-section-icons.png"),
      });

      // 2. Backspace protection while typing in Section Name input (must NOT delete section!)
      const secNameInput = page.locator("#secRenameInput");
      await secNameInput.click();
      await secNameInput.fill("Hero Bento");
      await page.keyboard.press("Backspace");
      await expect(sections).toHaveCount(initialSecCount);

      // 3. Apply section reveal + enable Child Entrance Stagger
      await page.locator('[data-motion-preset-id="section-silk-curtain"]').click();
      await expect(page.locator('[data-motion-inspector="true"]')).toBeVisible();
      await page.getByLabel("Enable child entrance stagger").check();
      await expect(page.getByLabel("Child stagger interval (ms)")).toBeVisible();

      // 4. Smart Apply on a component inside Bento Hub:
      // Apply Fade In -> Reapply Fade In selects existing -> Stack Gentle Float -> Apply Editorial Rise shows plain-language overlap
      await page.getByRole("tab", { name: "Component", exact: true }).click();
      const firstHeading = page.locator("#portfolioCanvas h1, #portfolioCanvas h2").first();
      await firstHeading.click();
      const headingElId = await firstHeading.getAttribute("data-el-id");
      expect(headingElId).toBeTruthy();

      await page.locator('[data-motion-preset-id="fade-in"]').click();
      await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Fade In");

      // Reapplying identical preset does NOT duplicate!
      await page.locator('[data-motion-preset-id="fade-in"]').click();
      await expect(page.locator("[data-motion-binding-row]")).toHaveCount(1);

      // Compatible motion adds automatically
      await page.locator('[data-motion-preset-id="gentle-float"]').click();
      await expect(page.locator("[data-motion-binding-row]")).toHaveCount(2);

      // Genuine overlap (Editorial Rise overlaps both Fade In and Gentle Float) shows plain-language choices
      await page.locator('[data-motion-preset-id="editorial-rise"]').click();
      const conflictBanner = page.locator('[data-motion-conflict-banner="true"]');
      await expect(conflictBanner).toBeVisible();
      await expect(conflictBanner).toContainText("Replace current");
      await expect(conflictBanner).toContainText("Play after");
      await expect(conflictBanner).toContainText("Play together");

      // Collapse Meyu panel for extra inspector space + verify Component Tree motion indicator
      await page.locator('[data-meyu-collapse-toggle="true"]').click();

      const treeIndicator = page.locator(`[data-tree-motion-indicator="${headingElId}"]`);
      await expect(treeIndicator).toBeVisible();
      await expect(treeIndicator).toContainText("2");
      const indicatorTitle = await treeIndicator.getAttribute("title");
      expect(indicatorTitle).toContain("Fade In");
      expect(indicatorTitle).toContain("Gentle Float");

      // Screenshot 2: Plain-language Animation Overlap prompt, Component Tree motion indicators & collapsed Meyu bar
      await page.screenshot({
        path: path.join(MEDIA_DIR, "02-tree-indicators-plain-overlap-and-compact-meyu.png"),
      });

      // Choose "Play after" -> chains cleanly & clears banner
      await conflictBanner.getByRole("button", { name: "Play after", exact: true }).click();
      await expect(conflictBanner).toHaveCount(0);
      await expect(treeIndicator).toContainText("3");

      // Scroll right panel back to top so Component Tree motion indicators are clearly visible for review
      await page.evaluate(() => {
        const sp = document.querySelector(".right-panel-scroll") as HTMLElement | null;
        if (sp) sp.scrollTop = 0;
      });
      await page.waitForTimeout(180);
      await page.screenshot({
        path: path.join(MEDIA_DIR, "02b-component-tree-motion-indicators.png"),
      });

      // Click Component Tree motion indicator on the section -> selects section & jumps to Motion Inspector
      const secTreeIndicator = page.locator(`[data-tree-motion-indicator="${secondSecId}"]`);
      await expect(secTreeIndicator).toBeVisible();
      await secTreeIndicator.click();
      await expect(page.locator('[data-motion-inspector="true"]')).toHaveAttribute(
        "data-motion-target-type",
        "section"
      );

      // 5. Undo-first Section Deletion (NO blocking Confirm Delete dialog!)
      await page.getByRole("button", { name: "Delete", exact: true }).click();
      await expect(sections).toHaveCount(initialSecCount - 1);
      const toast = page.locator(".meyu-toast");
      await expect(toast).toContainText("Section deleted");
      await expect(toast.locator('[data-toast-action="true"]')).toContainText("Undo");

      // Screenshot 3: Non-blocking "Section deleted" Undo toast
      await page.screenshot({
        path: path.join(MEDIA_DIR, "03-undo-first-section-delete-toast.png"),
      });

      // Click Undo inside toast -> restores section AND its motion indicator completely!
      await toast.locator('[data-toast-action="true"]').click();
      await expect(sections).toHaveCount(initialSecCount);
      await expect(page.locator(`[data-tree-motion-indicator="${secondSecId}"]`)).toBeVisible();
    } finally {
      await context.close();
      if (video) {
        const src = await video.path();
        if (fs.existsSync(src)) {
          fs.copyFileSync(
            src,
            path.join(MEDIA_DIR, "demo-01-motion-library-tree-indicators-and-undo-delete.webm")
          );
        }
      }
      fs.rmSync(videoTmp, { recursive: true, force: true });
    }
  });

  test("Preview scroll-reveal timing across sections, editor zoom independence, Replay Preview & Terminal CLI export parity", async ({
    browser,
  }) => {
    const videoTmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-531-preview-"));
    const tmpExportDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-531-export-"));
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      reducedMotion: "no-preference",
      acceptDownloads: true,
      recordVideo: { dir: videoTmp, size: { width: 1280, height: 760 } },
    });
    const page = await context.newPage();
    const video = page.video();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=terminal-cli");
      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const secCount = await sections.count();
      expect(secCount).toBeGreaterThanOrEqual(4);

      // Zoom editor WAY OUT (35%) to verify Preview playback stays independent of editor zoom!
      const zoomSlider = page.getByLabel("Canvas zoom percentage");
      await zoomSlider.fill("35");
      await zoomSlider.dispatchEvent("input");

      // Open Motion Library -> Section tab
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();

      // Apply scroll-reveal motion to Hero section (index 1, above the fold) and Last section (below the fold)
      const heroSec = sections.nth(1);
      const heroSecId = await heroSec.getAttribute("data-sec-id");
      const lastSec = sections.nth(secCount - 1);
      const lastSecId = await lastSec.getAttribute("data-sec-id");
      expect(heroSecId).toBeTruthy();
      expect(lastSecId).toBeTruthy();

      // Select Hero section via Component Tree and apply Section Rise (section-editorial-reveal)
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-editorial-reveal"]').click();

      // Select Last section via Component Tree and apply Section Rise (section-editorial-reveal)
      await page.locator(`[data-tree-sec-id="${lastSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-editorial-reveal"]').click();

      // Trigger an editor-only toast (Copy motion) right before entering Preview to confirm it auto-dismisses!
      await page.getByLabel("Copy motions").click();
      await expect(page.locator(".meyu-toast")).toBeVisible();

      // Enter Preview mode
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(450);

      // Editor-only toast must be dismissed on Preview entry!
      await expect(page.locator(".meyu-toast")).toHaveCount(0);

      // Replay Preview button must be visible!
      const replayBtn = page.locator('[data-pf-preview-replay="true"]');
      await expect(replayBtn).toBeVisible();

      // Above-the-fold Hero section reveals, while below-the-fold Last section MUST still be held at opacity 0 (NOT fired simultaneously)!
      const heroOpacityTop = await heroSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      const lastOpacityBeforeScroll = await lastSec.evaluate((el) =>
        Number((el as HTMLElement).style.opacity || getComputedStyle(el).opacity)
      );
      expect(heroOpacityTop).toBeGreaterThan(0.5);
      expect(lastOpacityBeforeScroll).toBeLessThan(0.1);

      // Screenshot 4: Preview at top — Hero revealed while below-the-fold section waits for scroll
      await page.screenshot({
        path: path.join(MEDIA_DIR, "04-preview-top-progressive-reveal.png"),
      });

      // Scroll `.canvas-viewport` down to the bottom section -> NOW it reveals smoothly!
      await page.evaluate(() => {
        const vp = document.getElementById("canvasViewport");
        if (vp) vp.scrollTop = vp.scrollHeight;
      });
      await page.waitForTimeout(850);
      const lastOpacityAfterScroll = await lastSec.evaluate((el) =>
        Number(getComputedStyle(el).opacity)
      );
      expect(lastOpacityAfterScroll).toBeGreaterThan(0.8);

      // Screenshot 5: Preview after scrolling down — bottom section revealed on scroll + Replay Preview visible
      await page.screenshot({
        path: path.join(MEDIA_DIR, "05-preview-scrolled-bottom-reveal-and-replay.png"),
      });

      // Click Replay Preview -> resets scroll to top AND re-holds below-the-fold section at opacity 0!
      await replayBtn.click();
      await page.waitForTimeout(250);
      const vpScrollAfterReplay = await page.evaluate(
        () => document.getElementById("canvasViewport")?.scrollTop ?? -1
      );
      expect(vpScrollAfterReplay).toBe(0);
      const lastOpacityAfterReplay = await lastSec.evaluate((el) =>
        Number((el as HTMLElement).style.opacity || getComputedStyle(el).opacity)
      );
      expect(lastOpacityAfterReplay).toBeLessThan(0.1);

      // Return to Edit -> verify original inline opacity restored cleanly + Standalone HTML & ZIP export parity
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.waitForTimeout(200);
      const lastOpacityEdit = await lastSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(lastOpacityEdit).toBe(1);

      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpExportDir, "terminal-motion.html");
      await htmlDl.saveAs(htmlPath);
      const htmlTab = await context.newPage();
      await htmlTab.goto(pathToFileURL(htmlPath).href);
      await htmlTab.waitForTimeout(350);
      const exportLastOpacityBefore = await htmlTab
        .locator(`.pf-section-wrap[data-sec-id="${lastSecId}"]`)
        .evaluate((el) => Number((el as HTMLElement).style.opacity || getComputedStyle(el).opacity));
      expect(exportLastOpacityBefore).toBeLessThan(0.1);
      await htmlTab.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await htmlTab.waitForTimeout(850);
      const exportLastOpacityAfter = await htmlTab
        .locator(`.pf-section-wrap[data-sec-id="${lastSecId}"]`)
        .evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(exportLastOpacityAfter).toBeGreaterThan(0.8);
      await htmlTab.close();

      await page.getByRole("button", { name: "Publish", exact: true }).click();
      const zipBtn = page.getByRole("button", { name: "Download ZIP", exact: true });
      await expect(zipBtn).toBeVisible({ timeout: 8_000 });
      const [zipDl] = await Promise.all([page.waitForEvent("download"), zipBtn.click()]);
      const zipPath = path.join(tmpExportDir, "terminal-motion.zip");
      await zipDl.saveAs(zipPath);
      const unzipped = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
      expect(strFromU8(unzipped["runtime.js"])).toContain("pendingSecReveals");
    } finally {
      await context.close();
      if (video) {
        const src = await video.path();
        if (fs.existsSync(src)) {
          fs.copyFileSync(
            src,
            path.join(MEDIA_DIR, "demo-02-preview-progressive-scroll-reveal-and-replay.webm")
          );
        }
      }
      fs.rmSync(videoTmp, { recursive: true, force: true });
      fs.rmSync(tmpExportDir, { recursive: true, force: true });
    }
  });
});
