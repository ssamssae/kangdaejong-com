// T-261219-076: 회사 홈 첫 화면 「AI 에이전트 초대장 나눔」 띠.
//   ① 소개 칸(.hero) 바로 다음, 대표 제품 바로 위에 있고 누르면 https://invite.kangdaejong.com/ 으로 간다.
//      소개 칸 안에는 두지 않는다(T-261129-039: 첫 화면 맨 위 소개 칸은 스튜디오 소개만).
//   ② 폰(360×740)과 PC(1280×800) 모두 스크롤 없이 첫 화면에 보인다 — 대종님 「잘보이는데다」.
//   ③ 360px 폭에서 가로 넘침이 없고 누르는 높이가 44px 이상이다.
//   ④ 영어 화면에서는 띠 글도 영어로 바뀐다(공용 사전).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const HREF = 'https://invite.kangdaejong.com/';
const KO_TITLE = 'AI 에이전트 초대장 나눔';
const band = page => page.locator('[data-invite-band]');

test.beforeEach(async ({ page }) => {
  // 공용 머리글(언어 단추)은 라이브가 아니라 이 저장소의 사본으로 띄운다.
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
});

test('invite band sits between the intro and the featured products and links to the invite site', async ({ page }) => {
  await page.goto('/');
  await expect(band(page)).toHaveCount(1);
  await expect(page.locator('#main-content > *').first()).toHaveClass(/hero/);
  await expect(page.locator('.hero [data-invite-band]')).toHaveCount(0);
  await expect(page.locator('.hero + .invite-slot > [data-invite-band]')).toHaveCount(1);
  // 대표 제품 앞에는 옛 홈 앵커 별칭(빈 span)만 있다 — 띠 다음 보이는 칸이 대표 제품이다(T-261222-098).
  const nextVisible = await page.locator('.invite-slot').evaluate(node => {
    let n = node.nextElementSibling;
    while (n && n.classList.contains('anchor-alias')) n = n.nextElementSibling;
    return n && n.id;
  });
  expect(nextVisible).toBe('projects');
  await expect(band(page)).toHaveAttribute('href', HREF);
  await expect(band(page)).toContainText(KO_TITLE);
  await expect(page.locator('.crossroads li')).toHaveCount(4);
});

for (const [label, size] of [['phone 360', { width: 360, height: 740 }], ['desktop 1280', { width: 1280, height: 800 }]]) {
  test(`invite band is in the first screen without scrolling (${label})`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(band(page)).toBeVisible();
    const box = await band(page).boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    await page.screenshot({ path: test.info().outputPath(`home-invite-${size.width}.png`) });
  });
}

test('invite band fits 360px without horizontal overflow and keeps a 44px tap height', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const box = await band(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('English view swaps the invite band copy', async ({ page }) => {
  await page.goto('/');
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(band(page)).toContainText('AI agent invite sharing');
  await expect(band(page)).not.toContainText(/[가-힣]/);
  await expect(band(page)).toHaveAttribute('href', HREF);
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(band(page)).toContainText(KO_TITLE);
});
