import {test, expect} from '@playwright/test';
// T-261111-007: 인사이트로 가는 길은 숨기지 않는다 — T-261222-102 부터 배너 대신 홈 「회사 이야기」의 「기록」 칸이 맡는다.
// T-261220-114: 응원 사이트(rich.kangdaejong.com) 운영 종료. 홈에 그 주소 링크가 없어야 한다.
for (const width of [320, 390, 1440]) test(`home banners keep their places at ${width}`, async ({page}) => {
  await page.setViewportSize({width, height: 900}); await page.goto('/');
  await expect(page.locator('#main-content > *').first()).toHaveClass(/hero/);
  await expect(page.locator('a[href*="rich.kangdaejong.com"]')).toHaveCount(0);
  await expect(page.getByText('왕좌 보러 가기')).toHaveCount(0);
  const notes = page.locator('.crossroads [data-road="work"]');
  await expect(notes).toBeVisible();
  await expect(notes).toContainText('인사이트');
  await expect(notes.getByRole('link')).toHaveAttribute('href', 'https://kangdaejong.com/work/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goto('/products/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
