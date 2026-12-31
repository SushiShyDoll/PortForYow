import { test, expect } from "@playwright/test";
import {
  ALL_15_TEMPLATE_IDS,
  mockIsolatedSupabaseDashboard,
  stabilizeTestNetwork,
} from "../fixtures/baselineFixtures";

test.describe("Phase 1 Visual Regression Baseline", () => {
  test.beforeEach(async ({ page }) => {
    await stabilizeTestNetwork(page);
  });

  test("Marketing website desktop baseline", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("main, .hero, h1");
    await expect(page).toHaveScreenshot("marketing-desktop.png", { fullPage: false });
  });

  test("Auth Login & Signup pages baseline", async ({ page }) => {
    await page.goto("/login");
    await page.waitForSelector("form");
    await expect(page).toHaveScreenshot("auth-login.png");

    await page.goto("/signup");
    await page.waitForSelector("form");
    await expect(page).toHaveScreenshot("auth-signup.png");
  });

  test("Portfolio Dashboard baseline (isolated mocked session)", async ({ page }) => {
    await mockIsolatedSupabaseDashboard(page);
    await page.goto("/portfolios");
    await page.waitForSelector("text=Haruka Monograph");
    await expect(page).toHaveScreenshot("dashboard-desktop.png");
  });

  test("Studio core UI views: Blank, Noir, Selection Toolbar, Preview, Mobile, Meyu, Corners", async ({
    page,
  }) => {
    // 1. Blank canvas + Launcher
    await page.goto("/studio?mode=blank");
    await page.waitForSelector("#portfolioCanvas");
    await expect(page).toHaveScreenshot("studio-blank-desktop.png");

    // 2. Full Studio interface (Noir Editorial — Left Sidebar + Canvas + Right Inspector + Component Tree)
    await page.goto("/studio?template=noir-editorial");
    await page.waitForSelector(".pf-portrait-box");
    await expect(page).toHaveScreenshot("studio-interface-desktop.png");

    // 3. Selection toolbar + Corners inspector on selected portrait
    await page.locator(".pf-portrait-box").first().click();
    await page.waitForSelector("[data-corner-preview='true']");
    await expect(page).toHaveScreenshot("studio-selection-toolbar-and-corners.png");

    // 4. Representative customized component (asymmetric rounded + beveled corners on Wabi-Sabi Zen portrait)
    await page.goto("/studio?template=wabi-sabi-zen");
    await page.waitForSelector(".zen-portrait-frame");
    await page.locator(".zen-portrait-frame").first().click();
    await page.waitForSelector("[data-corner-preview='true']");
    const indivBtn = page.getByRole("button", { name: /Linked|Indiv/i }).first();
    if ((await indivBtn.textContent())?.includes("Linked")) {
      await indivBtn.click();
    }
    const tlInput = page.getByLabel("Top Left value");
    await tlInput.click();
    await tlInput.fill("64");
    await tlInput.press("Enter");
    await page.locator('[data-preview-corner-handle="bottomRight"]').click();
    await page.getByRole("button", { name: "Beveled", exact: true }).click();
    const brInput = page.getByLabel("Bottom Right value");
    await brInput.click();
    await brInput.fill("48");
    await brInput.press("Enter");
    await page.evaluate(() => {
      document.querySelectorAll(".canvas-stage, .studio-canvas-area, main").forEach((el) => {
        if (el.scrollTop > 0) el.scrollTop = 0;
      });
    });
    await expect(page).toHaveScreenshot("studio-customized-corners-zen.png");

    // 5. Preview Mode baseline
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.waitForTimeout(150);
    await expect(page).toHaveScreenshot("studio-preview-mode.png");

    // 6. Mobile Layout baseline
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("button", { name: "Mobile", exact: true }).click();
    await page.waitForTimeout(150);
    await expect(page).toHaveScreenshot("studio-mobile-viewport.png");

    // 7. Meyu Assistant Panel baseline
    await page.getByRole("button", { name: "Desktop", exact: true }).click();
    const meyuTrigger = page.locator("button", { hasText: /Meyu/i }).last();
    await meyuTrigger.click();
    await page.waitForTimeout(150);
    await expect(page).toHaveScreenshot("studio-meyu-panel.png");
  });

  // 8. Visual baselines for all 15 portfolio templates
  for (const tplId of ALL_15_TEMPLATE_IDS) {
    test(`Template visual baseline: ${tplId}`, async ({ page }) => {
      await page.goto(`/studio?template=${tplId}`);
      await page.waitForSelector("#portfolioCanvas .pf-section-wrap");
      await page.waitForTimeout(120);
      await expect(page).toHaveScreenshot(`template-${tplId}.png`);
    });
  }
});
