import { expect, test } from "@playwright/test";

test("filters, sorts and shows valuation details", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /把几百只宝宝/ })).toBeVisible();
  await page.getByRole("checkbox", { name: /须弥真言必选/ }).check();
  await expect(page.getByRole("row").nth(1)).toContainText("须弥");
  await page.getByLabel("排序方式").selectOption("score");
  await page.getByRole("button", { name: /详情/ }).first().click();
  await expect(page.getByRole("dialog", { name: /详情/ })).toContainText("模型估价");
  await expect(page.getByRole("dialog", { name: /详情/ })).toContainText("评分拆解");
});

test("imports a manual listing without network scraping", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /导入商品/ }).click();
  await page.getByRole("button", { name: "解析并加入列表" }).click();
  await expect(page.getByText("新宝宝")).toBeVisible();
  await expect(page.getByText("已导入")).toBeVisible();
});
