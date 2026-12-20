import {test, expect} from '@playwright/test';
// T-261111-007: 인사이트 배너는 숨기지 않고 「만들며 배운 것」 자리에 둔다 — T-261208-062 부터 /products/ 「책·콘텐츠」 칸.
// T-261220-114: 응원 사이트(rich.kangdaejong.com) 운영 종료. 홈에 그 주소 링크가 없어야 한다.
for (const width of [320, 390, 1440]) test(`home banners keep their places at ${width}`, async ({page}) => {
  await page.setViewportSize({width, height: 900}); await page.goto('/');
  await expect(page.locator('#main-content > *').first()).toHaveClass(/hero/);
  await expect(page.locator('a[href*="rich.kangdaejong.com"]')).toHaveCount(0);
  await expect(page.getByText('왕좌 보러 가기')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goto('/products/');
  await expect(page.locator('.insight-banner')).toHaveCount(1);
  await expect(page.locator('#content .insight-banner')).toHaveCount(1);
  await expect(page.getByRole('link', {name: '인사이트 모아보기'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
