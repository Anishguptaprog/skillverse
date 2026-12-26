import { expect, test } from "@playwright/test";

test("visitor can discover Production Down, complete a scenario, and view shareable result", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /master real-world engineering/i })).toBeVisible();
  await expect(page.getByText("Production Down").first()).toBeVisible();
  await expect(page.getByText("System Design Tycoon")).toBeVisible();

  await page.getByRole("link", { name: /play production down/i }).click();
  await expect(page).toHaveURL(/\/play\/production-down/);

  await page.getByRole("button", { name: /acknowledge alert/i }).click();

  if (testInfo.project.name === "mobile") {
    const actionsTab = page.getByRole("button", { name: /^actions$/i });
    await expect(actionsTab).toBeVisible();
    await actionsTab.click();
  }

  await expect(page.getByRole("button", { name: /add index on/i })).toHaveCount(0);
  await page.getByRole("button", { name: /inspect application logs/i }).click();
  await page.getByRole("button", { name: /inspect db slow-query log/i }).click();
  await page.getByRole("button", { name: /add index on products\.promo_tag/i }).click();
  await page.getByRole("button", { name: /enable redis cache for promo queries/i }).click();

  await page.getByRole("button", { name: /proceed to root cause diagnosis/i }).click();
  await page.getByText(/repeated unindexed sequential-scan queries/i).click();
  await page.getByRole("button", { name: /submit diagnosis/i }).click();

  await expect(page.getByText(/score:/i)).toBeVisible();
  await expect(page.getByText(/what caused the incident/i)).toBeVisible();

  await page.getByRole("link", { name: /view share card/i }).click();
  await expect(page).toHaveURL(/\/play\/production-down\/result/);
  await expect(page.getByText(/shareable incident report card/i)).toBeVisible();
});

test("player can switch away from a scenario opened by link", async ({ page }) => {
  await page.goto("/play/production-down?scenario=cache-avalanche");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("The Cache Avalanche");

  await page.getByLabel("Select scenario").selectOption("black-friday-meltdown");
  await expect(heading).toHaveText("The Black Friday Meltdown");
});

test("finished runs are remembered on the game page", async ({ page }, testInfo) => {
  const finish = async () => {
    await page.getByRole("button", { name: /acknowledge alert/i }).click();
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: /^actions$/i }).click();
    }
    await page.getByRole("button", { name: /proceed to root cause diagnosis/i }).click();
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: /submit diagnosis/i }).click();
    await expect(page.getByText(/score:/i)).toBeVisible();
  };

  await page.goto("/games/production-down");
  await expect(page.getByText("0/8 played")).toBeVisible();

  await page.getByRole("link", { name: /start incident: the retry storm/i }).click();
  await finish();
  await page.getByRole("button", { name: /next incident/i }).click();
  await expect(page.getByRole("button", { name: /acknowledge alert/i })).toBeVisible();

  await page.goto("/play/production-down?scenario=daily");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Daily Incident");
  await finish();
  await expect(page.getByText("Daily streak: 1")).toBeVisible();

  await page.goto("/games/production-down");
  await expect(page.getByText("1/8 played")).toBeVisible();
  await expect(page.getByText("1-day streak")).toBeVisible();
  await expect(page.getByRole("link", { name: /practice it again/i })).toBeVisible();
});
