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

test("imports and scores one official share link", async ({ page }) => {
  await page.route("**/api/cbg-link?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        notice: "读取成功",
        pet: {
          id: "cbg-982-demo",
          name: "链接导入·高速须弥",
          model: "画魂",
          level: 119,
          skills: ["高级魔之心", "高级法术暴击", "泰山压顶", "高级敏捷"],
          specialSkills: ["须弥真言"],
          growth: 1.271,
          aptitudes: { attack: 1120, defense: 1330, health: 4200, mana: 2690, speed: 1390, dodge: 1280 },
          stats: { hp: 1860, attack: 980, magicDamage: 1368, speed: 352 },
          innerCores: [],
          advancement: { enabled: true, level: 110 },
          trait: { name: "瞬法" },
          equipment: [],
          price: 599,
          url: "https://xyq-m.cbg.163.com/cgi/mweb/equip/982/demo",
          source: "import",
        },
      }),
    });
  });
  await page.goto("/");
  await page.getByRole("textbox", { name: "藏宝阁商品链接" }).fill("https://xyq-m.cbg.163.com/cgi/mweb/equip/982/demo");
  await page.getByRole("button", { name: "读取并估价" }).click();
  await expect(page.getByRole("dialog", { name: /链接导入·高速须弥详情/ })).toContainText("评分拆解");
  await expect(page.getByRole("dialog", { name: /链接导入·高速须弥详情/ })).toContainText("须弥真言");
});
