import { test, expect } from '@playwright/test';
import { paidServices } from '../src/data/paid-services.mjs';

// T-261219-091: 토정 소개 쪽(/tojeong/)에서 토스 미니앱 칸(tossApp)을 뺀 뒤에도 웹 이용 칸이 빈칸 없이 그려진다.
const service = paidServices.find(item => item.slug === 'tojeong');

test('tojeong service page has no Toss mini-app block and still shows the web start links', async ({ page }) => {
  expect(service.tossApp).toBeUndefined();
  const response = await page.goto('/tojeong/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(service.name);
  await expect(page.locator('main')).toContainText(service.description);
  await expect(page.locator('main')).toContainText('어떤 내용을 받나요?');
  await expect(page.locator('main')).toContainText('이용하기');
  await expect(page.locator('[data-service-start]')).toHaveAttribute('href', service.start);
  await expect(page.locator('[data-service-sample]')).toHaveAttribute('href', service.sample);
  await expect(page.locator('[data-service-history]')).toHaveAttribute('href', service.history);
  await expect(page.locator('#toss-app-title')).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toContain('intoss://');
  expect(html).not.toContain('tossminiapp.com');
  expect(html).not.toContain('토스 앱에서는 지금 볼 수 있어요');
  expect(html).not.toContain('토스 앱에서 열기');
  const text = await page.locator('main').innerText();
  expect(text.trim().length).toBeGreaterThan(80);
  expect(text).toContain('1년 풀이는 2026년 12월 31일까지 1,000원이고, 2027년 1월 1일부터 2,000원이에요');
});
