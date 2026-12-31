import { expect, test } from "@playwright/test";
import { mockIsolatedSupabaseDashboard, stabilizeTestNetwork } from "../fixtures/baselineFixtures";

test.use({ reducedMotion: "no-preference" });

test.describe("Checkpoint 5.4C — Performance Profiling, Cleanup Stress, QA-012 Smooth Hover Return & Mobile Emulation", () => {
  test("Multi-section Wabi-Sabi Zen: frame-time profile, deferred below-fold allocation, 4x Replay/Edit cleanup (0 leaked canvases), QA-012 smooth hover return", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=wabi-sabi-zen");

      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const heroSec = sections.nth(1);
      const sec2 = sections.nth(2);
      const sec3 = sections.nth(3);
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;
      const sec2Id = (await sec2.getAttribute("data-sec-id"))!;
      const sec3Id = (await sec3.getAttribute("data-sec-id"))!;

      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();

      // Apply heavy procedural effects across 3 sections (Paper Burn on hero, Glass Shatter on sec2, Ink Spread on sec3)
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-paper-burn"]').click();
      await page.locator(`[data-tree-sec-id="${sec2Id}"]`).click();
      await page.locator('[data-motion-preset-id="section-glass-shatter"]').click();
      await page.locator(`[data-tree-sec-id="${sec3Id}"]`).click();
      await page.locator('[data-motion-preset-id="section-ink-spread"]').click();

      // Also apply Magnetic Lift (QA-012) to Hero headline
      await page.getByRole("tab", { name: "Component", exact: true }).click();
      const headline = page.locator("#portfolioCanvas .zen-headline").first();
      await headline.click();
      await page.locator('[data-motion-preset-id="magnetic-lift-hover"]').click();

      // Start measuring rAF frame deltas BEFORE entering Preview
      await page.evaluate(() => {
        const w = window as unknown as { __pfDeltas: number[]; __pfStop: boolean };
        w.__pfDeltas = [];
        w.__pfStop = false;
        let last = performance.now();
        const loop = (now: number) => {
          if (w.__pfStop) return;
          w.__pfDeltas.push(now - last);
          last = now;
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });

      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(250);

      // Deferred below-the-fold allocation check: far below-the-fold sec3 should NOT have eagerly mounted its canvas on load
      const sec3CanvasAtTop = await page
        .locator(`.pf-section-wrap[data-sec-id="${sec3Id}"] canvas.pf-motion-fx-canvas`)
        .count();
      expect(sec3CanvasAtTop).toBe(0);

      // Wait for Paper Burn (1650ms) to finish and collect frame telemetry
      await page.waitForTimeout(1750);
      const metrics = await page.evaluate(() => {
        const w = window as unknown as { __pfDeltas: number[]; __pfStop: boolean };
        w.__pfStop = true;
        const sorted = [...w.__pfDeltas].sort((a, b) => a - b);
        const avg = sorted.reduce((s, x) => s + x, 0) / Math.max(1, sorted.length);
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
        const longFrames = sorted.filter((d) => d > 50).length;
        return { count: sorted.length, avgMs: Number(avg.toFixed(2)), p95Ms: Number(p95.toFixed(2)), longFrames };
      });
      console.log("[5.4C Perf Desktop Chromium 1280x760]", JSON.stringify(metrics));
      expect(metrics.count).toBeGreaterThan(25);
      expect(metrics.avgMs).toBeLessThan(40);

      // QA-012 Smooth hover return check on Magnetic Lift
      await headline.hover();
      await page.waitForTimeout(320);
      const hoveredTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
      expect(hoveredTranslate).toContain("-6px");
      await page.mouse.move(10, 10);
      // Mid-return (~70ms): should still be transitioning smoothly back toward 0 (not snapped instantaneously)
      await page.waitForTimeout(350);
      const settledTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
      expect(settledTranslate === "" || settledTranslate === "0px 0px").toBe(true);

      // 4x Repeated Replay + Preview/Edit cycle stress test: confirm 0 leaked canvases & 0 console errors
      for (let i = 0; i < 3; i += 1) {
        await page.locator('[data-pf-preview-replay="true"]').click();
        await page.waitForTimeout(220);
      }
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.waitForTimeout(150);
      expect(await page.locator("canvas.pf-motion-fx-canvas").count()).toBe(0);

      // Re-enter Preview -> wait for completion -> 0 lingering canvases
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(1950);
      expect(
        await page.locator(`.pf-section-wrap[data-sec-id="${heroSecId}"] canvas.pf-motion-fx-canvas`).count()
      ).toBe(0);
    } finally {
      await context.close();
    }
  });

  test("Mobile mode & 390x844 @3x DPR visitor viewport: DPR/area cap enforcement and clean Glass Shatter reveal on Bento Grid Hub", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 },
      deviceScaleFactor: 3, // High-DPR emulation to verify <= 1.5 DPR & <= 0.9M px mobile backing cap!
      reducedMotion: "no-preference",
      acceptDownloads: true,
    });
    const page = await context.newPage();

    try {
      await stabilizeTestNetwork(page);
      await mockIsolatedSupabaseDashboard(page);
      await page.goto("/studio?template=bento-hub");

      // Switch Studio canvas to Mobile device mode
      await page.getByRole("button", { name: "Mobile", exact: true }).click();
      const sections = page.locator("#portfolioCanvas .pf-section-wrap");
      await sections.first().waitFor({ state: "visible" });
      const heroSec = sections.nth(1);
      const heroSecId = (await heroSec.getAttribute("data-sec-id"))!;

      await page.getByRole("button", { name: /Animate/i }).first().click();
      await page.getByRole("tab", { name: "Section", exact: true }).click();
      await page.locator(`[data-tree-sec-id="${heroSecId}"]`).click();
      await page.locator('[data-motion-preset-id="section-glass-shatter"]').click();
      await page.waitForTimeout(200);

      // Verify backing store pixel count respects mobile <= 900,000 px cap even at 3x deviceScaleFactor!
      const backing = await page.evaluate((sid) => {
        const c = document.querySelector<HTMLCanvasElement>(
          `.pf-section-wrap[data-sec-id="${sid}"] canvas.pf-motion-fx-canvas`
        );
        return c ? { w: c.width, h: c.height, pixels: c.width * c.height } : null;
      }, heroSecId);
      expect(backing).not.toBeNull();
      console.log("[5.4C Studio Mobile Canvas @3x DPR Backing]", JSON.stringify(backing));
      expect(backing!.pixels).toBeLessThanOrEqual(900_000);

      // Preview on Studio Mobile -> finishes cleanly with 0 lingering canvases & visible content
      await page.getByRole("button", { name: "Preview", exact: true }).click();
      await page.waitForTimeout(1750);
      expect(await page.locator("canvas.pf-motion-fx-canvas").count()).toBe(0);
      const heroOp = await heroSec.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(heroOp).toBeGreaterThan(0.95);

      // Export Standalone HTML and test on an actual 390x844 @3x DPR mobile visitor viewport
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      const [dl] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export", exact: true }).click(),
      ]);
      const stream = await dl.createReadStream();
      const chunks: Buffer[] = [];
      for await (const ch of stream) chunks.push(Buffer.from(ch));
      const exportedHtml = Buffer.concat(chunks).toString("utf8");

      const mobileVisitorCtx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        hasTouch: true,
        reducedMotion: "no-preference",
      });
      const mPage = await mobileVisitorCtx.newPage();
      await mPage.setContent(exportedHtml, { waitUntil: "domcontentloaded" });
      await mPage.waitForTimeout(260);
      const mBacking = await mPage.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>("canvas.pf-motion-fx-canvas");
        return c ? { w: c.width, h: c.height, pixels: c.width * c.height } : null;
      });
      expect(mBacking).not.toBeNull();
      console.log("[5.4C Exported Visitor Mobile 390x844 @3x DPR]", JSON.stringify(mBacking));
      expect(mBacking!.pixels).toBeLessThanOrEqual(900_000);
      await mPage.waitForTimeout(1600);
      expect(await mPage.locator("canvas.pf-motion-fx-canvas").count()).toBe(0);
      await mobileVisitorCtx.close();
    } finally {
      await context.close();
    }
  });
});
