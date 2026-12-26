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
