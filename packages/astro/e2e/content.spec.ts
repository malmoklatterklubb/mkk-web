import { expect, test } from "@playwright/test";

test("renders Swedish and English home pages", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Klättra i Malmö");
  await expect(page.getByRole("heading", { level: 1, name: "Klättra i Malmö" })).toBeVisible();
  await expect(page.locator("section.today h2").first()).toBeVisible();

  await page.goto("/en/");
  await expect(page).toHaveTitle("Malmö Klätterklubb");
  await expect(page.getByRole("heading", { level: 1, name: "Malmö Klätterklubb" })).toBeVisible();
});

test("defers the Today block as a server island", async ({ page }) => {
  const islandRequests: string[] = [];
  await page.route("**/_server-islands/**", async (route) => {
    islandRequests.push(route.request().url());
    await route.continue();
  });

  await page.goto("/");
  await expect(page.locator("section.today h2").first()).toBeVisible();
  await expect.poll(() => islandRequests.length).toBeGreaterThan(0);
});

test("shows a fallback while the Today block island is loading", async ({ page }) => {
  await page.route("**/_server-islands/**", (route) => route.abort());

  await page.goto("/");
  await expect(page.locator('section[aria-busy="true"]')).toBeVisible();
  await expect(page.locator("section.today h2").first()).toBeVisible();
});

test("renders localized pages and news", async ({ page }) => {
  await page.goto("/topprepskurs/");
  const swedishTitle = page.getByRole("heading", { level: 1, name: "Topprepskurs" });
  await expect(swedishTitle).toBeVisible();
  const intro = page.locator(".summary");
  const leadingText = (await intro.count()) > 0 ? intro : swedishTitle;
  const titleBox = await leadingText.boundingBox();
  const buttonsBox = await page.locator(".buttons").boundingBox();
  expect(titleBox).not.toBeNull();
  expect(buttonsBox).not.toBeNull();
  if (titleBox && buttonsBox) {
    expect(buttonsBox.y - (titleBox.y + titleBox.height)).toBeLessThan(96);
  }
  const swedishBreadcrumbs = page.getByRole("navigation", { name: "Brödsmulor" });
  await expect(swedishBreadcrumbs.getByRole("link", { name: "Hem" })).toHaveAttribute("href", "/");
  await expect(swedishBreadcrumbs.getByRole("link", { name: "Kurser" })).toHaveAttribute(
    "href",
    "/kurser/",
  );

  await page.goto("/en/top-rope-course/");
  await expect(page.getByRole("heading", { level: 1, name: "Top rope course" })).toBeVisible();
  const englishBreadcrumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(englishBreadcrumbs.getByRole("link", { name: "Home" })).toHaveAttribute(
    "href",
    "/en/",
  );

  await page.goto("/nyheter/");
  await expect(page.getByRole("heading", { level: 1, name: "Nyheter" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Demokväll med Petzl" })).toBeVisible();

  await page.goto("/en/news/demo-evening-with-petzl/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Demo Evening with Petzl" }),
  ).toBeVisible();
});

test("returns 404 for unavailable localized content", async ({ page }) => {
  const response = await page.goto("/finns-inte/");

  expect(response?.status()).toBe(404);
});

test("redirects the selected home page slug to the localized home route", async ({ page }) => {
  await page.goto("/hem/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Klättra i Malmö" })).toBeVisible();

  await page.goto("/en/home/");
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Malmö Klätterklubb" })).toBeVisible();
});
