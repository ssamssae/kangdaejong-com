// T-261220-048: /seoul-station/ 첫 화면·역 안내 10쪽·먹을 곳 거르기·교통·열차 시간표.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const guideSource = readFileSync(new URL("../src/data/seoul-station/guide.ts", import.meta.url), "utf8");
// 안내 제목만 센다(들여쓰기 4칸). 출처 제목은 한 줄 안에 들어 있어 빠진다. 앞 글자로 거르면 「공항철도와 KTX …」 안내까지 빠졌다(T-261222-102).
const titles = [...guideSource.matchAll(/^ {4}title: "([^"]+)"/gm)].map((match) => match[1]);

test("seoul station home links to the four sections", async ({ page }) => {
  const response = await page.goto("/seoul-station/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("서울역 안내");
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute("href", "https://kangdaejong.com/seoul-station/");
  for (const [href, name] of [["/seoul-station/guide/", "역 안내"], ["/seoul-station/food/", "먹을 곳"], ["/seoul-station/transport/", "교통"], ["/seoul-station/train/", "열차 시간표"]]) {
    await expect(page.locator(`main a[href="${href}"]`).filter({ hasText: name }).first()).toBeVisible();
  }
});

test("ten guide pages keep source titles and the change note", async ({ page }) => {
  expect(titles).toHaveLength(10);
  for (const [index, title] of titles.entries()) {
    const response = await page.goto(`/seoul-station/guide/${index + 1}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(title);
    await expect(page.getByText("현장 안내가 바뀔 수 있어요.")).toBeVisible();
    await expect(page.getByText("확인 날짜 2026-12-03")).toBeVisible();
  }
});

test("food page filters by category and query in the browser", async ({ page }) => {
  await page.goto("/seoul-station/food/");
  const items = page.locator("[data-food-item]");
  await expect(items).toHaveCount(625);
  await page.getByRole("radio", { name: "휴게음식점" }).click();
  const restCount = await page.locator("[data-food-item]:not([hidden])").count();
  expect(restCount).toBeGreaterThan(0);
  expect(restCount).toBeLessThan(625);
  await page.getByRole("radio", { name: "전체" }).click();
  await page.getByLabel("음식점 찾기").fill("없는가게이름xyz");
  await expect(page.locator("[data-food-empty]")).toBeVisible();
  await expect(page.locator("[data-food-count]")).toHaveText("0곳");
});

test("transport and train pages show copied source facts", async ({ page }) => {
  await page.goto("/seoul-station/transport/");
  await expect(page.locator("h1")).toHaveText("교통");
  await expect(page.getByRole("heading", { name: "지하철 첫차·막차" })).toBeVisible();
  await expect(page.getByText("05:20:30").first()).toBeVisible();
  await page.goto("/seoul-station/train/");
  await expect(page.getByRole("link", { name: "코레일 시간표 보기" })).toHaveAttribute("href", "https://www.korail.com/ticket/reserve/train-timeTable");
  await expect(page.getByText("열차 타는 곳은 역 전광판에서 확인하세요")).toBeVisible();
});
