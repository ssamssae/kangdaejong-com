// T-261226-166: 홈·제품 쪽의 「노래와 이모티콘」 칸과 /shimpyo/·/line/ 목록 쪽.
import { expect, test } from '@playwright/test';
import { ALBUMS, PLAYLIST_ALL, songCount } from '../src/data/shimpyo-songs.mjs';
import { LINE_GROUPS, linePacks, lineTotals } from '../src/data/line-packs.mjs';

const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
// 화면 밖 그림은 늦게 부른다. 끝까지 내려 모두 부른 뒤 깨진 그림이 없는지 본다.
const allPicturesLoad = async (page) => {
  await page.locator('main img').evaluateAll((imgs) => imgs.forEach((img) => { img.loading = 'eager'; }));
  await expect.poll(() => page.locator('main img').evaluateAll((imgs) => imgs.filter((img) => !img.complete || !img.naturalWidth).map((img) => img.src))).toEqual([]);
};

for (const route of ['/', '/products/']) {
  for (const width of [320, 390, 1280]) {
    test(`${route} shows the two lists at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(route);
      const music = page.locator('#lists [data-own-list="shimpyo"]');
      const line = page.locator('#lists [data-own-list="line"]');
      await expect(music.locator('a.own-main')).toHaveAttribute('href', PLAYLIST_ALL);
      await expect(music).toContainText(`${songCount}곡`);
      await expect(music.locator('a.own-more')).toHaveAttribute('href', '/shimpyo/');
      await expect(line.locator('a.own-main')).toHaveAttribute('href', '/line/');
      await expect(line).toContainText(`${lineTotals.packs}묶음`);
      expect(await line.locator('a.own-more').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(['/line/#ko', '/line/#ja']);
      // 두 개는 잡탕 모음에 다시 나오지 않는다.
      await expect(page.locator(':is(#shelf,#misc) :is([data-product-id="shimpyo"],[data-product-id="shimi-sticker"])')).toHaveCount(0);
      await noSideScroll(page);
    });
  }
}

for (const width of [320, 390, 768, 1280]) {
  test(`/line/ lists every pack at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    expect((await page.goto('/line/'))?.status()).toBe(200);
    for (const g of LINE_GROUPS) {
      const packs = page.locator(`#${g.key} a.pack`);
      expect(await packs.evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(linePacks.filter((p) => p.group === g.key).map((p) => p.href));
      for (const [n, p] of g.packs.entries()) {
        await expect(packs.nth(n)).toContainText(p.ko);
        if (p.ja) await expect(packs.nth(n).locator('[lang=ja]')).toHaveText(p.ja);
        await expect(packs.nth(n)).toContainText(`${p.count}개`);
        await expect(packs.nth(n)).toContainText('판매 중');
      }
    }
    await allPicturesLoad(page);
    await noSideScroll(page);
  });

  test(`/shimpyo/ lists every album and song at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    expect((await page.goto('/shimpyo/'))?.status()).toBe(200);
    await expect(page.locator('a.play-banner')).toHaveAttribute('href', PLAYLIST_ALL);
    await expect(page.locator('a.play-banner')).toBeInViewport();
    expect(await page.locator('[data-album]').evaluateAll((nodes) => nodes.map((n) => [n.dataset.album, n.querySelectorAll('[data-song]').length]))).toEqual(ALBUMS.map((a) => [a.key, a.songs.length]));
    expect(await page.locator('[data-song]').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(ALBUMS.flatMap((a) => a.songs.map((s) => s.href)));
    await allPicturesLoad(page);
    await noSideScroll(page);
  });
}

test('animated packs move only when the visitor has not asked for less motion', async ({ page }) => {
  for (const [reducedMotion, moving] of [['no-preference', true], ['reduce', false]]) {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/line/');
    const face = page.locator('#ko a.pack[data-pack="38842404"] .pack-face');
    await face.scrollIntoViewIfNeeded();
    await expect.poll(() => face.evaluate((img) => img.currentSrc)).toMatch(moving ? /-move\.webp$/ : /38842404\.webp$/);
  }
});

test('both lists read in English after the language switch', async ({ page }) => {
  for (const route of ['/line/', '/shimpyo/']) {
    await page.goto(route);
    await page.locator('mb-header .lang-button[data-lang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // 일본어 이름은 그대로 두고, 한글은 남지 않는다.
    await expect.poll(() => page.locator('main').evaluate((main) => (main.innerText.match(/[가-힣]+/g) || []))).toEqual([]);
  }
});
