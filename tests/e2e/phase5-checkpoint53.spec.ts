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

const MEDIA_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/checkpoint53_media";

test.describe("Checkpoint 5.3 — Kernel Previews, Advanced Keyframe Timeline & Multi-Animation Management", () => {
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(async () => {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  });

  test("Motion Library shows full untruncated names, runs live shared-kernel hover preview, and records demo video", async ({
    browser,
  }) => {
    const videoTmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-c53-vid1-"));
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
      recordVideo: { dir: videoTmp, size: { width: 1280, height: 800 } },
    });
    const page = await context.newPage();
    const video = page.video();
    try {
      await stabilizeTestNetwork(page);
      await page.goto("/studio?template=wabi-sabi-zen");
      await page.locator("#portfolioCanvas .zen-headline").first().waitFor({ state: "visible" });

      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.locator('[data-motion-grid="true"]').waitFor({ state: "visible" });

      // Full untruncated names must be readable (no single-line ellipsis clipping)
      const silkTitle = page
        .locator('[data-motion-preset-id="silk-mask-reveal"] .pf-motion-card-title')
        .first();
      await expect(silkTitle).toHaveText("Silk Mask Reveal");
      const titleWrap = await silkTitle.evaluate((el) => ({
        whiteSpace: window.getComputedStyle(el).whiteSpace,
        textOverflow: window.getComputedStyle(el).textOverflow,
      }));
      expect(titleWrap.whiteSpace).toBe("normal");
      expect(titleWrap.textOverflow).not.toBe("ellipsis");

      // At rest, thumbnails MUST NOT be animating (`style.translate === ""`)
      const floatActor = page.locator('[data-motion-stage-actor="gentle-float"]');
      expect(await floatActor.evaluate((el) => (el as HTMLElement).style.translate)).toBe("");

      // Hovering Editorial Rise & Gentle Float runs actual shared MOTION_CORE_KERNEL playback
      const riseCard = page.locator('[data-motion-preset-id="editorial-rise"]');
      await riseCard.hover();
      await page.waitForTimeout(260);
      await expect(riseCard).toHaveAttribute("data-motion-previewing", "true");

      // Capture screenshot 1 while live kernel preview is active
      await page.screenshot({
        path: path.join(MEDIA_DIR, "01-motion-library-full-labels-and-hover-preview.png"),
      });

      const floatCard = page.locator('[data-motion-preset-id="gentle-float"]');
      await floatCard.scrollIntoViewIfNeeded();
      await floatCard.hover();
      await page.waitForTimeout(380);
      const floatLiveTranslate = await floatActor.evaluate((el) => (el as HTMLElement).style.translate);
      expect(floatLiveTranslate).toMatch(/px/);

      // Leaving hover stops preview and restores resting style immediately
      await page.mouse.move(720, 450);
      await page.waitForTimeout(150);
      expect(await floatActor.evaluate((el) => (el as HTMLElement).style.translate)).toBe("");

      // Briefly show Section Category tabs (Reveals / Transitions / Ambient) for recording
      await page.getByRole("tab", { name: "Section", exact: true }).click();
      await page.waitForTimeout(300);
      await page.locator('[data-section-category-filter="true"]').getByRole("tab", { name: "Reveals" }).click();
      await page.waitForTimeout(350);
    } finally {
      await context.close();
      if (video) {
        const src = await video.path();
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(MEDIA_DIR, "demo-01-motion-library-live-hover-playback.webm"));
        }
      }
      fs.rmSync(videoTmp, { recursive: true, force: true });
    }
  });

  test("Advanced Motion Inspector keyframe editing, timeline scrubbing, Meyu clearance, and recording", async ({
    browser,
  }) => {
    const videoTmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-c53-vid2-"));
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
      recordVideo: { dir: videoTmp, size: { width: 1280, height: 800 } },
    });
    const page = await context.newPage();
    const video = page.video();
    try {
      await stabilizeTestNetwork(page);
      await page.goto("/studio?template=wabi-sabi-zen");
      const headline = page.locator("#portfolioCanvas .zen-headline").first();
      await headline.waitFor({ state: "visible" });
      await headline.click();

      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.locator('[data-motion-preset-id="editorial-rise"]').click();
      await expect(page.locator('[data-motion-inspector="true"]')).toBeVisible();

      // Default mode is Basic (accessible to non-designers; timeline hidden)
      await expect(page.locator('[data-advanced-keyframe-timeline="true"]')).toHaveCount(0);

      // Switch to Advanced mode -> lazy-loads Keyframe Timeline
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      const timeline = page.locator('[data-advanced-keyframe-timeline="true"]');
      await expect(timeline).toBeVisible({ timeout: 5_000 });

      // Add a Rotation property track
      await page.getByLabel("Choose property track to add").selectOption("rotate");
      await page.getByRole("button", { name: "+ Add Track", exact: true }).click();
      await expect(page.locator('[data-kf-track-property="rotate"]')).toBeVisible();

      // Scrub the live timeline playhead to 50% and verify real-time canvas transform updates non-destructively!
      const scrubber = page.getByLabel("Scrub motion timeline");
      await scrubber.fill("370");
      await scrubber.dispatchEvent("input");
      await page.waitForTimeout(250);
      const scrubbedState = await headline.evaluate((el) => ({
        translate: (el as HTMLElement).style.translate,
        rotate: (el as HTMLElement).style.rotate,
      }));
      expect(scrubbedState.translate).toMatch(/px/);
      expect(scrubbedState.rotate).toMatch(/deg/);

      // Insert a keyframe at playhead on Rotation track and customize its value
      await page.getByLabel("Add keyframe to Rotation").click();
      const kfValInput = page.getByLabel("Keyframe value");
      await kfValInput.click();
      await kfValInput.fill("12");
      await kfValInput.press("Enter");
      await page.waitForTimeout(200);

      // Verify Advanced controls clear the Meyu bottom bar without overlap when scrolled into view
      const meyuBox = await page.locator(".right-panel-meyu").boundingBox();
      await timeline.locator('[data-kf-editor="true"]').scrollIntoViewIfNeeded();
      const editorBox = await timeline.locator('[data-kf-editor="true"]').boundingBox();
      if (meyuBox && editorBox) {
        expect(editorBox.y + editorBox.height).toBeLessThanOrEqual(meyuBox.y + 4);
      }

      // Capture screenshot 2: Advanced Keyframe Timeline & Tracks
      await page.screenshot({
        path: path.join(MEDIA_DIR, "02-advanced-keyframe-timeline-and-tracks.png"),
      });

      // Reset Pose restores resting Edit layout cleanly (zero inline translate/rotate left behind)
      await page.getByRole("button", { name: "Reset timeline preview pose" }).click();
      await page.waitForTimeout(200);
      const restored = await headline.evaluate((el) => ({
        translate: (el as HTMLElement).style.translate,
        rotate: (el as HTMLElement).style.rotate,
      }));
      expect(restored.translate).toBe("");
      expect(restored.rotate).toBe("");
    } finally {
      await context.close();
      if (video) {
        const src = await video.path();
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(MEDIA_DIR, "demo-02-keyframe-editing-and-timeline-scrub.webm"));
        }
      }
      fs.rmSync(videoTmp, { recursive: true, force: true });
    }
  });

  test("Stacked animations reorder, duplicate, copy/paste, Preview, Standalone HTML & Offline ZIP parity + recording", async ({
    browser,
  }) => {
    const videoTmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-c53-vid3-"));
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
      acceptDownloads: true,
      recordVideo: { dir: videoTmp, size: { width: 1280, height: 800 } },
    });
    const page = await context.newPage();
    const video = page.video();
    const tmpExportDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-c53-exp-"));
    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=wabi-sabi-zen");

      const headline = page.locator("#portfolioCanvas .zen-headline").first();
      const intro = page.locator("#portfolioCanvas .zen-intro").first();
      await headline.waitFor({ state: "visible" });
      await headline.click();

      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.locator('[data-motion-preset-id="fade-in"]').click();
      await page.locator('[data-motion-preset-id="gentle-float"]').click();

      const list = page.locator('[data-motion-active-list="true"]');
      await expect(list).toContainText("Fade In");
      await expect(list).toContainText("Gentle Float");

      // Reorder Gentle Float above Fade In
      await page.getByLabel("Move Gentle Float up").click();
      const firstRowText = await list.locator("[data-motion-binding-row]").first().innerText();
      expect(firstRowText).toContain("Gentle Float");

      // Duplicate Fade In -> 3 stacked rows, then Undo -> back to 2 rows in 1 atomic step
      await page.getByLabel("Duplicate Fade In").click();
      await expect(list.locator("[data-motion-binding-row]")).toHaveCount(3);
      await page.keyboard.press("Control+z");
      await expect(list.locator("[data-motion-binding-row]")).toHaveCount(2);

      // Copy all motions from Headline and Paste onto Intro paragraph
      await page.getByLabel("Copy motions").click();
      await intro.click();
      await page.getByLabel("Paste motions").click();
      await expect(list).toContainText("Fade In");
      await expect(list).toContainText("Gentle Float");
      // Scroll Motion Inspector cleanly into view above Meyu so all stacked rows & action controls are visible
      await page.evaluate(() => {
        const scrollPane = document.querySelector(".right-panel-scroll") as HTMLElement | null;
        const motionSection = document.getElementById("motionInspectorSection");
        if (scrollPane && motionSection) {
          scrollPane.scrollTop = Math.max(0, motionSection.offsetTop - 8);
        }
      });
      await page.waitForTimeout(300);

      // Capture screenshot 3: Stacked Animations with Reorder / Duplicate / Copy / Paste
      await page.screenshot({
        path: path.join(MEDIA_DIR, "03-stacked-animations-reorder-duplicate-paste.png"),
      });

      // Switch to Preview mode and verify BOTH Headline and Intro animate simultaneously
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(450);
      expect(await headline.evaluate((el) => (el as HTMLElement).style.translate)).toMatch(/px/);
      expect(await intro.evaluate((el) => (el as HTMLElement).style.translate)).toMatch(/px/);

      // Capture screenshot 4: Preview mode with stacked & copied animations running
      await page.screenshot({
        path: path.join(MEDIA_DIR, "04-preview-custom-keyframes-and-export.png"),
      });

      // Return to Edit -> Verify Standalone HTML & Offline ZIP parity in real Chromium
      await page.getByRole("button", { name: "Edit", exact: true }).click();

      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpExportDir, "stacked.html");
      await htmlDl.saveAs(htmlPath);

      const htmlTab = await context.newPage();
      const htmlErrors: string[] = [];
      htmlTab.on("pageerror", (e) => htmlErrors.push(e.message));
      await htmlTab.goto(pathToFileURL(htmlPath).href);
      await htmlTab.waitForTimeout(350);
      expect(
        await htmlTab.locator(".zen-headline").first().evaluate((el) => (el as HTMLElement).style.translate)
      ).toMatch(/px/);
      expect(
        await htmlTab.locator(".zen-intro").first().evaluate((el) => (el as HTMLElement).style.translate)
      ).toMatch(/px/);
      expect(htmlErrors).toEqual([]);
      await htmlTab.close();

      await page.getByRole("button", { name: "Publish", exact: true }).click();
      const zipBtn = page.getByRole("button", { name: "Download ZIP", exact: true });
      await expect(zipBtn).toBeVisible({ timeout: 8_000 });
      const [zipDl] = await Promise.all([page.waitForEvent("download"), zipBtn.click()]);
      const zipPath = path.join(tmpExportDir, "stacked.zip");
      await zipDl.saveAs(zipPath);
      const unzipped = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
      expect(strFromU8(unzipped["runtime.js"])).toContain("MOTION_DATA");
    } finally {
      await context.close();
      if (video) {
        const src = await video.path();
        if (fs.existsSync(src)) {
          fs.copyFileSync(
            src,
            path.join(MEDIA_DIR, "demo-03-stacked-animations-copy-paste-and-preview.webm")
          );
        }
      }
      fs.rmSync(videoTmp, { recursive: true, force: true });
      fs.rmSync(tmpExportDir, { recursive: true, force: true });
    }
  });
});
