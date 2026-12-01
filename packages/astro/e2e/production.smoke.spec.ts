import { expect, test } from "@playwright/test";

test("switches the home page language", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.ok()).toBe(true);
  await expect(page.locator("html")).toHaveAttribute("lang", "sv");

  const navigation = page.getByRole("navigation", { name: "Huvudnavigation" });
  const languageSwitcher = navigation.locator(".language-switcher");
  const currentLanguage = languageSwitcher.locator('a[aria-current="page"][hreflang="sv"]');

  await expect(currentLanguage).toHaveAccessibleName("Svenska");
  await currentLanguage.focus();
  await languageSwitcher.getByRole("link", { name: "English", exact: true }).click();

  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
});

test("loads the Today block without an error", async ({ page }) => {
  await page.goto("/");

  const today = page.locator("section.today").first();

  await expect(today).not.toHaveAttribute("aria-busy", "true");
  await expect(today.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(today.getByRole("alert")).toHaveCount(0);
  await expect
    .poll(async () => {
      return (
        (await today.getByRole("listitem").count()) + (await today.getByRole("status").count())
      );
    })
    .toBeGreaterThan(0);
});

test("loads the upcoming courses block without an error", async ({ page }) => {
  await page.goto("/");

  const events = page.locator(".events-list").first();

  await expect(events).toBeVisible();
  await expect(events.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(events.getByRole("alert")).toHaveCount(0);
  await expect
    .poll(async () => {
      return (
        (await events.getByRole("article").count()) + (await events.getByRole("status").count())
      );
    })
    .toBeGreaterThan(0);
});
