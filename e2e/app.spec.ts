import { expect, test } from "@playwright/test";

test("filters, sorts and shows valuation details", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /把几百只宝宝/ })).toBeVisible();
  await page.getByRole("button", { name: /109 五开须弥/ }).click();
  await expect(page.getByRole("row").nth(1)).toContainText("须弥");
  await page.getByRole("button", { name: "收藏 青瓷·高速须弥" }).click();
  await page.getByRole("button", { name: "收藏 1" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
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

test("scores speed-blood pets with their own workflow", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /高速配速血宠/ }).click();
  await expect(page.getByRole("row").nth(1)).toContainText("配速血宠");
  await page.getByRole("button", { name: /详情/ }).first().click();
  await expect(page.getByRole("dialog", { name: /详情/ })).toContainText("速度资质");
  await expect(page.getByRole("dialog", { name: /详情/ })).toContainText("生存技能组");
});
