import { test, expect } from "@playwright/test";

test("project filtering, detail view, and keyboard dismissal work", async ({ page }) => {
  // a link straight to a section arrives at the camera with that section on its screen
  await page.goto("/#work");
  await expect(page.locator("html")).toHaveAttribute("data-docked", "");
  await page.getByRole("button", { name: "Research", exact: true }).click();
  await expect(page.locator(".project")).toHaveCount(1);
  await page.getByRole("button", { name: "Read about AI Hydrological Modeling" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("0.764");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Product", exact: true }).click();
  await expect(page.locator(".project")).toHaveCount(2);
});

test("axioms, reflections, and the small-screen layout work", async ({ page }) => {
  await page.goto("/#values");
  await page.getByRole("button", { name: "Read Always learn" }).click();
  await expect(page.locator("#axiom-2-reflection")).toContainText("ability to adapt and learn");
  await page.goto("/#about");
  const thought = page.locator(".floating-thought p");
  const before = await thought.textContent();
  await page.getByRole("button", { name: "Next thought" }).click();
  await expect(thought).not.toHaveText(before!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the screen's status line follows the section you're in", async ({ page }) => {
  await page.goto("/#work");
  const hud = page.locator(".cam-hud");
  await expect(hud).toContainText("01 WORK");
  await page.goto("/#listening");
  await expect(hud).toContainText("04 LISTENING");
});

test("reduced motion skips the turn and still arrives at the camera", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "still");
  await page.locator(".hero-copy").getByRole("link", { name: "take a look into my world" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-docked", "");
});
