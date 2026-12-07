// T-261207-057: 회사 홈 첫 화면 신년 토정 띠 한 줄.
//   ① 소개 칸 맨 위에 보이고 누르면 /go/tojeong/?src=home 으로 간다.
//   ② 철 끝(2027-02-08T00:00:00+09:00)은 빌드 시점이 아니라 보는 시점 기준 — page.clock 으로 브라우저 시각을 바꿔 확인한다.
//   ③ 자바스크립트가 꺼져 있어도 띠가 보인다.
//   ④ 360px 폭에서 한 줄~두 줄 안에 들어가고 가로 넘침이 없다(첫 화면 사진은 시험 출력 폴더의 home-band-360.png).
//   ⑤ 영어 화면에서는 띠 글도 영어로 바뀌고, 한국어로 돌아오면 원래 글이 된다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const END = '2027-02-08T00:00:00+09:00';
const HREF = '/go/tojeong/?src=home';
const KO_TITLE = '2027 토정비결 · 토스에서 990원';
const IN_SEASON = new Date('2026-12-07T10:00:00+09:00');
const band = page => page.locator('#main-content .intro [data-tojeong-band]');

test.beforeEach(async ({ page }) => {
  // 공용 머리글(언어 단추)은 라이브가 아니라 이 저장소의 사본으로 띄운다.
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
});

test('band sits at the top of the intro and opens the tojeong bridge with src=home', async ({ page }) => {
  await page.clock.setFixedTime(IN_SEASON);
  await page.goto('/');
  await expect(page.locator('#main-content > *').first()).toHaveClass(/intro/);
  await expect(page.locator('#main-content .intro > *').first()).toHaveAttribute('data-tojeong-band', '');
  await expect(band(page)).toHaveCount(1);
  const link = page.getByRole('link', { name: new RegExp(KO_TITLE) });
  await expect(link).toBeVisible();
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute('href', HREF);
  await expect(link).not.toContainText(/무료|무조건|대박/);
  await link.click();
  await expect(page).toHaveURL(/\/go\/tojeong\/\?src=home$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2027 신년 토정비결');
});

test('the built page always carries the band, so hiding is decided at view time', async ({ page }) => {
  const html = await (await page.request.get('/')).text();
  expect(html).toContain('data-tojeong-band');
  expect(html).toContain(`href="${HREF}"`);
  expect(html).toContain(`data-end="${END}"`);
});

for (const [label, time, shown] of [
  ['one millisecond before the season end', new Date(Date.parse(END) - 1), true],
  ['exactly at the season end', new Date(END), false],
  ['well after the season end', new Date('2027-03-01T09:00:00+09:00'), false],
]) test(`band ${shown ? 'shows' : 'hides'} ${label}`, async ({ page }) => {
  await page.clock.setFixedTime(time);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  if (shown) {
    await expect(band(page)).toBeVisible();
  } else {
    await expect(band(page)).toHaveCount(0);
    await expect(page.locator(`a[href="${HREF}"]`)).toHaveCount(0);
    await expect(page.locator('#main-content > *').first()).toHaveClass(/intro/);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('band still shows in season', async ({ page }) => {
    await page.goto('/');
    await expect(band(page)).toBeVisible();
    await expect(band(page)).toHaveAttribute('href', HREF);
    await expect(band(page)).toContainText(KO_TITLE);
  });
});

test('band fits one or two lines at 360px without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.setFixedTime(IN_SEASON);
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(band(page)).toBeVisible();
  const lines = await band(page).evaluate(node => {
    const range = document.createRange();
    const tops = new Set();
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (!text.textContent.trim() || text.parentElement.closest('[aria-hidden="true"]')) continue;
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
    }
    return tops.size;
  });
  expect(lines).toBeGreaterThanOrEqual(1);
  expect(lines).toBeLessThanOrEqual(2);
  const box = await band(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('home-band-360.png') });
});

test('English view swaps the band copy and Korean view restores it', async ({ page }) => {
  await page.clock.setFixedTime(IN_SEASON);
  await page.goto('/');
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(band(page)).toContainText('2027 Tojeong Fortune · 990 won in Toss');
  await expect(band(page)).not.toContainText(/[가-힣]/);
  await expect(band(page)).toHaveAttribute('href', HREF);
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(band(page)).toContainText(KO_TITLE);
});
