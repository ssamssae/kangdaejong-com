import { test, expect } from '@playwright/test';
import { bookStores, newBooks } from '../src/data/new-books.mjs';
// T-261223-016: 전자책 소개 쪽의 서점 단추 — 로고가 단추, 마우스를 대면 외곽선(12/22 규칙), 좁은 폭에서 넘치지 않는다.
const url = (book) => `/books/${book.slug}/`;

// T-270101-041: 260·195 = 아이폰 사파리에서 150·200%로 크게 키운 폭. 여기서 「교보문고」가 화면 밖으로 나갔다.
for (const width of [195, 260, 320, 390, 1440]) test(`book pages show the store logos without overflow at ${width}`, async ({ page }, info) => {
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
      const icon = link.locator('.tb-tile img');
      await expect(icon).toHaveAttribute('src', bookStores[key].icon);
      expect(await icon.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
      expect((await page.request.get(bookStores[key].icon)).headers()['content-type']).toContain('image/webp');
    }
    // T-261226-148: 아직 책이 없는 서점은 링크 없이 「준비 중」으로만 보인다.
    const soon = page.locator('main .tb-stores .tb-store--soon');
    await expect(soon).toHaveCount(book.soonStores.length);
    for (const key of book.soonStores) {
      const item = page.locator(`main .tb-stores [data-store="${key}"]`);
      await expect(item).toHaveText(`${bookStores[key].label}준비 중`);
      await expect(item.locator('a')).toHaveCount(0);
      expect((await page.request.get(bookStores[key].icon)).headers()['content-type']).toContain('image/webp');
    }
    await expect(page.locator('main').getByText('준비 중')).toHaveCount(book.soonStores.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`${book.slug}-${width}.png`), fullPage: true });
  }
});

// T-270101-041: 크게 키운 폭에서 홈 대표 제품·무료 책·듬뿍 안내·지금까지 쪽의 글이 칸과 화면 밖으로 안 나간다.
for (const width of [195, 260]) test(`글이 칸 밖으로 안 나간다 — 폭 ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 700 });
  for (const path of ['/', '/books/', '/terran/', '/now/']) {
    await page.goto(path);
    const spilled = await page.evaluate(() => [...document.querySelectorAll('main a[class]')]
      .filter((a) => a.clientWidth && a.scrollWidth > a.clientWidth + 2)
      .map((a) => a.innerText.trim().slice(0, 20)));
    expect(spilled, path).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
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
  await expect(page.locator('main .tb-stores')).toContainText('Kyobo Book Centre');
  expect((await page.locator('main .book-buy').innerText()).match(/[가-힣]/)).toBeNull();
});
