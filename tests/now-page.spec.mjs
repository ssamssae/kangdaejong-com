// T-261203-096: /now/ 「지금까지」 한눈 쪽 — 절 제목·표 행 수·외부 링크·모바일 가로 넘침·/organization/ 링크.
import { test, expect, devices } from "@playwright/test";
import { readFileSync } from "node:fs";

// 데이터 길이는 src/data/now.ts 원문에서 센다(.mjs 시험이 .ts 를 직접 불러오지 않게).
const nowSource = readFileSync(new URL("../src/data/now.ts", import.meta.url), "utf8");
const arrayBlock = (name) => nowSource.split(`export const ${name}`)[1].split("\n];")[0];
// T-261208-062: 「접은 것」은 제품 정본(catalog.json)의 status retired 줄에서 자동으로 나온다.
import { counts } from "../src/lib/catalog.mjs";
const nowDropped = { length: counts().retired };
const nowRevenue = arrayBlock("nowRevenue").match(/\{ period: |revenueRow\(/g); // revenueRow = 매출 자료에서 읽는 줄(T-261226-111)

async function visitNow(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/now/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/지금까지/);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://kangdaejong.com/now/");
  await expect(page.locator("h1")).toContainText("해 본 것, 접은 것, 하는 중인 것.");
  for (const name of ["하는 중", "접은 것", "매출", "배운 것"]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  // T-261222-102: 「접은 것」은 까닭이 같은 것끼리 묶은 칸이다. 빠진 제품이 없고 같은 달에 같은 까닭이 되풀이되지 않는다.
  await expect(page.locator("[data-now-dropped] [data-dropped-id]")).toHaveCount(nowDropped.length);
  for (const month of await page.locator("[data-now-dropped] .month").all()) {
    const whys = await month.locator(".why").allTextContents();
    expect(new Set(whys).size).toBe(whys.length);
  }
  await expect(page.locator("[data-now-revenue] tbody tr")).toHaveCount(nowRevenue.length);
  await expect(page.locator("[data-now-revenue] tbody tr", { hasText: "2026년 11월" })).toHaveCount(1);
  await expect(page.locator("[data-now-revenue] tbody tr", { hasText: "2026년 11월" })).toContainText("19,434원");

  const external = page.locator('main a[href^="http"]');
  expect(await external.count()).toBeGreaterThan(0);
  for (const rel of await external.evaluateAll((links) => links.map((link) => link.getAttribute("rel") || ""))) {
    expect(rel.split(/\s+/)).toContain("noopener");
  }
  return errors;
}

test("now page shows the summary on desktop without console errors", async ({ browser }) => {
  const context = await browser.newContext({ ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  expect(await visitNow(page)).toEqual([]);
  await context.close();
});

test("now page does not overflow sideways at 390px", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  expect(await visitNow(page)).toEqual([]);
  const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.innerWidth);
  await context.close();
});

test("organization links to the now page", async ({ page }) => {
  const response = await page.goto("/organization/");
  expect(response?.status()).toBe(200);
  await expect(page.locator('.now-links a[href="/now/"]')).toHaveText("지금까지 한눈에 보기");
});
