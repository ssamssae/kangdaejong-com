import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`노래찾기 app row links only to the live App Store page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // T-261208-062: 앱 줄은 홈에서 /products/#apps 로 옮겼다.
    await page.goto('/products/');
    const row = page.locator('#apps .p-row').filter({ has: page.getByRole('heading', { name: '노래찾기', exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('음악 제목');
    await expect(row.locator('.p-meta')).toContainText('iPhone');
    await expect(row.locator('a')).toHaveCount(2);
    await expect(row.getByRole('link', { name: '노래찾기 앱 안내·지원' })).toHaveAttribute('href', '/support-noraechatgi/');
    const link = row.getByRole('link', { name: '노래찾기 App Store' });
    await expect(link).toHaveAttribute('href', 'https://apps.apple.com/kr/app/id6820080312?pt=128771490&ct=homepage&mt=8');
    const [headingBox, linkBox] = await Promise.all([row.getByRole('heading', { name: '노래찾기', exact: true }).boundingBox(), link.boundingBox()]);
    expect(Math.abs(linkBox.x - headingBox.x)).toBeLessThan(2);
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
