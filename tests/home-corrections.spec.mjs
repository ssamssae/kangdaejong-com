// 홈 바로잡기(home corrections) — CI 「Homepage icon consumer regression」 단계가 이 파일을 `--grep 'home corrections'` 로 돈다(.github/workflows/site-release.yml).
// T-261208-062 새 판: 옛 홈(앱 줄 13개) 대신 새 자리에서 같은 약속을 본다.
//   ① 접은 문의노트가 홈에 안 보임 ② 제품 그림 소비자 — 홈 큰 제품, /products/#main 웹 서비스·#misc 문 연 약국, /now/#dropped 메모요·노래찾기(T-261220-142 12/20 판매 중지)가 정본(catalog.json) 별칭 주소에서 오고 실제로 열림(T-261222-102)
//   ③ 홈과 /organization/ 이 같은 바탕·글꼴·본문 폭 ④ /organization/ 제목 강조색·사업자 번호·가로 넘침 없음 ⑤ 연락 = 공용 꼬리말.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { rgb } from './brand-colors.mjs';
import { groupItems, products } from '../src/lib/catalog.mjs';

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
  await page.route('https://kangdaejong.com/brand/products/*.webp', (route) => route.fulfill({ path: fileURLToPath(new URL('../public' + new URL(route.request().url()).pathname, import.meta.url)) }));
});

for (const width of [390, 1440]) test(`home corrections and organization tone at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('main')).not.toContainText('문의노트');
  const loads = async (image) => { await image.scrollIntoViewIfNeeded(); await expect.poll(() => image.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true); };
  for (const p of groupItems('main')) {
    const card = page.locator(`#projects .mb-card[data-product-id="${p.id}"]`);
    if (p.icon) {
      const image = card.locator('img.p-mark');
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAttribute('src', p.icon);
      if (p.icon2x) await expect(image).toHaveAttribute('srcset', `${p.icon}, ${p.icon2x} 2x`);
      await loads(image);
    } else {
      await expect(card.locator('img')).toHaveCount(0);
      await expect(card.locator('.p-letter')).toHaveCount(1);
    }
  }
  const home = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, width: document.querySelector('main').getBoundingClientRect().width }));
  await loads(page.locator('#projects [data-main="bridge"] img.p-mark'));
  const assertProductIcon = async (section, name) => {
    const p = products.find((x) => x.name === name);
    const row = page.locator(`${section} :is([data-product-id="${p.id}"], [data-dropped-id="${p.id}"])`);
    await expect(row).toContainText(name);
    const image = row.locator('img.p-mark');
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute('src', p.icon || 'missing-icon');
    await loads(image);
  };
  await page.goto('/products/');
  for (const name of ['2027 신년 토정비결', '첫이름']) await assertProductIcon('#main', name);
  for (const name of ['문 연 약국']) await assertProductIcon('#misc', name);
  await page.goto('/now/#dropped');
  for (const name of ['메모요', '노래찾기']) await assertProductIcon('#dropped', name);
  await page.goto('/organization/');
  const company = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, width: document.querySelector('main').getBoundingClientRect().width }));
  expect(company).toEqual(home);
  await expect(page.locator('h1 span')).toHaveCSS('color', rgb('light', '--accent'));
  await expect(page.locator('dl')).toContainText('878-21-02478');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath(`organization-${width}.png`), fullPage: true });
});

// T-261120-020: 홈의 「이야기를 나눠요」「잠깐 쉬어가기」 칸은 없고 연락은 공용 꼬리말이 맡는다. 새 판 메뉴에는 「연락」이 없어 옛 링크 /#contact 로 확인한다.
test('home corrections: the contact strip and pause corner are gone and #contact lands on the shared footer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.locator('main')).not.toContainText(/이야기를 나눠요|잠깐 쉬어가기/);
  await expect(page.locator('main .contact-section, main .pause-details, main #mood')).toHaveCount(0);
  await expect(page.locator('mb-footer#contact a[href="mailto:minusbetastudio@gmail.com"]')).toBeVisible();
  await page.goto('/#contact');
  await expect(page).toHaveURL(/\/#contact$/);
  await expect(page.locator('mb-footer')).toBeInViewport();
  for (const id of ['company', 'choso']) await expect(page.locator(`#${id}`)).toBeAttached();
});
