import { expect, test } from "@playwright/test";
import {
  mockIsolatedSupabaseDashboard,
  stabilizeTestNetwork,
} from "../fixtures/baselineFixtures";

test.describe("Checkpoint 4.6 — Showcase Inspect Portfolio Preview", () => {
  test.beforeEach(async ({ page }) => {
    await stabilizeTestNetwork(page);
  });

  test("stays loaded (never reverts to indefinite loading) when parent MarketingPage re-renders", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();

    const firstInspectBtn = page.locator('#showcase .gallery-piece .piece-inspect').first();
    await firstInspectBtn.click();

    const dialog = page.locator('.inspect-modal[role="dialog"]');
    await expect(dialog).toBeVisible();

    const frame = page.frameLocator(".inspect-iframe");
    await expect(frame.locator("#portfolioCanvas")).toBeVisible({ timeout: 12_000 });
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
    await expect(page.locator(".inspect-loader")).toHaveCount(0);
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);

    // Trigger a parent MarketingPage state re-render (scrolled state change, same effect as auth/state updates)
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      window.dispatchEvent(new Event("scroll"));
    });
    await page.waitForTimeout(400);

    // Preview must remain visible and loaded — NEVER drop back to indefinite loading spinner
    await expect(page.locator(".inspect-loader")).toHaveCount(0);
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
  });

  test("renders built-in Showcase template without authentication even if Supabase auth stalls", async ({
    page,
  }) => {
    // Abort all Supabase requests so auth cannot resolve via network
    await page.route("https://*.supabase.co/**", (route) => route.abort("failed"));

    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();

    await page.locator('#showcase .gallery-piece .piece-inspect').first().click();
    const frame = page.frameLocator(".inspect-iframe");

    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
    const textLen = await frame
      .locator("#portfolioCanvas")
      .evaluate((el) => (el.textContent || "").trim().length);
    expect(textLen).toBeGreaterThan(20);
  });

  test("renders real portfolio content for all 15 Showcase templates with Desktop/Mobile toggle", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();

    const pieces = page.locator("#showcase .gallery-piece");
    const count = await pieces.count();
    expect(count).toBe(15);

    for (let i = 0; i < count; i++) {
      const piece = pieces.nth(i);
      const cardTitle = (await piece.locator("h3").innerText()).trim();
      await piece.locator(".piece-inspect").click();

      const dialog = page.locator('.inspect-modal[role="dialog"]');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator("#inspectTitle")).toHaveText(cardTitle);

      const frame = page.frameLocator(".inspect-iframe");
      await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
      await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
      await expect(frame.locator("#portfolioCanvas")).toBeVisible({ timeout: 12_000 });

      const sectionCount = await frame.locator("#portfolioCanvas .pf-section-wrap").count();
      expect(sectionCount, `Template "${cardTitle}" must render portfolio sections`).toBeGreaterThan(0);

      const contentLength = await frame
        .locator("#portfolioCanvas")
        .evaluate((el) => (el.textContent || "").trim().length);
      expect(contentLength, `Template "${cardTitle}" must render non-empty content`).toBeGreaterThan(20);

      // Verify embedded mode hides editor authoring chrome & launcher
      await expect(frame.locator("#studioApp")).toHaveAttribute("data-embed", "true");
      await expect(frame.locator("#studioApp")).toHaveAttribute("data-mode", "preview");
      await expect(frame.locator("#launcherModal")).toHaveCount(0);

      // Verify Desktop <-> Mobile viewport toggle on representative templates
      if (i === 0 || i === 2 || i === 11) {
        await dialog.getByRole("button", { name: "Mobile", exact: true }).click();
        await expect(frame.locator("#studioApp")).toHaveAttribute("data-device", "mobile");
        await dialog.getByRole("button", { name: "Desktop", exact: true }).click();
        await expect(frame.locator("#studioApp")).toHaveAttribute("data-device", "desktop");
      }

      await dialog.locator(".inspect-close").click();
      await expect(dialog).toHaveCount(0);
    }
  });

  test("handles repeated modal opening and switching between different templates cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();

    const pieces = page.locator("#showcase .gallery-piece");
    const firstTitle = (await pieces.nth(0).locator("h3").innerText()).trim();
    const secondTitle = (await pieces.nth(1).locator("h3").innerText()).trim();
    expect(firstTitle).not.toBe(secondTitle);

    const dialog = page.locator('.inspect-modal[role="dialog"]');
    const frame = page.frameLocator(".inspect-iframe");

    // 1. Open template 0
    await pieces.nth(0).locator(".piece-inspect").click();
    await expect(dialog.locator("#inspectTitle")).toHaveText(firstTitle);
    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    const firstText = await frame.locator("#portfolioCanvas").innerText();
    expect(firstText.trim().length).toBeGreaterThan(20);
    await dialog.locator(".inspect-close").click();
    await expect(dialog).toHaveCount(0);

    // 2. Re-open the SAME template 0 again
    await pieces.nth(0).locator(".piece-inspect").click();
    await expect(dialog.locator("#inspectTitle")).toHaveText(firstTitle);
    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
    await dialog.locator(".inspect-close").click();
    await expect(dialog).toHaveCount(0);

    // 3. Open template 1 and verify content switched cleanly
    await pieces.nth(1).locator(".piece-inspect").click();
    await expect(dialog.locator("#inspectTitle")).toHaveText(secondTitle);
    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    const secondText = await frame.locator("#portfolioCanvas").innerText();
    expect(secondText.trim().length).toBeGreaterThan(20);
    expect(secondText).not.toBe(firstText);
    await dialog.locator(".inspect-close").click();
    await expect(dialog).toHaveCount(0);
  });

  test("stays loaded (never reverts to indefinite loading) when user is signed in with active Supabase session", async ({
    page,
  }) => {
    await mockIsolatedSupabaseDashboard(page);
    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();

    await page.locator("#showcase .gallery-piece .piece-inspect").first().click();

    const dialog = page.locator('.inspect-modal[role="dialog"]');
    await expect(dialog).toBeVisible();

    const frame = page.frameLocator(".inspect-iframe");
    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();

    // Wait briefly to confirm cross-frame Supabase auth initialization does not reset loader state
    await page.waitForTimeout(800);
    await expect(page.locator(".inspect-loader")).toHaveCount(0);
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
  });

  test("shows explicit error state with Retry recovery instead of indefinite loading on failed init", async ({
    page,
  }) => {
    let shouldFail = true;
    await page.route("**/studio?*embed=1*", async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: "text/html",
          body: "<!doctype html><html><body><h1>500 Preview unavailable</h1></body></html>",
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/");
    await page.locator("#showcase").scrollIntoViewIfNeeded();
    await page.locator("#showcase .gallery-piece .piece-inspect").first().click();

    const dialog = page.locator('.inspect-modal[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Must transition to explicit error state with Retry button (never spin indefinitely)
    const alertBox = dialog.locator('[role="alert"]');
    await expect(alertBox).toBeVisible({ timeout: 15_000 });
    const retryBtn = dialog.getByRole("button", { name: /Retry/i });
    await expect(retryBtn).toBeVisible();

    // Recover cleanly on Retry
    shouldFail = false;
    await retryBtn.click();

    const frame = page.frameLocator(".inspect-iframe");
    await expect(alertBox).toHaveCount(0, { timeout: 12_000 });
    await expect(page.locator(".inspect-loader")).toHaveCount(0, { timeout: 12_000 });
    await expect(page.locator(".inspect-iframe")).toHaveClass(/is-loaded/);
    await expect(frame.locator("#portfolioCanvas .pf-section-wrap").first()).toBeVisible();
  });
});
