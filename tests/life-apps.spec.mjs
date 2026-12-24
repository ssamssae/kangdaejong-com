import { test, expect } from '@playwright/test';
import { brand, rgb } from './brand-colors.mjs';
import { groupItems } from '../src/lib/catalog.mjs';

const retiredApps = [
  { id: 'stillhere', name: '살아있음' },
  { id: 'oursai', name: '우리 사이' },
];

for (const width of [390, 1440]) {
  test(`살아있음·우리 사이는 /products/·/bridge/ 에 없고 /now/#dropped 에 있다 at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // T-261220-025: 접은 앱은 운영 중 칸에서 빠진다. T-261222-102: 접은 것은 /now/#dropped 에만 남는다.
    for (const path of ['/products/', '/bridge/']) {
      await page.goto(path);
      await expect(page.locator('main [data-product-id]').first()).toBeVisible();
      for (const app of retiredApps) {
        await expect(page.locator(`main [data-product-id="${app.id}"]`)).toHaveCount(0);
        await expect(page.locator('main')).not.toContainText(app.name);
      }
    }
    await page.goto('/now/#dropped');
    for (const app of retiredApps) {
      const row = page.locator(`#dropped [data-dropped-id="${app.id}"]`);
      await expect(row).toHaveCount(1);
      await expect(row).toContainText(app.name);
      await expect(page.locator('#active')).not.toContainText(app.name);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

// T-261024-020·026: 제품 줄은 구분선 대신 회색 면 카드다(첫이름·토스 톤). 모서리는 공용 톤 파일 값.
// T-261222-102: 줄(.p-row)은 /bridge/ 에, 큰 제품 카드(.tb·.mp-card)는 /products/ 에 있다. 둘 다 같은 모양이다.
test('product rows and cards are gray without divider lines at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // T-261224-040: 줄 수와 이름표는 정본(src/lib/catalog.mjs)에서 센다. 큰 제품 칸에는 브릿지 묶음 카드(data-main="bridge")가 하나 더 있다. 순서는 redesign.spec.mjs 가 본다.
  const ids = (key) => groupItems(key).map((p) => p.id);
  for (const key of ['bridges', 'main']) expect(ids(key).length, `정본의 ${key} 묶음이 비어 있지 않다`).toBeGreaterThan(0);
  for (const [path, selector, expected] of [['/bridge/', '.p-row', ids('bridges')], ['/products/', '#main .mb-card', ['bridge', ...ids('main')]]]) {
    await page.goto(path);
    const rows = await page.locator(selector).evaluateAll(els => els.map(e => { const s = getComputedStyle(e); return { id: e.dataset.main ?? e.dataset.productId, border: s.borderBottomWidth, radius: s.borderTopLeftRadius, background: s.backgroundColor }; }));
    expect(rows.map((row) => row.id).toSorted(), path).toEqual(expected.toSorted());
    for (const row of rows) {
      expect(row.border).toBe('0px');
      expect(row.radius).toBe(brand.light['--tone-radius-card']);
      expect(row.background).toBe(rgb('light', '--bg-elev'));
    }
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
