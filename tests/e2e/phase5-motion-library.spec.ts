import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { stabilizeTestNetwork } from "../fixtures/baselineFixtures";

const SCREENSHOT_DIR =
  "C:/Users/kobel/.gemini/antigravity/brain/410f1ded-4ff3-4179-b53b-308437ddf341/checkpoint52_screenshots";

async function dispatchMotionDragOver(
  page: import("@playwright/test").Page,
  presetId: string,
  targetLocator: import("@playwright/test").Locator
) {
  const card = page.locator(`[data-motion-preset-id="${presetId}"]`).first();
  await card.waitFor({ state: "visible" });
  const box = await targetLocator.boundingBox();
  if (!box) throw new Error("Target locator has no bounding box");
  const clientX = box.x + box.width / 2;
  const clientY = box.y + box.height / 2;

  await card.evaluate((el) => {
    const dt = new DataTransfer();
    el.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
  });

  await page.evaluate(
    ({ x, y }) => {
      const target = document.elementFromPoint(x, y) || document.getElementById("portfolioCanvas");
      if (!target) return;
      const dt = new DataTransfer();
      dt.setData("application/x-pf-motion", "{}");
      target.dispatchEvent(
        new DragEvent("dragover", {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: y,
          dataTransfer: dt,
        })
      );
    },
    { x: clientX, y: clientY }
  );
  return { clientX, clientY };
}

async function dispatchMotionDrop(
  page: import("@playwright/test").Page,
  presetId: string,
  targetType: "component" | "section",
  label: string,
  targetLocator: import("@playwright/test").Locator
) {
  const { clientX, clientY } = await dispatchMotionDragOver(page, presetId, targetLocator);
  await page.evaluate(
    ({ x, y, payload }) => {
      const target = document.elementFromPoint(x, y) || document.getElementById("portfolioCanvas");
      if (!target) return;
      const dt = new DataTransfer();
      dt.setData("application/x-pf-motion", JSON.stringify(payload));
      target.dispatchEvent(
        new DragEvent("drop", {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: y,
          dataTransfer: dt,
        })
      );
    },
    { x: clientX, y: clientY, payload: { dropType: "motion", presetId, targetType, label } }
  );
}

test.describe("Checkpoint 5.2 — Motion Library, Drag-and-Drop & Basic Motion Inspector", () => {
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(async ({ page }) => {
    await stabilizeTestNetwork(page);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("Motion Library search, combined target/collection filters, honest unavailable states, and visual screenshots", async ({
    page,
  }) => {
    await page.goto("/studio?template=wabi-sabi-zen");
    await page.locator("#portfolioCanvas .zen-headline").first().waitFor({ state: "visible" });

    // Open Animate (Motion Library) tab
    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator("#panel-animate").waitFor({ state: "visible" });
    await page.locator('[data-motion-grid="true"]').waitFor({ state: "visible" });

    // Must never render unimplemented procedural effects as active fake cards
    await expect(page.locator('[data-motion-preset-id="section-glass-shatter"]')).toHaveCount(0);
    await expect(page.locator('[data-motion-preset-id="section-paper-burn"]')).toHaveCount(0);

    // Screenshot 1: Complete redesigned Motion Library
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-motion-library-complete.png") });

    // Combined Target + Collection filter: Component + Elegant & Luxury
    await page.getByRole("tab", { name: "Component", exact: true }).click();
    await page.getByRole("button", { name: "Elegant & Luxury", exact: true }).click();
    await expect(page.locator('[data-motion-preset-id="silk-mask-reveal"]')).toBeVisible();
    await expect(page.locator('[data-motion-preset-id="section-silk-curtain"]')).toHaveCount(0);

    // Screenshot 2: Motion target and collection filters
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-motion-target-and-collection-filters.png"),
    });

    // Search filter works in combination
    const search = page.getByLabel("Search motions");
    await search.fill("mask");
    await expect(page.locator('[data-motion-preset-id="silk-mask-reveal"]')).toBeVisible();
    await expect(page.locator('[data-motion-preset-id="editorial-rise"]')).toHaveCount(0);
    await search.fill("");

    // Section filter shows implemented section presets + independent Section Category tabs (Reveals / Transitions / Ambient)
    await page.getByRole("button", { name: "All Styles", exact: true }).click();
    await page.getByRole("tab", { name: "Section", exact: true }).click();
    const secCatTabs = page.locator('[data-section-category-filter="true"]');
    await expect(secCatTabs).toBeVisible();
    await expect(page.locator('[data-motion-preset-id="section-editorial-reveal"]')).toBeVisible();
    await expect(page.locator('[data-motion-preset-id="section-silk-curtain"]')).toBeVisible();

    await secCatTabs.getByRole("tab", { name: "Reveals", exact: true }).click();
    await expect(page.locator('[data-motion-preset-id="section-silk-curtain"]')).toBeVisible();

    // Unimplemented Transitions & Ambient show honest scheduled placeholders (never fake cards)
    await secCatTabs.getByRole("tab", { name: "Transitions", exact: true }).click();
    await expect(page.locator('[data-section-category-placeholder="transition"]')).toBeVisible();
    await secCatTabs.getByRole("tab", { name: "Ambient", exact: true }).click();
    await expect(page.locator('[data-section-category-placeholder="ambient"]')).toBeVisible();
    await secCatTabs.getByRole("tab", { name: "All", exact: true }).click();

    // Asset filter shows honest Checkpoint 5.5 unavailable state (no fake assets)
    await page.getByRole("tab", { name: "Asset", exact: true }).click();
    await expect(page.locator('[data-motion-assets-placeholder="true"]')).toBeVisible();
  });

  test("Drag-and-drop highlighting, nested targeting, section motion, locked/incompatible rejection, and atomic Undo", async ({
    page,
  }) => {
    await page.goto("/studio?template=wabi-sabi-zen");
    const headline = page.locator("#portfolioCanvas .zen-headline").first();
    const nestedAuthor = page.locator("#portfolioCanvas .zen-author-line strong").first();
    const heroSection = page.locator("#portfolioCanvas .pf-section-wrap").nth(1);
    await headline.waitFor({ state: "visible" });

    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator('[data-motion-grid="true"]').waitFor({ state: "visible" });

    // 1. Dragover highlights valid component target with teal overlay
    await dispatchMotionDragOver(page, "editorial-rise", headline);
    const dropOverlay = page.locator('[data-motion-drop-overlay="true"]');
    await expect(dropOverlay).toBeVisible();
    await expect(dropOverlay).toHaveAttribute("data-motion-drop-state", "valid");
    await expect(dropOverlay).toHaveAttribute("data-motion-drop-target-type", "component");

    // Screenshot 3: Drag-and-drop target highlighting
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-drag-and-drop-target-highlight.png"),
    });

    // 2. Drop Editorial Rise onto headline -> selects headline, opens Motion Inspector, 1 atomic Undo step
    await dispatchMotionDrop(page, "editorial-rise", "component", "Editorial Rise", headline);
    await expect(page.locator('[data-motion-inspector="true"]')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Editorial Rise");

    // Verify temporary non-destructive Edit preview cleans up resting `translate` automatically
    await page.waitForTimeout(1150);
    const afterTempPreview = await headline.evaluate((el) => (el as HTMLElement).style.translate);
    expect(afterTempPreview).toBe("");

    // 3. Drag a different animation onto a nested sub-component (Author Name inside hero)
    await dispatchMotionDrop(page, "fade-in", "component", "Fade In", nestedAuthor);
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Fade In");
    // Verify original headline motion was NOT overwritten
    await headline.click();
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Editorial Rise");
    await expect(page.locator('[data-motion-active-list="true"]')).not.toContainText("Fade In");

    // 4. Drag a Section motion onto heroSection -> highlights full section & preserves child motions
    await page.getByRole("tab", { name: "Section", exact: true }).click();
    await dispatchMotionDrop(page, "section-editorial-reveal", "section", "Section Rise", heroSection);
    await expect(page.locator('[data-motion-inspector="true"]')).toHaveAttribute(
      "data-motion-target-type",
      "section"
    );
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Section Rise");

    // Child headline motion still preserved!
    await headline.click();
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Editorial Rise");

    // 5. Lock headline -> dropping another motion on locked component MUST be rejected
    await page.locator('.el-quick-bar button[title="Lock / Unlock"]').click();
    await page.getByRole("tab", { name: "Component", exact: true }).click();
    await dispatchMotionDragOver(page, "gentle-float", headline);
    await expect(dropOverlay).toHaveAttribute("data-motion-drop-state", "invalid");
    await dispatchMotionDrop(page, "gentle-float", "component", "Gentle Float", headline);
    await expect(page.locator('[data-motion-active-list="true"]')).not.toContainText("Gentle Float");

    // Unlock and verify one-step Undo removes Editorial Rise cleanly
    await page.locator('.el-quick-bar button[title="Lock / Unlock"]').click();
    await page.keyboard.press("Control+z"); // undo unlock
    await page.keyboard.press("Control+z"); // undo lock
    await page.keyboard.press("Control+z"); // undo section motion
    await page.keyboard.press("Control+z"); // undo author motion
    await page.keyboard.press("Control+z"); // undo headline Editorial Rise
    await headline.click();
    await expect(page.locator('[data-motion-active-list="true"]')).toHaveCount(0);
  });

  test("Click-to-apply, multiple stacked motions, conflict resolution, Basic Motion Inspector, Preview & Export", async ({
    page,
  }) => {
    await page.goto("/studio?template=wabi-sabi-zen");
    const headline = page.locator("#portfolioCanvas .zen-headline").first();
    const intro = page.locator("#portfolioCanvas .zen-intro").first();
    await headline.waitFor({ state: "visible" });

    // Open Motion Library
    await page.getByRole("button", { name: /Animate/i }).first().click();
    await page.locator('[data-motion-grid="true"]').waitFor({ state: "visible" });

    // Independent animations via click-to-apply:
    // Headline -> Fade In + Gentle Float (compatible disjoint channels: opacity + y)
    await headline.click();
    await page.locator('[data-motion-preset-id="fade-in"]').click();
    await expect(page.locator('[data-motion-inspector="true"]')).toBeVisible();

    // Customize Basic Motion Inspector controls (duration, delay, easing, direction)
    const durationInput = page.getByLabel("Motion duration (ms)");
    await durationInput.click();
    await durationInput.fill("900");
    await durationInput.press("Enter");
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("900ms");

    await page.getByLabel("Motion easing").selectOption("snappy");
    await page.getByLabel("Motion direction").selectOption("alternate");

    // Screenshot 4: Basic Motion Inspector
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-basic-motion-inspector.png") });

    // Reset to preset defaults restores 650ms
    await page.getByRole("button", { name: /Reset Defaults/i }).click();
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("650ms");

    // Stack compatible Gentle Float on the same headline (zero conflict!)
    await page.locator('[data-motion-preset-id="gentle-float"]').click();
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Fade In");
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Gentle Float");
    await expect(page.getByRole("button", { name: "Preview coordinated motions" })).toBeVisible();

    // Screenshot 5: Multiple applied animations on one component
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-multiple-applied-animations.png") });

    // Applying conflicting Editorial Rise triggers explicit conflict resolution banner (does NOT silently overwrite!)
    await page.locator('[data-motion-preset-id="editorial-rise"]').click();
    await expect(page.locator('[data-motion-conflict-banner="true"]')).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.locator('[data-motion-conflict-banner="true"]')).toHaveCount(0);
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Gentle Float");

    // Apply independent animation to Intro paragraph
    await intro.click();
    await page.locator('[data-motion-preset-id="editorial-rise"]').click();
    await expect(page.locator('[data-motion-active-list="true"]')).toContainText("Editorial Rise");

    // Switch to Preview mode -> motion plays, Pause Motion toggle works
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.waitForTimeout(350);
    const previewTranslate = await headline.evaluate((el) => (el as HTMLElement).style.translate);
    expect(previewTranslate).toMatch(/px/);
    await expect(page.locator('[data-pf-preview-motion-toggle="true"]')).toBeVisible();

    // Screenshot 6: Preview mode with active motions
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06-preview-mode.png") });

    // Return to Edit mode and verify Standalone HTML export embeds canonical motions
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export", exact: true }).click(),
    ]);
    const dlPath = await dl.path();
    expect(dlPath).toBeTruthy();
    const html = fs.readFileSync(dlPath!, "utf8");
    expect(html).toContain("MOTION_DATA");
  });
});
