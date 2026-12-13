import { test, expect } from "@playwright/test";

const chapters = [
  ["introduction", "reveal"], ["object", "silhouette"], ["finishes", "detail"],
  ["engineering", "engineering"], ["atmosphere", "illumination"], ["context", "lifestyle"], ["your-aura", "purchase"],
] as const;

test("one mounted scene follows the complete camera, engineering, lighting and desk story", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const canvas = page.locator(".scene-layer canvas");
  await expect(canvas).toHaveAttribute("data-rendered", "true");
  await canvas.evaluate(element => element.setAttribute("data-continuity", "original"));
  const cameras: string[] = [];
  for (const [id, chapter] of chapters) {
    await page.locator(`#${id}`).evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect(canvas).toHaveAttribute("data-chapter", chapter);
    await expect(canvas).toHaveAttribute("data-continuity", "original");
    cameras.push((await canvas.getAttribute("data-camera"))!);
    if (chapter === "engineering") await expect.poll(async () => Number(await canvas.getAttribute("data-explosion"))).toBeGreaterThan(.5);
    if (chapter === "illumination") {
      await expect.poll(async () => Number(await canvas.getAttribute("data-explosion"))).toBeLessThan(.03);
      await page.getByRole("button", { name: "Light on", exact: true }).click();
      await expect(canvas).toHaveAttribute("data-light", "0.00");
      await page.getByRole("button", { name: "Light off", exact: true }).click();
      await expect.poll(async () => Number(await canvas.getAttribute("data-light"))).toBeGreaterThan(10);
    }
    if (chapter === "lifestyle") await expect.poll(async () => Number(await canvas.getAttribute("data-desk"))).toBeGreaterThan(.95);
    if (chapter === "purchase") await expect.poll(async () => Number(await canvas.getAttribute("data-desk"))).toBeLessThan(.03);
  }
  expect(new Set(cameras).size).toBe(chapters.length);
  await page.locator("#your-aura").getByRole("link", { name: "Choose your finish" }).click();
  await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeInViewport();
  expect(errors).toEqual([]);
});

test("resize keeps the mounted scene and current engineering chapter stable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const canvas = page.locator(".scene-layer canvas");
  await expect(canvas).toHaveAttribute("data-rendered", "true");
  await canvas.evaluate(element => element.setAttribute("data-continuity", "resize"));
  await page.locator("#engineering").evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(canvas).toHaveAttribute("data-chapter", "engineering");
  for (const width of [1440, 768, 390, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(canvas).toHaveAttribute("data-continuity", "resize");
    await expect(canvas).toHaveAttribute("data-chapter", "engineering");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas).toHaveAttribute("data-continuity", "resize");
  await expect(canvas).toHaveAttribute("data-chapter", "engineering");
});

test("purchase inspector shares the real finish material and preserves the selected cart variant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#purchase");
  const preview = page.locator(".product-preview");
  await expect(preview.locator("canvas")).toHaveCount(0);
  await page.locator('input[name="product-finish"][value="soft-silver"]').check();
  await page.getByRole("button", { name: "Inspect in 3D", exact: true }).click();
  await expect(preview.locator("canvas")).toHaveAttribute("data-finish", "adada7");
  await page.locator('input[name="product-finish"][value="obsidian"]').check();
  await expect(preview.locator("canvas")).toHaveAttribute("data-finish", "343431");
  await page.getByRole("button", { name: "Rotate product right" }).click();
  await page.getByRole("button", { name: "Show still product preview" }).click();
  await expect(page.getByRole("button", { name: "Inspect in 3D", exact: true })).toBeFocused();
  await expect(preview.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Obsidian");
});

test("short mobile framing, desktop navigation return and reduced motion remain usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Explore in 3D", exact: true }).click();
  const canvas = page.locator(".scene-layer canvas");
  await expect(canvas).toHaveAttribute("data-rendered", "true");
  for (const [id, chapter] of chapters) {
    await page.locator(`#${id}`).evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect(canvas).toHaveAttribute("data-chapter", chapter);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.locator("#purchase").scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.getByRole("link", { name: "AURA ONE home" }).click();
  await expect(page.locator(".scene-layer canvas")).toHaveCount(1);
  await page.locator("#engineering").evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(page.locator(".scene-layer canvas")).toHaveAttribute("data-chapter", "engineering");
  expect(errors).toEqual([]);
});
