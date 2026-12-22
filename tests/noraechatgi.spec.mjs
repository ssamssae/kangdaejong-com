import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

for (const width of [390, 1440]) {
  test(`노래찾기 dropped row keeps only the support link at ${width}px`, async ({ page }) => {
    await page.route('https://kangdaejong.com/brand/products/*.webp', route => route.fulfill({ path: fileURLToPath(new URL('../public' + new URL(route.request().url()).pathname, import.meta.url)) }));
    await page.setViewportSize({ width, height: 900 });
    // T-261220-142: 12/20 앱스토어 판매를 멈췄다 — 줄은 「접은 것」(T-261222-102 부터 /now/#dropped)으로 가고, 이미 받은 사람을 위한 「앱 안내·지원」만 남는다.
    await page.goto('/now/#dropped');
    const row = page.locator('#dropped [data-dropped-id="noraechatgi"]');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('노래찾기');
    await expect(row).toContainText('음악 제목');
    await expect(page.locator('#active')).not.toContainText('노래찾기');
    await expect(row.locator('a')).toHaveCount(1);
    await expect(row.getByRole('link', { name: '노래찾기 앱 안내·지원' })).toHaveAttribute('href', '/support-noraechatgi/');
    await expect(row.locator('a[href*="apps.apple.com"]')).toHaveCount(0);
    const image = row.locator('img');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const path of ['/privacy-noraechatgi/', '/support-noraechatgi/']) {
  test(`노래찾기 ${path} renders`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toContainText('노래찾기');
    // T-261208-062: 지원 쪽은 공용 틀(AppSupport) — 처리방침 줄 단추가 있다. 처리방침 쪽은 예전 안내 메뉴 그대로.
    if (path === '/support-noraechatgi/') await expect(page.locator('[data-app-privacy]')).toHaveAttribute('href', '/privacy-noraechatgi/');
    else await expect(page.getByRole('navigation', { name: '노래찾기 안내' }).getByRole('link')).toHaveCount(2);
  });
}
