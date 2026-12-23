import { test, expect } from '@playwright/test';
import { bookStores, newBooks } from '../src/data/new-books.mjs';
// T-261223-016: 전자책 소개 쪽의 서점 단추 — 로고가 단추, 마우스를 대면 외곽선(12/22 규칙), 좁은 폭에서 넘치지 않는다.
const url = (book) => `/books/${book.slug}/`;

for (const width of [320, 390, 1440]) test(`book pages show the store logos without overflow at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 });
  for (const book of newBooks) {
    await page.goto(url(book));
    const links = page.locator('main .tb-stores a.tb-store');
    await expect(links).toHaveCount(Object.keys(book.stores).length);
    for (const [key, href] of Object.entries(book.stores)) {
      const link = page.locator(`main .tb-stores [data-store="${key}"] a.tb-store`);
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAccessibleName(`${bookStores[key].label}에서 『${book.title}』 사기`);
      const tile = await link.locator('.tb-tile').boundingBox();
      expect(tile.width).toBeGreaterThanOrEqual(44);
      expect(tile.height).toBeGreaterThanOrEqual(44);
      const icon = await link.locator('.tb-tile').evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(icon).toContain(bookStores[key].icon);
      expect((await page.request.get(bookStores[key].icon)).headers()['content-type']).toContain('image/webp');
    }
    await expect(page.locator('main')).not.toContainText('준비 중');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`${book.slug}-${width}.png`), fullPage: true });
  }
});

test.describe('with a mouse', () => {
  test.use({ hasTouch: false, isMobile: false });
  test('a store logo gets an outline on hover', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url(newBooks[0]));
    const tile = page.locator('main a.tb-store .tb-tile').first();
    const outline = () => tile.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(await outline()).toBe('none');
    await tile.hover();
    expect(await outline()).toBe('solid');
  });
});

test('store buttons and the notice switch to English', async ({ page }) => {
  await page.goto(url(newBooks[0]));
  await page.evaluate(() => localStorage.setItem('mb-lang', 'en'));
  await page.goto(`${url(newBooks[0])}?lang=en`);
  await expect(page.locator('main .tb-stores')).toContainText('YES24');
  expect((await page.locator('main .book-buy').innerText()).match(/[가-힣]/)).toBeNull();
});
