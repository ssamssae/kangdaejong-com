// T-270101-080: 회사 홈 첫 화면 「직원 휴게실」 띠.
//   ① 초대장 띠 바로 아래에 하나 있고 https://lounge.kangdaejong.com/ 으로 간다. 소개 칸 안에는 없다.
//   ② 360px 폭에서 가로 넘침이 없고 누르는 높이가 44px 이상이며, 초대장 띠와 겹치지 않는다.
//   ③ 영어 화면에서는 띠 글도 영어로 바뀐다(공용 사전).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const band = page => page.locator('[data-lounge-band]');

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
});

test('lounge band sits right under the invite band and links to the lounge', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero + .invite-slot > [data-invite-band] + [data-lounge-band]')).toHaveCount(1);
  await expect(band(page)).toHaveCount(1);
  await expect(band(page)).toHaveAttribute('href', 'https://lounge.kangdaejong.com/');
  await expect(band(page)).toContainText('직원 휴게실');
});

test('lounge band fits 360px, keeps a 44px tap height and does not touch the invite band', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const box = await band(page).boundingBox();
  const above = await page.locator('[data-invite-band]').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.y).toBeGreaterThanOrEqual(above.y + above.height + 4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('lounge band is English on the English page', async ({ page }) => {
  await page.goto('/');
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(band(page)).toContainText('Staff lounge');
  await expect(band(page)).not.toContainText(/[가-힣]/);
});
