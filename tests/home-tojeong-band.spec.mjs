// T-261207-057: 회사 홈 신년 토정 띠 한 줄.
//   ① 갈림길 4칸 바로 아래(숫자 줄 앞)에 보이고 누르면 /tojeong/ 웹 안내로 간다.
//      T-261208-062 새 판: 홈에 토스 미니앱 칸이 없어져 갈림길 4칸 바로 아래(숫자 줄 앞)로 옮겼다 — 대표 카드의 토정과 붙어 「대표 4개」로 읽히지 않게.
//      T-261220-025: 남는 판은 웹이라 띠 글은 「웹에서 1,000원」, 주소는 /tojeong/. /go/tojeong/ 다리는 기존 링크용으로 남긴다.
//      첫 화면 맨 위 소개 칸에는 띠를 두지 않는다(T-261129-039: 첫 화면 맨 위는 스튜디오 소개만).
//   ② 철 끝(2027-02-08T00:00:00+09:00)은 빌드 시점이 아니라 보는 시점 기준 — page.clock 으로 브라우저 시각을 바꿔 확인한다.
//   ③ 자바스크립트가 꺼져 있어도 띠가 보인다.
//   ④ 360px 폭에서 한 줄~두 줄 안에 들어가고 가로 넘침이 없다(띠로 스크롤한 화면 사진은 시험 출력 폴더의 home-band-360.png).
//   ⑤ 영어 화면에서는 띠 글도 영어로 바뀌고, 한국어로 돌아오면 원래 글이 된다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const END = '2027-02-08T00:00:00+09:00';
const HREF = '/tojeong/';
const KO_TITLE = '2027 토정비결 · 웹에서 1,000원';
const IN_SEASON = new Date('2026-12-07T10:00:00+09:00');
const band = page => page.locator('.season-slot [data-tojeong-band]');
// 띠가 들어가도 대표 제품 칸 제목과 대표 카드 3개는 그대로 남는다.
const expectMiniAppsIntact = async page => {
  await expect(page.locator('#projects-title')).toHaveText('대표 제품');
  await expect(page.locator('#projects .feat-card')).toHaveCount(3);
};

test.beforeEach(async ({ page }) => {
  // T-261213-065: 첫 화면 공지 팝업(NoticePopup)이 화면을 덮어 카드·단추 시험을 가린다(main 에서도 실패하던 원인) — 시험에서는 뜨자마자 닫는다.
  await page.addInitScript(() => {
    new MutationObserver(() => { const d = document.getElementById('mb-notice'); if (d && d.open) d.close(); })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
  // 공용 머리글(언어 단추)은 라이브가 아니라 이 저장소의 사본으로 띄운다.
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
});

test('band sits right under the four roads and opens the tojeong web page', async ({ page }) => {
  await page.clock.setFixedTime(IN_SEASON);
  await page.goto('/');
  await expect(page.locator('#main-content > *').first()).toHaveClass(/hero/);
  await expect(page.locator('#main-content .hero [data-tojeong-band]')).toHaveCount(0);
  await expect(page.locator('[data-tojeong-band]')).toHaveCount(1);
  await expect(band(page)).toHaveCount(1);
  await expect(page.locator('nav[aria-label="갈림길"] + .season-slot > [data-tojeong-band]')).toHaveCount(1);
  await expect(page.locator('.season-slot + .stats-row')).toHaveCount(1);
  await expect(page.locator('#projects [data-tojeong-band]')).toHaveCount(0);
  await expectMiniAppsIntact(page);
  const link = page.locator('.season-slot').getByRole('link', { name: new RegExp(KO_TITLE) });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute('href', HREF);
  await expect(link).not.toContainText(/무료|무조건|대박/);
  await link.click();
  await expect(page).toHaveURL(/\/tojeong\/$/);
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
  await expectMiniAppsIntact(page);
  if (shown) {
    await expect(band(page)).toBeVisible();
  } else {
    await expect(band(page)).toHaveCount(0);
    await expect(page.locator(`[data-tojeong-band][href="${HREF}"]`)).toHaveCount(0);
    await expect(page.locator('#main-content > *').first()).toHaveClass(/hero/);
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
  await band(page).scrollIntoViewIfNeeded();
  await expect(band(page)).toBeVisible();
  await expect(band(page)).toBeInViewport();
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
  await expect(band(page)).toContainText('2027 Tojeong Fortune · 1,000 won on the web');
  await expect(band(page)).not.toContainText(/[가-힣]/);
  await expect(band(page)).toHaveAttribute('href', HREF);
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(band(page)).toContainText(KO_TITLE);
});
