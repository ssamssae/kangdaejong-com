// T-261208-062·T-261222-098 회사 홈 새 판 — 홈(대표 3개·로고 선반·회사 이야기 4칸)·/products/(묶음 6개)·/now/(자동 목록)·앱 지원 한 틀·새 메뉴.
// 기대값은 모두 제품 정본(public/brand/products/catalog.json)에서 센다 — 화면 글을 시험에 손으로 베끼지 않는다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { counts, featured, groupItems, products, shelf, shelfHref, GROUPS } from '../src/lib/catalog.mjs';
import { appSupport } from '../src/data/app-support.mjs';

const c = counts();
const shownLive = products.filter((p) => p.status !== 'retired' && !p.hidden);

test.beforeEach(async ({ page }) => {
  // 공용 머리말은 운영 주소에서 읽는다 — 시험은 이 가지의 파일을 쓴다(새 메뉴).
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
});

const noSideScroll = async (page) => {
  const d = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  expect(d.sw).toBeLessThanOrEqual(d.w);
};

for (const width of [390, 1440]) {
  test(`home ${width}px: company line, four roads, three picks, logo shelf`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    expect((await page.goto('/'))?.status()).toBe(200);
    await expect(page.locator('.hero .intro-label')).toContainText('마이너스베타스튜디오');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const roads = page.getByRole('navigation', { name: '갈림길' }).getByRole('link');
    await expect(roads).toHaveCount(4);
    expect(await roads.evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(['/organization/', 'https://kangdaejong.com/work/', '/now/', '/revenue/']);
    // T-261222-098: 소개 → 초대장 → 대표 제품 → 로고 선반 → 노래 → 회사 이야기. 제품이 첫 칸이다.
    await expect(page.locator('.shelf-count b')).toHaveText([String(c.live), String(c.retired)]);
    const logos = page.locator('#shelf .shelf-item');
    expect(await logos.evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(shelf().map(shelfHref));
    expect(shelf().length + featured().length).toBe(c.live);
    await expect(page.locator('#projects + #shelf')).toHaveCount(1);
    await expect(page.locator('#shelf + #song')).toHaveCount(1);
    const picks = featured();
    expect(picks).toHaveLength(3);
    await expect(page.locator('#projects .feat-card')).toHaveCount(3);
    expect(await page.locator('#projects .feat-card').evaluateAll((cards) => cards.map((card) => card.dataset.productId))).toEqual(picks.map((p) => p.id));
    for (const card of await page.locator('#projects .feat-card').all()) expect(await card.locator('.p-actions a').count()).toBeLessThanOrEqual(3);
    await expect(page.locator('main a[href="/products/"]').first()).toBeVisible();
    // 빈 링크 0.
    for (const href of await page.locator('main a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) expect(href && href !== '#').toBeTruthy();
    await noSideScroll(page);
    // 휴대폰 홈은 5.5화면 안(T-261216-125: 회사 노래 4 → 5화면, T-261222-098: 로고 선반 5 → 5.5화면).
    if (width === 390) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(844 * 5.7); // T-261222-102: 3D 폰 그림이 들어가 5.5 → 5.7 화면
    expect(errors).toEqual([]);
    await context.close();
  });
}

for (const [from, to] of [['miniapps', 'miniapps'], ['web-tools', 'web-tools'], ['open-tools', 'open-tools'], ['products', 'apps'], ['books', 'content']]) {
  test(`old home anchor #${from} lands on /products/#${to}`, async ({ page }) => {
    await page.goto(`/#${from}`);
    await expect(page).toHaveURL(new RegExp(`/products/#${to}$`));
    // 지금 0개인 묶음은 「접은 것」 칸 안의 옛 앵커(높이 0)로 닿는다(T-261220-142).
    if (groupItems(to).length > 0) await expect(page.locator(`#${to}`)).toBeVisible();
    else await expect(page.locator(`#retired #${to}`)).toHaveCount(1);
  });
}

test('old home anchors #projects and #contact stay on the home', async ({ page }) => {
  await page.goto('/#projects');
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator('#projects')).toBeVisible();
  await expect(page.locator('#contact')).toHaveCount(1);
});

test('products: six groups read straight from the catalog', async ({ page }) => {
  expect((await page.goto('/products/'))?.status()).toBe(200);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://kangdaejong.com/products/');
  await expect(page.locator('.chip-nav a')).toHaveCount(GROUPS.filter((g) => groupItems(g.key).length > 0).length);
  for (const g of GROUPS) {
    await expect(page.locator(`#${g.key}`)).toHaveCount(1);
    await expect(page.locator(`#${g.key} .p-row`)).toHaveCount(groupItems(g.key).length);
  }
  for (const p of shownLive) expect(await page.locator(`.p-row[data-product-id="${p.id}"]`).count(), p.id).toBeGreaterThan(0);
  // T-261222-102: 운영 중 칸은 로고가 여는 단추다. 웹 서비스가 맨 앞이고 테란이 첫 칸이다.
  for (const row of await page.locator('.p-group:not(#retired) .p-row').all()) await expect(row.locator('a.p-launch .p-mark')).toHaveCount(1);
  await expect(page.locator('.p-group').first()).toHaveAttribute('id', 'services');
  await expect(page.locator('#services .p-row').first()).toHaveAttribute('data-product-id', 'terran');
  await expect(page.locator('#services .p-phone img')).toHaveCount(3);
  for (const href of await page.locator('main a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) expect(href && href !== '#').toBeTruthy();
  await expect(page.locator('[data-retired-fold]')).not.toHaveAttribute('open', '');
});

test('products: #retired opens the folded list at 390px without side scroll', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/products/#retired');
  await expect(page.locator('[data-retired-fold]')).toHaveAttribute('open', '');
  await expect(page.locator('#retired .p-row').first()).toBeVisible();
  await noSideScroll(page);
  await context.close();
});

test('now: numbers and lists come from the catalog, open repos are listed', async ({ page }) => {
  expect((await page.goto('/now/'))?.status()).toBe(200);
  await expect(page.locator('.stat-value').nth(0)).toHaveText(String(c.live));
  await expect(page.locator('.stat-value').nth(1)).toHaveText(String(c.toss));
  await expect(page.locator('.stat-value').nth(2)).toHaveText(String(c.store));
  await expect(page.locator('.stat-value').nth(3)).toHaveText(String(c.retired));
  await expect(page.locator('[data-now-dropped] [data-dropped-id]')).toHaveCount(c.retired);
  const tools = page.locator('[data-now-group="open-tools"] .name-list li');
  await expect(tools).toHaveCount(groupItems('open-tools').length);
  for (const p of products.filter((p) => p.repo && p.status === 'live' && !p.hidden)) await expect(page.locator('[data-now-group] .name-list li', { hasText: p.name }).first()).toBeVisible();
});

const supportPages = [
  ...Object.entries(appSupport).map(([id, s]) => [id, `/apps/${s.slug}/`]),
  ['calcalarm', '/support-calcalarm/'], ['gagyebu', '/support-gagyebu/'], ['noraechatgi', '/support-noraechatgi/'], ['stillhere', '/support-stillhere/'],
];
test('app support: eight /apps/ pages, including the five new ones', () => {
  expect(Object.values(appSupport).map((s) => s.slug).sort()).toEqual(['dutchpay', 'halilyo', 'hanjul', 'malhaejwo', 'memoyo', 'moyeoyo', 'tongyeokyo', 'yakmukja']);
});
for (const [id, path] of supportPages) {
  test(`app support ${path}: same frame, store and privacy links from the catalog`, async ({ page }) => {
    const p = products.find((x) => x.id === id);
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://kangdaejong.com${path}`);
    await expect(page.locator(`main.support-page[data-product-id="${id}"]`)).toHaveCount(1);
    if (p.links.appStoreId) await expect(page.locator(`.downloads a[href*="id${p.links.appStoreId}"]`)).toHaveCount(1);
    if (p.links.playPackage) await expect(page.locator(`.downloads a[href$="id=${p.links.playPackage}"]`)).toHaveCount(1);
    if (p.links.privacy) await expect(page.locator('[data-app-privacy]')).toHaveAttribute('href', p.links.privacy);
    await expect(page.locator('.help-links a[href^="mailto:"]')).toHaveCount(1);
  });
}

test('header: six main menu items', async ({ page }) => {
  await page.goto('/now/');
  const nav = page.getByRole('navigation', { name: '주요 메뉴' });
  await expect(nav.getByRole('link')).toHaveText([/^제품/, /^지금까지/, /^회사/, /^기록/, /^공지/, /^매출/]);
  await expect(nav.getByRole('link', { name: /^지금까지/ })).toHaveAttribute('aria-current', 'page');
});

test('old product list addresses point at /products/#retired', () => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  for (const from of ['/digital-products', '/digital-products/', '/tools/text', '/tools/text/', '/tools/text/*', '/ebook-automation-workshop/vol1/templates/*', '/ai-team-ebook/vol2/templates/*']) {
    expect(redirects).toMatch(new RegExp(`^${from.replace(/[.*/]/g, (m) => `\\${m}`)} /products/#retired 301$`, 'm'));
  }
  expect(redirects).not.toContain('#retired-products');
});
