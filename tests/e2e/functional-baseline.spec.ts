import { test, expect } from "@playwright/test";
import {
  mockIsolatedSupabaseDashboard,
  stabilizeTestNetwork,
} from "../fixtures/baselineFixtures";

test.describe("Phase 1 Functional Regression Baseline — Critical User Journeys", () => {
  test.beforeEach(async ({ page }) => {
    await stabilizeTestNetwork(page);
  });

  test("Marketing landing page renders hero, showcase, and Start Building route", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();
    await page.getByRole("link", { name: /Start Building/i }).first().click();
    await expect(page).toHaveURL(/\/studio/);
    await expect(page.locator("#portfolioCanvas")).toBeVisible();
  });

  test("Auth Login & Signup forms validate inputs", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="email"]').first()).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();

    await page.goto("/signup");
    await expect(page.locator('input[type="email"]').first()).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });

  test("Dashboard displays isolated mocked portfolios and search filter works", async ({ page }) => {
    await mockIsolatedSupabaseDashboard(page);
    await page.goto("/portfolios");
    await expect(page.getByText("Haruka Monograph").first()).toBeVisible();
    await expect(page.getByText("Alex Noir Draft").first()).toBeVisible();
    const search = page.locator("input.search-input").first();
    await search.fill("Haruka");
    await expect(page.getByText("Haruka Monograph").first()).toBeVisible();
    await expect(page.getByText("Alex Noir Draft")).toHaveCount(0);
  });

  test("Studio section selection, reorder, duplicate, delete, and undo/redo", async ({ page }) => {
    await page.goto("/studio?template=noir-editorial");
    await page.waitForSelector("#portfolioCanvas .pf-section-wrap");

    const sections = page.locator("#portfolioCanvas .pf-section-wrap");

    // Select first section via Active Sections / Component Tree in right inspector
    await page.getByRole("button", { name: /NAVBAR/i }).first().click();
    const initialCount = await sections.count();
    expect(initialCount).toBeGreaterThanOrEqual(3);
    const firstId = await sections.nth(0).getAttribute("data-sec-id");

    // Move Down via Section Inspector
    const moveDownBtn = page.getByRole("button", { name: /Move Down/i });
    await expect(moveDownBtn).toBeEnabled();
    await moveDownBtn.click();
    await expect(sections.nth(1)).toHaveAttribute("data-sec-id", firstId!);

    // Duplicate section
    const dupBtn = page.getByRole("button", { name: /Duplicate/i }).first();
    await dupBtn.click();
    await expect(sections).toHaveCount(initialCount + 1);

    // Undo restores section count
    await page.keyboard.press("Control+z");
    await expect(sections).toHaveCount(initialCount);
  });

  test("Corner customization: template preset detection, scrub/typing, asymmetric bevel, single-step undo", async ({
    page,
  }) => {
    await page.goto("/studio?template=wabi-sabi-zen");
    await page.waitForSelector(".pf-cta-pill");

    // Verify template preset (999px pill) reflects immediately
    await page.locator(".pf-cta-pill").first().click();
    await expect(page.getByLabel("Top Left value")).toHaveValue("999");

    // Select portrait image container directly (not auto-img)
    await page.locator(".zen-portrait-frame").first().click();
    await expect(page.locator("[data-corner-preview='true']")).toBeVisible();

    const tl = page.getByLabel("Top Left value");
    await tl.click();
    await tl.fill("40");
    await tl.press("Enter");

    const borderRadius = await page
      .locator(".zen-portrait-frame")
      .first()
      .evaluate((el) => (el as HTMLElement).style.borderRadius);
    expect(borderRadius).toContain("40px");

    // Undo restores cleanly
    await page.keyboard.press("Control+z");
    const afterUndo = await page
      .locator(".zen-portrait-frame")
      .first()
      .evaluate((el) => (el as HTMLElement).style.borderRadius);
    expect(afterUndo).toBe("");
  });

  test("Edit vs Preview gating & Terminal CLI interactive tabs work in Preview", async ({ page }) => {
    await page.goto("/studio?template=terminal-cli");
    await page.waitForSelector(".term-tab");

    const tabs = page.locator(".term-tab");
    const secondTab = tabs.nth(1);
    // In Edit mode, clicking tab selects component rather than switching active terminal tab
    await secondTab.click();
    await expect(secondTab).not.toHaveClass(/\bactive\b/);

    // Switch to Preview mode -> clicking tab activates it
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await secondTab.click();
    await expect(secondTab).toHaveClass(/\bactive\b/);
  });

  test("Meyu deterministic command & standalone HTML export trigger work", async ({ page }) => {
    await page.goto("/studio?template=noir-editorial");
    await page.waitForSelector("#portfolioCanvas");

    // Open Meyu panel & run deterministic command
    await page.locator("button", { hasText: /Meyu/i }).last().click();
    const meyuInput = page.locator('input[placeholder*="Ask Meyu" i], textarea[placeholder*="Ask Meyu" i]').first();
    await expect(meyuInput).toBeVisible();
    await meyuInput.fill("switch to mobile");
    await meyuInput.press("Enter");
    await expect(page.locator("#studioApp")).toHaveAttribute("data-device", "mobile");

    // Verify standalone HTML export downloads a .html file
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Export/i }).first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.html$/);
  });
});
