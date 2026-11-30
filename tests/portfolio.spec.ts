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

test("the camera's controls get around the site", async ({ page }) => {
  await page.goto("/#home");
  const hud = page.locator(".cam-hud");
  const controls = page.getByRole("navigation", { name: "Camera controls" });
  await controls.getByRole("button", { name: "Values", exact: true }).click();
  await expect(hud).toContainText("VALUES");
  await page.getByRole("button", { name: "▶: Photos" }).click();
  await expect(hud).toContainText("PHOTOS");
  await page.getByRole("button", { name: "Record: Listening" }).click();
  await expect(hud).toContainText("LISTENING");
  // MENU has the sections, and a second tab explaining every button
  await page.getByRole("button", { name: "MENU: Menu" }).click();
  await page.getByRole("tab", { name: "Button guide" }).click();
  await expect(page.getByRole("tabpanel", { name: "Button guide" })).toContainText("Shutter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
  // the shutter shows how to say hello
  await page.getByRole("button", { name: "Shutter: say hello" }).click();
  await expect(page.getByRole("dialog", { name: "Say hello" })).toContainText("serenahuang@mit.edu");
  await page.keyboard.press("Escape");
  // delete asks first
  await page.getByRole("button", { name: "Delete: Delete…" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Delete this page?");
  await page.getByRole("button", { name: "No", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

test("reduced motion skips the turn and still arrives at the camera", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "still");
  await page.locator(".hero-copy").getByRole("link", { name: "take a look into my world" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-docked", "");
});
