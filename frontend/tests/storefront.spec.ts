import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the complete product story renders with a live WebGL scene", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A different kind of light." })).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".story-scene")).toHaveCount(7);
  await expect(page.locator("#purchase")).toBeAttached();
  await expect(page.locator("canvas")).toHaveAttribute("data-rendered", "true");
  await expect(page.locator("h1")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "../.artifacts/desktop-hero.png" });
  expect(errors).toEqual([]);
});

test("finish, bag, quantity, persistence and a demo order work end to end", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?no3d=1#purchase");
  await page.locator('input[name="product-finish"][value="obsidian"]').check();
  await expect(page.locator(".purchase-name")).toContainText("₹19,900");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Obsidian");
  await drawer.getByRole("button", { name: "Increase Obsidian quantity" }).click();
  await expect(drawer.locator(".cart-summary")).toContainText("₹39,800");
  await drawer.getByRole("button", { name: "Close bag" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open bag, 2 items" }).click();
  await drawer.getByRole("link", { name: "Continue to checkout" }).click();
  await expect(page.getByRole("heading", { name: "Make it your own." })).toBeVisible();
  await page.getByLabel("Full name", { exact: true }).fill("Sample Visitor");
  await page.getByLabel("Email address", { exact: true }).fill("sample@example.test");
  await page.getByLabel("Street address", { exact: true }).fill("10 Sample Lane");
  await page.getByLabel("City", { exact: true }).fill("Pune");
  await page.getByLabel("State", { exact: true }).fill("Maharashtra");
  await page.getByLabel("Postal code", { exact: true }).fill("411001");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Place demo order" }).click();
  await expect(page.getByRole("heading", { name: "Your demo order is recorded." })).toBeVisible();
  await expect(page.locator(".order-confirmation")).toContainText("not charged");
  await expect(page.locator(".order-confirmation")).toContainText("₹39,800");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your demo order is recorded." })).toBeVisible();
});

test("bag removal and Escape restore keyboard focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?no3d=1#purchase");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await page.getByRole("button", { name: "Remove Brushed bronze" }).click();
  await expect(page.getByRole("dialog")).toContainText("Room for something beautiful.");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeFocused();
});

for (const width of [360, 390, 768, 1366, 1440]) {
  test(`layout has no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?no3d=1");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator("#purchase").scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 390) {
      await page.goto("/?no3d=1");
      await page.screenshot({ path: "../.artifacts/mobile-hero.png" });
    }
  });
}

test("mobile navigation reaches the product without playing the story", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?no3d=1");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Discover AURA ONE" }).click();
  await expect(page.locator("#purchase")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeAttached();
});

test("reduced motion and unavailable WebGL preserve all purchase controls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?no3d=1");
  await expect(page.getByText("Lightweight product preview")).toBeAttached();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.locator("#finishes").scrollIntoViewIfNeeded();
  const finish = page.locator('input[name="preview-finish"][value="soft-silver"]');
  await finish.focus(); await page.keyboard.press("Space");
  await expect(finish).toBeChecked();
  await page.locator("#purchase").scrollIntoViewIfNeeded();
  await expect(page.locator(".selected-finish")).toContainText("Soft silver");
});

test("API failure is visible and never fakes a cart success", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/v1/cart/items/", route => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ detail: "The studio is temporarily offline." }) }));
  await page.goto("/?no3d=1#purchase");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("temporarily offline");
  await expect(page.getByRole("dialog")).toContainText("Room for something beautiful.");
});

test("account registration, sign out and sign in use actual sessions", async ({ page }) => {
  const email = `sample-${Date.now()}@example.test`;
  await page.goto("/account");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Unique-Studio-Secret42!");
  await page.locator("form").getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Unique-Studio-Secret42!");
  await page.locator("form").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
});

test("information pages and not-found navigation resolve", async ({ page }) => {
  for (const slug of ["support", "shipping", "privacy", "terms"]) {
    const response = await page.goto(`/information/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
});


test("the storefront and cart meet automated accessibility checks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?no3d=1");
  const pageAudit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(pageAudit.violations).toEqual([]);
  await page.getByRole("button", { name: "Open bag, 0 items" }).click();
  const drawerAudit = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(drawerAudit.violations).toEqual([]);
});

test("a real WebGL initialization failure shows the fallback", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.getByText("3D preview unavailable. Explore every detail below.")).toBeAttached({ timeout: 30000 });
  await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeAttached();
});


test("mobile 3D loads on request and supports touch-friendly lighting controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Explore in 3D" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-rendered", "true", { timeout: 30000 });
  await page.locator("#atmosphere").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Light on" }).click();
  await expect(page.getByRole("button", { name: "Light off" })).toHaveAttribute("aria-pressed", "false");
});
