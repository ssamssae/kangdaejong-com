// T-261216-125: 회사 홈의 회사 노래 칸 — 대종님 12/16 「홈페이지에 박아도 좋을듯 유튜브영상 재생되게 띄워놓고 회사노래」.
//   유튜브 자체는 부르지 않는다(가짜 응답). 자리·주소·오류 153 막는 속성·16:9 비율·가로 넘침만 본다. 실제 재생은 배포 뒤 브라우저로 확인한다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player</title>' }));
});

// 크기가 바뀌는 중에는 getBoundingClientRect 가 줄어든 값을 준다 — 자리는 배치 값(offsetTop·offsetHeight)으로 잰다.
const layout = (stage) => stage.evaluate((el) => { let top = 0; for (let n = el; n; n = n.offsetParent) top += n.offsetTop; return { top, height: el.offsetHeight, header: document.querySelector('mb-header').offsetHeight }; });
const widthAt = async (page, stage, y) => { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(150); return (await stage.boundingBox()).width; };

for (const width of [360, 820, 1440]) test(`company song player sits between the numbers and the picks at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('.stats-row + #song')).toHaveCount(1);
  await expect(page.locator('#song + #projects')).toHaveCount(1);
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
  // 무대를 화면 가운데에 두면 꽉 찬 크기다 — 화면 폭을 다 채우고, 영상은 머리말 아래에 통째로 들어온다.
  const stage = page.locator('#song .song-stage');
  const at = await layout(stage);
  const full = await widthAt(page, stage, at.top - Math.max(at.header, (900 - at.height) / 2));
  expect(Math.abs(full - width)).toBeLessThan(1);
  const box = await player.boundingBox();
  expect(box.height).toBeLessThanOrEqual(900 - at.header + 1);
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

test('company song grows to full width on scroll and shrinks again', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const stage = page.locator('#song .song-stage');
  const { top, height, header } = await layout(stage);
  const entering = await widthAt(page, stage, top - 900 + height * 0.3);
  const full = await widthAt(page, stage, top - header);
  const leaving = await widthAt(page, stage, top + height * 0.7);
  expect(full).toBeGreaterThan(1430);
  expect(entering).toBeLessThan(full * 0.85);
  expect(leaving).toBeLessThan(full * 0.85);
});

test('company song stays full width when the visitor asks for less motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player</title>' }));
  await page.goto('/');
  expect((await page.locator('#song .song-stage').boundingBox()).width).toBeGreaterThan(1430);
  await context.close();
});
