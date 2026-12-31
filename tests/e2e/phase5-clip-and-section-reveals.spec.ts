import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { mockIsolatedSupabaseDashboard, stabilizeTestNetwork } from "../fixtures/baselineFixtures";

const MEDIA_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/phase5_final_media";

test.use({ reducedMotion: "no-preference" });

test.describe("Checkpoint 5.3.1 Hardening — Silk Curtain, Clip-Mask Presets & Fail-Open Visibility", () => {
  test.beforeAll(() => {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  });

  test("Wabi-Sabi Zen: Silk Curtain on hero & tall below-fold section, Silk Mask & Kinetic Split reveals, parent-child release, Replay, Standalone HTML & Offline ZIP", async ({
    browser,
  }) => {
    const tmpExportDir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-silk-exp-"));
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      reducedMotion: "no-preference",
      acceptDownloads: true,
    });
    const page = await context.newPage();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=wabi-sabi-zen");

      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const heroSec = sections.nth(1); // zen-hero
      const projectsSec = sections.nth(2); // tall projects section (> viewport height)
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;
      const projectsSecId = (await projectsSec.getAttribute("data-sec-id"))!;
      expect(heroSecId).toBeTruthy();
      expect(projectsSecId).toBeTruthy();

      // Open Motion Library -> Section tab -> Apply Silk Curtain to BOTH zen-hero AND tall projects section
      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();

      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-silk-curtain"]').click();

      await page.locator(`[data-tree-sec-id="${projectsSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-silk-curtain"]').click();

      // Also apply component clip-mask presets (Silk Mask Reveal + Kinetic Split Reveal) inside hero
      await page.getByRole("tab", { name: "Component", exact: true }).click();
      const headline = page.locator("#portfolioCanvas .zen-headline").first();
      const intro = page.locator("#portfolioCanvas .zen-intro").first();
      await headline.click();
      await page.locator('[data-motion-preset-id="silk-mask-reveal"]').click();
      await intro.click();
      await page.locator('[data-motion-preset-id="kinetic-split-reveal"]').click();

      // Enter Preview mode
      await page.getByRole("button", { name: "Preview", exact: true }).click();

      // Wait for hero Silk Curtain (950ms) + child Silk Mask & Kinetic Split reveals to complete
      await page.waitForTimeout(1300);

      // Assert hero section is genuinely visible (NOT blank!) and clip-path residue cleared
      const heroState = await heroSec.evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        inlineClip: (el as HTMLElement).style.clipPath,
      }));
      expect(heroState.opacity).toBeGreaterThan(0.95);
      expect(heroState.inlineClip).toBe("");

      // Assert BOTH nested clip-mask child animations released and settled visible with cleared clip-path
      const headlineState = await headline.evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        inlineClip: (el as HTMLElement).style.clipPath,
      }));
      const introState = await intro.evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        inlineClip: (el as HTMLElement).style.clipPath,
      }));
      expect(headlineState.opacity).toBeGreaterThan(0.95);
      expect(headlineState.inlineClip).toBe("");
      expect(introState.opacity).toBeGreaterThan(0.95);
      expect(introState.inlineClip).toBe("");

      // Capture verified Silk Curtain hero screenshot
      await page.screenshot({
        path: path.join(MEDIA_DIR, "01-silk-curtain-wabi-sabi-fixed-preview.png"),
      });

      // Scroll down to tall projects section -> must unmask completely and clear clip-path!
      await page.evaluate((sid) => {
        const vp = document.getElementById("canvasViewport");
        const sec = document.querySelector<HTMLElement>(`.pf-section-wrap[data-sec-id="${sid}"]`);
        if (vp && sec) {
          vp.scrollTop = Math.max(0, sec.offsetTop - 80);
        }
      }, projectsSecId);
      await page.waitForTimeout(1250);

      const projectsState = await projectsSec.evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        inlineClip: (el as HTMLElement).style.clipPath,
      }));
      expect(projectsState.opacity).toBeGreaterThan(0.95);
      expect(projectsState.inlineClip).toBe("");

      // Replay Preview -> returns to top and replays hero Silk Curtain cleanly to visible final state
      await page.locator('[data-pf-preview-replay="true"]').click();
      await page.waitForTimeout(1250);
      const heroAfterReplay = await heroSec.evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        inlineClip: (el as HTMLElement).style.clipPath,
      }));
      expect(heroAfterReplay.opacity).toBeGreaterThan(0.95);
      expect(heroAfterReplay.inlineClip).toBe("");

      // Return to Edit -> verify clean inline style teardown
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.waitForTimeout(200);
      expect(await heroSec.evaluate((el) => (el as HTMLElement).style.clipPath)).toBe("");
      expect(await projectsSec.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);

      // Verify Standalone HTML Export renders Silk Curtain, Silk Mask & Kinetic Split visibly!
      const [htmlDl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const htmlPath = path.join(tmpExportDir, "wabi-silk-curtain.html");
      await htmlDl.saveAs(htmlPath);

      const htmlTab = await context.newPage();
      await htmlTab.goto(pathToFileURL(htmlPath).href);
      await htmlTab.waitForTimeout(1300);
      const expHero = await htmlTab
        .locator(`.pf-section-wrap[data-sec-id="${heroSecId}"]`)
        .evaluate((el) => ({
          opacity: Number(getComputedStyle(el).opacity),
          inlineClip: (el as HTMLElement).style.clipPath,
        }));
      expect(expHero.opacity).toBeGreaterThan(0.95);
      expect(expHero.inlineClip).toBe("");
      await htmlTab.evaluate((sid) => {
        const sec = document.querySelector<HTMLElement>(`.pf-section-wrap[data-sec-id="${sid}"]`);
        sec?.scrollIntoView({ behavior: "auto", block: "start" });
      }, projectsSecId);
      await htmlTab.waitForTimeout(1250);
      const expProjects = await htmlTab
        .locator(`.pf-section-wrap[data-sec-id="${projectsSecId}"]`)
        .evaluate((el) => ({
          opacity: Number(getComputedStyle(el).opacity),
          inlineClip: (el as HTMLElement).style.clipPath,
        }));
      expect(expProjects.opacity).toBeGreaterThan(0.95);
      expect(expProjects.inlineClip).toBe("");
      await htmlTab.close();

      // Verify Offline ZIP runtime contains clip-free pre-reveal & reconciler
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      const zipBtn = page.getByRole("button", { name: "Download ZIP", exact: true });
      await expect(zipBtn).toBeVisible({ timeout: 8_000 });
      const [zipDl] = await Promise.all([page.waitForEvent("download"), zipBtn.click()]);
      const zipPath = path.join(tmpExportDir, "wabi-silk-curtain.zip");
      await zipDl.saveAs(zipPath);
      const unzipped = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
      const rtJs = strFromU8(unzipped["runtime.js"]);
      expect(rtJs).toContain("reconcileVisible");
    } finally {
      await context.close();
      try {
        fs.rmSync(tmpExportDir, { recursive: true, force: true });
      } catch {
        // ignore Windows handle delay
      }
    }
  });
});
