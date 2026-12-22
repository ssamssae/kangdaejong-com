import { test, expect } from '@playwright/test';
import { brand, rgb } from './brand-colors.mjs';

const retiredApps = [
  { id: 'stillhere', name: '살아있음' },
  { id: 'oursai', name: '우리 사이' },
];

for (const width of [390, 1440]) {
  test(`살아있음·우리 사이는 /products/ #apps 에 없고 #retired 에 있다 at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // T-261208-062: 앱 줄은 홈에서 /products/#apps 로 옮겼다.
    // T-261220-025: 접은 앱은 #apps 에서 빠지고 #retired 에만 남는다.
    await page.goto('/products/');
    for (const app of retiredApps) {
      await expect(page.locator('#apps .p-row').filter({ has: page.getByRole('heading', { name: app.name, exact: true }) })).toHaveCount(0);
      await expect(page.locator(`#apps .p-row[data-product-id="${app.id}"]`)).toHaveCount(0);
      await expect(page.locator(`#retired .p-row[data-product-id="${app.id}"]`)).toHaveCount(1);
      await expect(page.locator(`#retired .p-row[data-product-id="${app.id}"] h3`)).toHaveText(app.name);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

// T-261024-020·026: 앱 줄은 구분선 대신 회색 면 카드다(첫이름·토스 톤). 모서리는 공용 톤 파일 값.
// T-261222-102: 휴대폰 앱이 0개라 #apps 에는 줄이 없다. 같은 부품을 쓰는 공개 도구 칸으로 본다.
test('app rows are gray cards without divider lines at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/products/');
  const rows = await page.locator('#open-tools .p-row').evaluateAll(els => els.map(e => { const s = getComputedStyle(e); return { border: s.borderBottomWidth, radius: s.borderTopLeftRadius, background: s.backgroundColor }; }));
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(row.border).toBe('0px');
    expect(row.radius).toBe(brand.light['--tone-radius-card']);
    expect(row.background).toBe(rgb('light', '--bg-elev'));
  }
});

test('우리 사이 intro note shows service end and support link, with no store links', async ({ page }) => {
  await page.goto('/our-sai/');
  const note = page.locator('.note');
  await expect(note).toContainText('서비스 종료');
  await expect(note.locator('a[href="/our-sai/support/"]')).toHaveCount(1);
  await expect(note.getByRole('link', { name: 'App Store' })).toHaveCount(0);
  await expect(note.getByRole('link', { name: 'Google Play' })).toHaveCount(0);
  await expect(note).not.toContainText('정식 다운로드는 아직');
  await expect(note).not.toContainText('준비하고 있어요');
});
