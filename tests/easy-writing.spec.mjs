import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test('쉬운 글 검사기 /privacy-easy-writing/ renders the no-send, no-storage policy', async ({ page }) => {
  const response = await page.goto('/privacy-easy-writing/');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('쉬운 글 검사기 개인정보 처리 안내');
  const main = page.locator('main');
  await expect(main).toContainText('검사는 이용자의 컴퓨터 안에서만 합니다. 글을 운영자나 다른 서버로 보내지 않습니다.');
  await expect(main).toContainText('글과 검사 결과를 저장하지 않습니다.');
  await expect(main).toContainText('activeTab');
  await expect(main).toContainText('scripting');
  await expect(main).toContainText('운영자: 마이너스베타스튜디오 (대표 강대종)');
  await expect(main).toContainText('적용일: 2026년 11월 22일');
  await expect(main.getByRole('link', { name: 'minusbetastudio@gmail.com' }).first()).toHaveAttribute('href', 'mailto:minusbetastudio@gmail.com');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/privacy-easy-writing/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

// T-261122-018: 「만드는 도구」 카드 — T-261222-102 부터 /products/ 「잡탕 모음」의 로고 하나. 이름·한 줄은 정본(catalog.json) 값.
// T-261129-055: 아이콘은 앱 이름 첫 글자 「쉬」(공용 목록 easy-writing 그림, 주소는 그대로).
import catalog from '../public/brand/products/catalog.json' with { type: 'json' };
const entry = catalog.products.find(p => p.id === 'easy-writing');
for (const width of [390, 1440]) test(`products lists the 쉬운 글 검사기 Chrome extension at ${width}px`, async ({ page }) => {
  await page.route('https://kangdaejong.com/brand/products/*.webp', route => route.fulfill({ path: fileURLToPath(new URL('../public' + new URL(route.request().url()).pathname, import.meta.url)) }));
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/products/#misc');
  const link = page.locator('#misc').getByRole('link', { name: `쉬운 글 검사기 ${entry.oneLine}` });
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('data-product-id', 'easy-writing');
  await expect(link).toHaveAttribute('href', 'https://chromewebstore.google.com/detail/annognjibpjomgopeakkbcnbabgpbpol');
  const icon = link.locator('img.p-mark');
  await expect(icon).toHaveAttribute('src', 'https://kangdaejong.com/brand/products/easy-writing.webp');
  await expect(icon).toHaveAttribute('srcset', 'https://kangdaejong.com/brand/products/easy-writing.webp, https://kangdaejong.com/brand/products/easy-writing@2x.webp 2x');
  await link.scrollIntoViewIfNeeded();
  await expect.poll(() => icon.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
  const inner = await link.evaluate(el => [...el.querySelectorAll('*')].every(child => { const r = child.getBoundingClientRect(), c = el.getBoundingClientRect(); return r.left >= c.left - 0.5 && r.right <= c.right + 0.5; }));
  expect(inner).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
