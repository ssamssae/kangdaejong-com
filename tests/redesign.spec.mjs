// T-261208-062·T-261222-102 회사 홈 새 판 — 홈(큰 제품·잡탕 모음·회사 이야기 4칸)·/products/·/bridge/·/now/(자동 목록)·앱 지원 한 틀·새 메뉴.
// 기대값은 모두 제품 정본(public/brand/products/catalog.json)에서 센다 — 화면 글을 시험에 손으로 베끼지 않는다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { appSoon, appStores, counts, groupItems, nowGroups, product, products, shelf, shelfHref, withSrc } from '../src/lib/catalog.mjs';
import { appSupport } from '../src/data/app-support.mjs';

const c = counts();
const shown = products.filter((p) => p.status !== 'retired' && !p.hidden);
const ids = (list) => list.map((p) => p.id);
// 크게 보이는 제품 = 테란 칸 하나 + 브릿지 묶음 카드 + 나머지 MAIN 카드(MainProducts.astro 순서). 목록은 정본의 main 묶음에서 온다(T-261224-040).
const mainProducts = groupItems('main');
const MAIN_CARDS = ['terran', 'bridge', ...ids(mainProducts).filter((id) => id !== 'terran')];
// 정본에서 센 묶음이 비면 화면도 비어 둘 다 0 으로 통과한다 — 그 전에 떨어뜨린다.
const notEmpty = (list, name) => expect(list.length, `정본의 ${name} 묶음이 비어 있지 않다`).toBeGreaterThan(0);
const mainIds = (page) => page.locator('.main-products .mb-card').evaluateAll((cards) => cards.map((card) => card.dataset.main ?? card.dataset.productId));
const noEmptyLinks = async (page) => { for (const href of await page.locator('main a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) expect(href && href !== '#').toBeTruthy(); };

// 공용 머리말은 운영 주소에서 읽는다 — 시험은 이 가지의 파일을 쓴다(새 메뉴).
const useLocalHeader = (target) => target.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
test.beforeEach(async ({ page }) => { await useLocalHeader(page); });

const noSideScroll = async (page) => {
  const d = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  expect(d.sw).toBeLessThanOrEqual(d.w);
};

for (const width of [390, 1440]) {
  test(`home ${width}px: company line, main products, odds-and-ends shelf, four roads`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 } });
    await useLocalHeader(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    expect((await page.goto('/'))?.status()).toBe(200);
    await expect(page.locator('.hero .intro-label')).toContainText('마이너스베타스튜디오');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => page.locator('.hero-phones').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    const roads = page.getByRole('navigation', { name: '갈림길' }).getByRole('link');
    await expect(roads).toHaveCount(4);
    expect(await roads.evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(['/organization/', 'https://kangdaejong.com/work/', '/now/', '/revenue/']);
    await expect(page.locator('[data-road="now"] .cr-meta b')).toHaveText(String(c.retired));
    // T-261222-102: 소개 → 초대장 → 큰 제품 → 따로 뺀 두 목록(T-261226-166) → 잡탕 모음 → 노래 → 회사 이야기.
    notEmpty(mainProducts, 'main');
    expect(await mainIds(page)).toEqual(MAIN_CARDS);
    const logos = page.locator('#shelf .shelf-item');
    expect(await logos.evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(shelf().map(shelfHref));
    for (const logo of await logos.all()) await expect(logo).toHaveAccessibleName(/\S/);
    // 운영 중 제품은 큰 제품·브릿지·따로 뺀 목록·잡탕 모음 가운데 꼭 한 곳에 있다.
    expect(shelf().length + groupItems('main').length + groupItems('bridges').length + groupItems('books').length + groupItems('lists').length).toBe(c.live);
    await expect(page.locator('#projects + #lists')).toHaveCount(1);
    await expect(page.locator('#lists + #shelf')).toHaveCount(1);
    await expect(page.locator('#shelf + #song')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: '주요 메뉴' }).getByRole('link', { name: '제품', exact: true })).toHaveAttribute('href', '/products/');
    await noEmptyLinks(page);
    await noSideScroll(page);
    expect(errors).toEqual([]);
    await context.close();
  });
}

// 휴대폰 홈은 6.5화면 안(T-261226-180: 전자책 칸 6.4 → 6.5화면, T-261226-166: 쉼표클럽·라인 이모티콘 칸 5.7 → 6.4화면, T-261216-125: 회사 노래 4 → 5화면, T-261222-098: 로고 선반 5.5화면, T-261222-102: 3D 폰 그림 5.7화면).
test('home stays within 6.5 phone screens at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(844 * 6.5);
});

test('the same main products appear on the home, products and organization pages', async ({ page }) => {
  // T-261222-102: 세 쪽이 같은 부품을 쓴다. 다른 것은 유입 꼬리표(src)뿐이다.
  const seen = [];
  const ourWeb = /^https:\/\/[a-z-]+\.kangdaejong\.com\//;
  const webProducts = mainProducts.filter((p) => ourWeb.test(p.links.web ?? ''));
  notEmpty(mainProducts, 'main');
  notEmpty(webProducts, 'main 가운데 우리 웹');
  for (const [path, src] of [['/', 'kdj-card'], ['/products/', 'kdj-products'], ['/organization/', 'kdj-org']]) {
    await page.goto(path);
    await expect(page.locator('.main-products')).toHaveCount(1);
    expect(await mainIds(page), path).toEqual(MAIN_CARDS);
    const cards = await page.locator('.main-products .mb-card').evaluateAll((nodes) => nodes.map((card) => ({
      text: card.textContent.replace(/\s+/g, ' ').trim(),
      images: [...card.querySelectorAll('img')].map((img) => img.getAttribute('src')),
      links: [...card.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    })));
    // 우리 웹(<이름>.kangdaejong.com)으로 가는 링크에는 그 쪽의 꼬리표가 붙는다.
    const web = cards.flatMap((card) => card.links).filter((href) => ourWeb.test(href));
    expect(web, path).toEqual(webProducts.map((p) => withSrc(p.links.web, src)));
    seen.push(cards.map((card) => ({ ...card, links: card.links.map((href) => href.replace(`src=${src}`, 'src=')) })));
  }
  expect(seen[1]).toEqual(seen[0]);
  expect(seen[2]).toEqual(seen[0]);
});

// T-261224-106: 앱 자리가 넷이 되자 360·390 폰에서 피클이 칸 밖으로 나갔다.
test('terran app places stay inside the card on phones', async ({ page }) => {
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const box = await page.locator('.main-products .tb').evaluate((card) => {
      const edge = card.getBoundingClientRect().right - parseFloat(getComputedStyle(card).paddingRight);
      return { edge, rights: [...card.querySelectorAll('[data-store]')].map((place) => place.getBoundingClientRect().right), page: document.documentElement.scrollWidth };
    });
    for (const right of box.rights) expect(right, `${width}px`).toBeLessThanOrEqual(box.edge + 0.5);
    expect(box.page).toBe(width);
  }
});

test('terran shows one web icon and its app places, and a place without an address is not a link', async ({ page }) => {
  const stores = appStores(product('terran'));
  expect(stores.map((s) => s.key)).toEqual(['apple', 'google', 'toss', 'pickle']);
  for (const path of ['/', '/products/', '/organization/']) {
    await page.goto(path);
    const terran = page.locator('.main-products .tb');
    await expect(terran.locator('a.tb-web')).toHaveCount(1);
    await expect(terran.locator('a.tb-web')).toHaveAccessibleName('듬뿍 웹에서 시작하기');
    expect(await terran.locator('[data-store]').evaluateAll((places) => places.map((li) => li.dataset.store))).toEqual(stores.map((s) => s.key));
    for (const store of stores) {
      const place = terran.locator(`[data-store="${store.key}"]`);
      await expect(place).toContainText(store.label);
      if (store.href) {
        await expect(place.locator('a')).toHaveAttribute('href', store.href);
        await expect(place.locator('a')).toHaveAccessibleName(`듬뿍 ${store.label}에서 열기`);
        await expect(place).not.toContainText('곧 나와요');
      } else {
        await expect(place.locator('a, button, [role="link"], [tabindex], [onclick]')).toHaveCount(0);
        await expect(place).toContainText('곧 나와요');
      }
    }
  }
});

for (const [from, to] of [['miniapps', 'misc'], ['web-tools', 'misc'], ['open-tools', 'misc'], ['everyday', 'misc'], ['products', 'main']]) {
  test(`old home anchor #${from} lands on /products/#${to}`, async ({ page }) => {
    await page.goto(`/#${from}`);
    await expect(page).toHaveURL(new RegExp(`/products/#${to}$`));
    await expect(page.locator(`#${to}`)).toBeInViewport();
  });
}

test('old home book anchors land on the e-book list', async ({ page }) => {
  for (const from of ['books', 'new-books']) {
    await page.goto('about:blank');
    await page.goto(`/#${from}`);
    await expect(page).toHaveURL(/\/books\/$/);
  }
});

test('old /products/ anchors still land on the section that took them over', async ({ page }) => {
  // 블로그·SNS·작업장에 남은 옛 주소다. 큰 제품 → #main, 나머지 묶음 → #misc, 접은 것 → /now/ 로 가는 한 줄.
  for (const [anchor, section] of [['services', 'main'], ['miniapps', 'misc'], ['apps', 'misc'], ['web-tools', 'misc'], ['open-tools', 'misc'], ['content', 'misc'], ['retired-products', 'retired']]) {
    await page.goto('about:blank');
    await page.goto(`/products/#${anchor}`);
    await expect(page.locator(`#${section} #${anchor}`)).toHaveCount(1);
    await expect(page.locator(`#${section}`)).toBeInViewport();
  }
});

test('old home anchors #projects and #contact stay on the home', async ({ page }) => {
  await page.goto('/#projects');
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator('#projects')).toBeVisible();
  await expect(page.locator('#contact')).toHaveCount(1);
});

test('products: main products, the odds-and-ends list and one line for retired ones', async ({ page }) => {
  expect((await page.goto('/products/'))?.status()).toBe(200);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://kangdaejong.com/products/');
  notEmpty(mainProducts, 'main');
  expect(await mainIds(page)).toEqual(MAIN_CARDS);
  // 잡탕 모음 = 정본의 misc 묶음 그대로. 로고·이름·한 줄 설명이 링크 하나다.
  const misc = groupItems('misc');
  const items = page.locator('#misc .misc-list > li');
  await expect(items).toHaveCount(misc.length);
  for (const [n, p] of misc.entries()) {
    const link = items.nth(n).locator('a.logo-item');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('data-product-id', p.id);
    await expect(link).toHaveAttribute('href', shelfHref(p));
    await expect(link.locator('.p-mark')).toHaveCount(1);
    await expect(link).toContainText(p.name);
    await expect(link).toContainText(p.oneLine);
    if (p.status === 'review') await expect(link).toContainText('준비 중'); else await expect(link).not.toContainText('준비 중');
  }
  // 한 제품은 이 쪽에 한 번만 나온다. 접은 제품은 없고 /now/ 로 가는 한 줄만 있다.
  const onPage = await page.locator('main [data-product-id]').evaluateAll((nodes) => nodes.map((node) => node.dataset.productId));
  expect(onPage.toSorted()).toEqual([...ids(groupItems('main')), ...ids(misc)].toSorted());
  // T-261226-166·180: 따로 뺀 세 목록은 로고 줄이 아니라 배너 칸 하나씩이다.
  expect(await page.locator('#lists [data-own-list]').evaluateAll((nodes) => nodes.map((node) => node.dataset.ownList))).toEqual(['books', 'shimpyo', 'line']);
  await expect(page.locator('#retired')).toContainText(`접은 것 ${c.retired}`);
  await noEmptyLinks(page);
});

test('bridge: every bridge has one row with a logo button', async ({ page }) => {
  expect((await page.goto('/bridge/'))?.status()).toBe(200);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://kangdaejong.com/bridge/');
  const bridges = groupItems('bridges');
  notEmpty(bridges, 'bridges');
  const rows = page.locator('.p-row');
  expect(await rows.evaluateAll((nodes) => nodes.map((node) => node.dataset.productId))).toEqual(ids(bridges));
  for (const row of await rows.all()) await expect(row.locator('a.p-launch .p-mark')).toHaveCount(1);
  // T-261223-064·T-261224-022: AI 다섯 × 메신저 셋 = 열다섯 줄. 진짜로 해 보지 않은 것은 적지 않는다(코덱스의 음성, 로컬 모델의 파일 받기).
  const pairs = page.locator('.pair-table tbody');
  await expect(pairs).toHaveCount(5);
  await expect(pairs.locator('tr')).toHaveCount(15);
  await expect(pairs.nth(1)).not.toContainText('음성');
  for (const ai of [0, 2, 3, 4]) await expect(pairs.nth(ai).locator('tr').filter({ hasText: '음성' })).toHaveCount(3);
  await expect(pairs.nth(4)).not.toContainText('파일 받기');
  // AI가 묻지 않고 하는 일이 있다는 것을 맨 위에 알리고, 보는 말에 맞는 설명서로 보낸다.
  const asks = page.locator('.limits li').first();
  await expect(asks).toContainText('AI가 늘 묻지는 않아요');
  await expect(asks.locator('a:visible')).toHaveAttribute('href', /\/docs\/permit\.md#/);
  await noEmptyLinks(page);
  for (const width of [390, 1440]) { await page.setViewportSize({ width, height: 900 }); await noSideScroll(page); }
  // 영어로 바꿔도 표가 칸 밖으로 나가지 않는다(영어 낱말이 더 길다).
  for (const lang of ['ko', 'en']) {
    await page.locator(`mb-header .lang-button[data-lang="${lang}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(asks.locator('a:visible')).toHaveAttribute('href', lang === 'en' ? /\/docs\/permit\.en\.md#/ : /\/docs\/permit\.md#/);
    for (const width of [360, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.locator('.pair-table').evaluate((table) => table.getBoundingClientRect().right - table.parentElement.getBoundingClientRect().right), `${lang} ${width}`).toBeLessThanOrEqual(0.5);
    }
  }
});

test('every running product is on /products/, /bridge/ or /books/', async ({ page }) => {
  const found = [];
  for (const path of ['/products/', '/bridge/']) {
    await page.goto(path);
    found.push(...await page.locator('main [data-product-id]').evaluateAll((nodes) => nodes.map((node) => node.dataset.productId)));
    // T-261226-166: 따로 뺀 목록은 배너 칸이다. 자기 쪽(links.page)으로 가는 링크가 있으면 그 제품이 보이는 것이다.
    for (const p of groupItems('lists')) if (await page.locator(`main [data-own-list] a[href="${p.links.page}"]`).count()) found.push(p.id);
  }
  // T-261226-180: 책은 전자책 목록에 있다. 파는 책은 표지 칸(data-book), 무료 책은 로고 칸이다.
  await page.goto('/books/');
  found.push(...await page.locator('main :is([data-product-id],[data-book])').evaluateAll((nodes) => nodes.map((node) => node.dataset.productId ?? node.dataset.book)));
  expect(found.toSorted()).toEqual(ids(shown).toSorted());
});

test('products: #retired leads to the dropped list at 390px without side scroll', async ({ browser }) => {
  // 옛 주소(/digital-products/ 등)의 리디렉트가 /products/#retired 로 온다 — 거기서 한 번에 접은 것 목록에 닿는다.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await useLocalHeader(context);
  const page = await context.newPage();
  await page.goto('/products/#retired');
  await expect(page.locator('#retired')).toBeInViewport();
  await noSideScroll(page);
  await page.locator('#retired a').click();
  await expect(page).toHaveURL(/\/now\/#dropped$/);
  await expect(page.locator('#dropped')).toBeInViewport();
  await expect(page.locator('#dropped [data-dropped-id]')).toHaveCount(c.retired);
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
  // 「하는 중」 묶음은 제품 쪽과 같고, 제목은 그 묶음이 있는 자리로 간다.
  expect(await page.locator('[data-now-group]').evaluateAll((nodes) => nodes.map((node) => node.dataset.nowGroup))).toEqual(['main', 'bridges', 'books', 'lists', 'misc']);
  for (const group of nowGroups()) {
    const box = page.locator(`[data-now-group="${group.key}"]`);
    await expect(box.locator('.name-list li')).toHaveCount(group.items.length);
    await expect(box.locator('h3 a')).toHaveAttribute('href', { bridges: '/bridge/', books: '/books/' }[group.key] ?? `/products/#${group.key}`);
  }
  for (const p of products.filter((p) => p.repo && p.status === 'live' && !p.hidden)) await expect(page.locator('[data-now-group] .name-list li', { hasText: p.name }).first()).toBeVisible();
});

const supportPages = [
  ...Object.entries(appSupport).map(([id, s]) => [id, `/apps/${s.slug}/`]),
  ['calcalarm', '/support-calcalarm/'], ['gagyebu', '/support-gagyebu/'], ['noraechatgi', '/support-noraechatgi/'], ['stillhere', '/support-stillhere/'], ['terran', '/support-deumppuk/'],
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
    if (appSoon(p)) await expect(page.locator('.support-head .p-meta')).toContainText('휴대폰 앱은 출시 준비 중');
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
