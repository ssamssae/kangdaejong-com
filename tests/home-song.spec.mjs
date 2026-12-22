// T-261216-125: 회사 홈의 회사 노래 칸 — 대종님 12/16 「홈페이지에 박아도 좋을듯 유튜브영상 재생되게 띄워놓고 회사노래」.
//   유튜브 자체는 부르지 않는다(가짜 응답). 자리·주소·오류 153 막는 속성·16:9 비율·가로 넘침만 본다. 실제 재생은 배포 뒤 브라우저로 확인한다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player</title>' }));
});

// 크기가 바뀌는 중에는 getBoundingClientRect 가 줄어든 값을 준다 — 자리는 배치 값(offsetTop·offsetHeight)으로 잰다.
const layout = (player) => player.evaluate((el) => { let top = 0; for (let n = el; n; n = n.offsetParent) top += n.offsetTop; return { top, height: el.offsetHeight, header: document.querySelector('mb-header').offsetHeight }; });
const widthAt = async (page, player, y) => { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(150); return (await player.boundingBox()).width; };

for (const [width, height] of [[360, 740], [820, 1100], [1440, 800], [2560, 1300]]) test(`company song player sits between the logo shelf and the company links at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.locator('#shelf + #song')).toHaveCount(1);
  await expect(page.locator('#song + .paths')).toHaveCount(1);
  await expect(page.locator('#song h2')).toHaveText('마이너스에서 시작해도 괜찮아');
  const player = page.locator('#song iframe');
  await expect(player).toHaveCount(1);
  await player.scrollIntoViewIfNeeded();
  await expect(player).toBeVisible();
  const src = new URL(await player.getAttribute('src'));
  expect(src.origin + src.pathname).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/);
  // 소리가 있는 영상이라 저절로 틀지 않는다.
  expect(src.searchParams.has('autoplay')).toBe(false);
  await expect(player).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  await expect(player).toHaveAttribute('allow', /fullscreen/);
  await expect(player).toHaveAttribute('title', /회사 노래/);
  // T-261216-134: 큰 모니터에서도 화면을 덮지 않는다 — 다른 칸과 같은 본문 폭 안, 높이는 화면의 절반 이하(대종님 「너무크다」).
  const at = await layout(player);
  await widthAt(page, player, at.top - (height - at.height) / 2);
  const box = await player.boundingBox();
  const column = await page.locator('#projects').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(column.x - 1);
  expect(box.x + box.width).toBeLessThanOrEqual(column.x + column.width + 1);
  expect(box.height).toBeLessThanOrEqual(height / 2);
  expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('company song title follows the KO·EN switch', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => { const d = document.getElementById('mb-notice'); if (d && d.open) d.close(); })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
  await page.goto('/');
  await page.locator('mb-header').getByRole('button', { name: /EN|English|영어/ }).first().click();
  await expect(page.locator('#song h2')).toHaveText("It's Okay to Start from Minus");
  await expect(page.locator('#song p')).not.toContainText(/[가-힣]/);
});

test('company song grows a little on scroll and shrinks again', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const player = page.locator('#song .song-player');
  const { top, height } = await layout(player);
  const entering = await widthAt(page, player, top - 900 + height * 0.2);
  const full = await widthAt(page, player, top - (900 - height) / 2);
  const leaving = await widthAt(page, player, top + height * 0.8);
  expect(Math.abs(full - await player.evaluate((el) => el.offsetWidth))).toBeLessThan(1);
  expect(entering).toBeLessThan(full * 0.95);
  expect(leaving).toBeLessThan(full * 0.95);
});

test('company song keeps its size when the visitor asks for less motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player</title>' }));
  await page.goto('/');
  const player = page.locator('#song .song-player');
  expect(Math.abs((await player.boundingBox()).width - await player.evaluate((el) => el.offsetWidth))).toBeLessThan(1);
  await context.close();
});
