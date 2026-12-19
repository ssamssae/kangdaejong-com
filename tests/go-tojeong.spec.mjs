import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// T-261219-091: 블로그·SNS 글에서 웹 토정 「2027 신년 토정비결」(https://tojeong.kangdaejong.com/)으로 보내는 다리 쪽(/go/tojeong/).
// 큰 단추 = 웹 첫 화면. 주소의 src 는 ?src=<값> 으로 그대로 넘긴다.
// 웹에 /free · /p/<상품> 길이 없어 ?p= 는 첫 화면으로 보낸다. 신호 p 조각 규칙은 그대로다.
// 신호는 v.kangdaejong.com/go-tojeong/<p>/<src>/<to>/<br> 5조각. to=app 이름은 그대로 두고 뜻만 웹 열기 누름이다.
// 신호는 page.route 로 가로채 실제로 보내지 않는다.
const WEB = 'https://tojeong.kangdaejong.com/';
const BEACON = 'https://v.kangdaejong.com/go-tojeong';
const BUTTON = '2027 신년 토정비결 열기';
const PRODUCTS = ['gilil', 'ireum', 'gunghap', 'saju', 'samjae', 'sinnyeon'];

const appButton = page => page.getByRole('link', { name: BUTTON });
const webHref = src => (src == null ? WEB : `${WEB}?src=${encodeURIComponent(src)}`);

const BRIDGE_ROUTE = /^\/go-tojeong\/(?:base|free|gilil|ireum|gunghap|saju|samjae|sinnyeon)\/[A-Za-z0-9_-]{1,32}\/(?:land|app|share)\/(?:naver|samsung|chrome|ios|other)$/;
const DEFAULT_BR = 'chrome';

function expectSignal(request, p, src, to, note, br = DEFAULT_BR) {
  const url = new URL(request.url());
  expect(request.url(), note).toBe(`${BEACON}/${p}/${src}/${to}/${br}`);
  expect(url.search, note).toBe('');
  expect(url.pathname, note).toMatch(BRIDGE_ROUTE);
  expect(request.method(), note).toBe('POST');
  expect(request.postData(), note).toBeNull();
}

async function expectOneSignal(page, beacons, note) {
  await expect.poll(() => beacons.length, note).toBe(1);
  await page.waitForTimeout(300);
  expect(beacons, note).toHaveLength(1);
}

test.beforeEach(async ({ page }) => {
  await page.route('https://v.kangdaejong.com/**', route => route.fulfill({ status: 204 }));
  await page.route('https://tojeong.kangdaejong.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>web tojeong</title>' }));
});

async function trap(page) {
  const beacons = [];
  beacons.lands = [];
  await page.route('https://v.kangdaejong.com/**', route => {
    const request = route.request();
    const to = new URL(request.url()).pathname.split('/')[4];
    (to === 'land' ? beacons.lands : beacons).push(request);
    return route.fulfill({ status: 204 });
  });
  return beacons;
}

const holdNavigation = page => page.evaluate(() => document.addEventListener('click', event => event.preventDefault()));
const noSidewaysScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function expectNoToss(page) {
  const html = await page.content();
  expect(html).not.toContain('intoss://');
  expect(html).not.toContain('tossminiapp.com');
  expect(html).not.toContain('토스 앱에서 열려요');
  expect(html).not.toContain('네이버 앱에서는 토스가');
  await expect(page.locator('main img[src="/qr/cheonwon-tojeong.svg"]')).toHaveCount(0);
  await expect(page.locator('main [data-go-to="share"]')).toHaveCount(0);
  await expect(page.locator('main .go-naver-note, main .go-naver-url, main .go-qr, main .go-fallback')).toHaveCount(0);
}

test('one big button opens the web tojeong, no Toss leftovers, no price words', async ({ page }) => {
  const response = await page.goto('/go/tojeong/');
  expect(response.status()).toBe(200);
  await expect(appButton(page)).toHaveCount(1);
  await expect(appButton(page)).toHaveAttribute('href', WEB);
  await expect(appButton(page)).toBeVisible();
  await expect(page.locator('main h1')).toHaveText('2027 신년 토정비결');
  await expectNoToss(page);
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/원/);
  expect(await page.title()).toContain('2027 신년 토정비결 열기');
  expect(await page.title()).not.toMatch(/원/);
  expect(await page.title()).not.toMatch(/토스/);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /원/);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /토스/);
  expect(page.url()).toMatch(/\/go\/tojeong\/$/);
});

test('bridge page stays out of search: robots noindex, own canonical, not in the sitemap', async ({ page }) => {
  await page.goto('/go/tojeong/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/go/tojeong/');
  const sitemap = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
  expect(sitemap).toContain('https://kangdaejong.com/');
  expect(sitemap).not.toContain('go/tojeong');
});

test('src is passed through to the web address as ?src=<value>', async ({ page }) => {
  await page.goto('/go/tojeong/?src=blog-01');
  await expect(appButton(page)).toHaveAttribute('href', webHref('blog-01'));
  await page.goto('/go/tojeong/?src=threads_2027');
  await expect(appButton(page)).toHaveAttribute('href', webHref('threads_2027'));
  await page.goto('/go/tojeong/?src=<x>');
  await expect(appButton(page)).toHaveAttribute('href', webHref('<x>'));
});

test('pressing the button sends one bodiless signal to /go-tojeong/base/<src>/app/<br>, without cookies or referrer', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expectOneSignal(page, beacons);
  const request = beacons[0];
  expectSignal(request, 'base', 'blog-01', 'app');
  expect(request.url()).toBe('https://v.kangdaejong.com/go-tojeong/base/blog-01/app/chrome');
  const headers = await request.allHeaders();
  expect(headers.cookie).toBeUndefined();
  expect(headers.referer).toBeUndefined();
});

test('pressing the button leaves for the web tojeong with src', async ({ page }) => {
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(webHref('blog-01')), appButton(page).click()]);
});

test('a strange, too long or missing src is sent as unknown, and still passed through when present', async ({ page }) => {
  const beacons = await trap(page);
  const cases = [
    ['?src=%3Cx%3E', '<x>'],
    ['?src=<x>', '<x>'],
    [`?src=${'a'.repeat(33)}`, 'a'.repeat(33)],
    ['?src=blog%2001', 'blog 01'],
    ['?src=', ''],
  ];
  for (const [query, raw] of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', webHref(raw));
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'unknown', 'app', query);
    expect(beacons[0].url(), query).not.toContain('<');
  }
  for (const query of ['', '?from=blog-01']) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', WEB);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'unknown', 'app', query);
  }
  beacons.length = 0;
  const longest = 'A'.repeat(31) + '9';
  await page.goto(`/go/tojeong/?src=${longest}`);
  await expect(appButton(page)).toHaveAttribute('href', webHref(longest));
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  expectSignal(beacons[0], 'base', longest, 'app');
});

test('a failing signal does not stop the button from leaving for the web', async ({ page }) => {
  await page.route('https://v.kangdaejong.com/**', route => route.abort('connectionrefused'));
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(webHref('blog-01')), appButton(page).click()]);
});

// 웹에 /free · /p/<상품> 길이 없다(2026-12-19 실측: /free · /p/gilil 은 404, 사이트맵에도 없음).
// ?p= 는 단추를 첫 화면으로 두고, 신호 p 조각만 옛 규칙을 따른다.
test('?p=free keeps the first-screen web link, passes src, and sends the signal down /go-tojeong/free/<src>/app', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(appButton(page)).toHaveCount(1);
  await expect(appButton(page)).toHaveAttribute('href', webHref('blog'));
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expectOneSignal(page, beacons);
  expectSignal(beacons[0], 'free', 'blog', 'app');
});

test('a missing or other p value leaves the button on the first screen and sends the signal down /go-tojeong/base/<src>/app', async ({ page }) => {
  const beacons = await trap(page);
  const cases = ['?src=blog', '?src=blog&p=FREE', '?src=blog&p=paid', '?src=blog&p=', '?src=blog&p=paid&p=free', '?src=blog&p=free%20'];
  for (const query of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', webHref('blog'));
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'blog', 'app', query);
  }
});

for (const product of PRODUCTS) {
  test(`?p=${product} keeps the first-screen web link and sends one signal down /go-tojeong/${product}/<src>/app`, async ({ page }) => {
    const beacons = await trap(page);
    await page.goto(`/go/tojeong/?src=blog-${product}&p=${product}`);
    await expect(appButton(page)).toHaveCount(1);
    await expect(appButton(page)).toHaveAttribute('href', webHref(`blog-${product}`));
    await page.waitForLoadState('networkidle');
    expect(beacons).toHaveLength(0);
    await holdNavigation(page);
    await appButton(page).click();
    await expectOneSignal(page, beacons, `${product} app`);
    expectSignal(beacons[0], product, `blog-${product}`, 'app', product);
  });
}

test('a product value in other case, outside the list, given twice, empty or with a space falls back to the first screen and base', async ({ page }) => {
  const beacons = await trap(page);
  const cases = ['?p=GILIL', '?p=Ireum', '?p=suri', '?p=tojeong', '?p=gilil&p=ireum', '?p=gilil&p=gilil', '?p=ireum&p=free', '?p=gilil%20', '?p=%20gilil', '?p=gilil/', '?p=p/gilil', '?p='];
  for (const query of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', WEB);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'unknown', 'app', query);
  }
});

test('?p=<product> changes nothing else: same words, title, canonical, robots and no price words', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const plain = {
    text: await page.locator('main').innerText(),
    title: await page.title(),
    description: await page.locator('meta[name="description"]').getAttribute('content'),
  };
  for (const product of PRODUCTS) {
    await page.goto(`/go/tojeong/?src=blog&p=${product}`);
    await expect(appButton(page), product).toHaveAttribute('href', webHref('blog'));
    const text = await page.locator('main').innerText();
    expect(text, product).toBe(plain.text);
    expect(text, product).not.toMatch(/원/);
    expect(await page.title(), product).toBe(plain.title);
    await expect(page.locator('meta[name="description"]'), product).toHaveAttribute('content', plain.description);
    await expect(page.locator('link[rel="canonical"]'), product).toHaveAttribute('href', 'https://kangdaejong.com/go/tojeong/');
    await expect(page.locator('meta[name="robots"]'), product).toHaveAttribute('content', /noindex/);
    await expectNoToss(page);
  }
});

test('every signal path matches the visit-beacon Worker route rule and carries no query string', async ({ page }) => {
  const beacons = await trap(page);
  const queries = [
    '', '?src=blog-01', '?src=<x>', `?src=${'a'.repeat(33)}`, `?src=${'A'.repeat(31)}9`, '?src=blog&p=free', '?src=blog&p=FREE', '?src=blog&p=paid&p=free', '?p=free',
    '?src=blog-gilil&p=gilil', '?src=blog-ireum&p=ireum', '?src=blog&p=gunghap', '?src=blog&p=saju', '?src=blog&p=samjae', '?src=blog&p=sinnyeon', '?p=gilil&src=<x>',
    '?src=blog&p=GILIL', '?src=blog&p=suri', '?src=blog&p=gilil&p=ireum', '?src=blog&p=gilil%20',
  ];
  const sent = [];
  for (const query of queries) {
    beacons.length = 0;
    beacons.lands.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, `${query} app`).toBe(1);
    await expect.poll(() => beacons.lands.length, `${query} land`).toBe(1);
    sent.push([`${query} land`, beacons.lands[0].url()]);
    sent.push([`${query} app`, beacons[0].url()]);
  }
  expect(sent).toHaveLength(queries.length * 2);
  for (const [note, address] of sent) {
    const url = new URL(address);
    expect(url.origin, note).toBe('https://v.kangdaejong.com');
    expect(url.search, note).toBe('');
    expect(url.pathname, note).toMatch(BRIDGE_ROUTE);
  }
});

test('?p=free changes nothing else: same words, title, canonical, robots and no price words', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const plain = {
    text: await page.locator('main').innerText(),
    title: await page.title(),
    description: await page.locator('meta[name="description"]').getAttribute('content'),
  };
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(appButton(page)).toHaveAttribute('href', webHref('blog'));
  const text = await page.locator('main').innerText();
  expect(text).toBe(plain.text);
  expect(text).not.toMatch(/원/);
  expect(await page.title()).toBe(plain.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', plain.description);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/go/tojeong/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the built HTML ships the plain first-screen web link', async ({ page }) => {
    await page.goto('/go/tojeong/?src=blog&p=free');
    await expect(appButton(page)).toHaveAttribute('href', WEB);
    await expectNoToss(page);
  });
  test('?p=gilil still ships the plain first-screen web link', async ({ page }) => {
    await page.goto('/go/tojeong/?src=blog-gilil&p=gilil');
    await expect(appButton(page)).toHaveAttribute('href', WEB);
  });
});

test('fits a 390px phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/');
  await expect(appButton(page)).toBeInViewport();
  expect(await noSidewaysScroll(page)).toBe(true);
  const box = await appButton(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('pressing the big button twice sends one app signal', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await page.evaluate(() => {
    window.__presses = [];
    document.addEventListener('click', event => {
      const link = event.target.closest('a[data-go-to]');
      if (link) window.__presses.push(link.getAttribute('href'));
    }, true);
  });
  await appButton(page).click();
  await appButton(page).click();
  await appButton(page).click();
  await expectOneSignal(page, beacons, 'app x3');
  expectSignal(beacons[0], 'base', 'blog-01', 'app');
  expect(await page.evaluate(() => window.__presses)).toEqual([webHref('blog-01'), webHref('blog-01'), webHref('blog-01')]);
});

test('a new page view sends the app signal again', async ({ page }) => {
  const beacons = await trap(page);
  for (let view = 0; view < 2; view += 1) {
    beacons.length = 0;
    beacons.lands.length = 0;
    await page.goto('/go/tojeong/?src=blog-01');
    await holdNavigation(page);
    await appButton(page).click();
    await appButton(page).click();
    await expectOneSignal(page, beacons, `view ${view}`);
    expect(beacons.lands, `view ${view} land`).toHaveLength(1);
    expectSignal(beacons.lands[0], 'base', 'blog-01', 'land', `view ${view} land`);
  }
});

const enlarge = page => page.evaluate(() => {
  const links = [...document.querySelectorAll('main a[data-go-to]')];
  const sizes = links.map(link => parseFloat(getComputedStyle(link).fontSize));
  document.documentElement.style.fontSize = '200%';
  links.forEach((link, index) => { link.style.fontSize = `${sizes[index] * 2}px`; });
});
const fit = link => link.evaluate(el => {
  const range = document.createRange();
  range.selectNodeContents(el);
  const text = range.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  const pick = rect => ({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height });
  return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, text: pick(text), box: pick(box), fontSize: parseFloat(getComputedStyle(el).fontSize) };
});
function expectFits(measure, note) {
  expect(measure.scrollWidth, note).toBeLessThanOrEqual(measure.clientWidth);
  expect(measure.scrollHeight, note).toBeLessThanOrEqual(measure.clientHeight);
  expect(measure.text.height, note).toBeGreaterThan(0);
  expect(measure.text.height, note).toBeLessThanOrEqual(measure.box.height);
  expect(measure.text.top, note).toBeGreaterThanOrEqual(measure.box.top - 0.5);
  expect(measure.text.bottom, note).toBeLessThanOrEqual(measure.box.bottom + 0.5);
  expect(measure.text.left, note).toBeGreaterThanOrEqual(measure.box.left - 0.5);
  expect(measure.text.right, note).toBeLessThanOrEqual(measure.box.right + 0.5);
}

for (const width of [320, 360]) {
  test(`at ${width}px the big button keeps its words inside, also with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/go/tojeong/');
    await expect(appButton(page)).toHaveText(BUTTON);
    const plain = await fit(appButton(page));
    expectFits(plain, 'plain');
    expect(plain.box.height).toBeGreaterThanOrEqual(56);
    expect(await noSidewaysScroll(page)).toBe(true);
    await enlarge(page);
    const big = await fit(appButton(page));
    expect(big.fontSize).toBeGreaterThanOrEqual(plain.fontSize * 2 - 0.5);
    expectFits(big, '200%');
    expect(big.box.height).toBeGreaterThan(plain.box.height);
    expect(big.box.right).toBeLessThanOrEqual(width);
    expect(await noSidewaysScroll(page)).toBe(true);
    await expect(appButton(page)).toHaveText(BUTTON);
  });
}

test('no shared header or footer; the skip link stays and the big button sits near the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/');
  await page.waitForLoadState('load');
  await expect(page.locator('mb-header')).toHaveCount(0);
  await expect(page.locator('mb-footer')).toHaveCount(0);
  await expect(page.locator('a.skip-link[href="#main-content"]')).toHaveCount(1);
  await expect(page.locator('main#main-content')).toHaveCount(1);
  const [heading, button] = await Promise.all([page.locator('main h1').boundingBox(), appButton(page).boundingBox()]);
  expect(heading.y).toBeLessThan(60);
  expect(button.y + button.height).toBeLessThan(300);
});

test('on a 1280px screen the big button leaves for the web tojeong', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(webHref('blog-01')), appButton(page).click()]);
  await expectOneSignal(page, beacons, '1280 app');
  expectSignal(beacons[0], 'base', 'blog-01', 'app');
});

test('on a 390px phone the big button leaves for the web tojeong', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(webHref('blog-01')), appButton(page).click()]);
  await expectOneSignal(page, beacons, '390 app');
});

test('on a 1280px screen ?p=gilil still leaves for the first-screen web link and sends one gilil signal', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/go/tojeong/?src=blog-gilil&p=gilil');
  await expect(appButton(page)).toHaveAttribute('href', webHref('blog-gilil'));
  await Promise.all([page.waitForURL(webHref('blog-gilil')), appButton(page).click()]);
  await expectOneSignal(page, beacons, '1280 gilil app');
  expectSignal(beacons[0], 'gilil', 'blog-gilil', 'app');
});

const UAS = [
  ['Naver app on Android', 'naver', 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.3)'],
  ['Samsung Internet', 'samsung', 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36'],
  ['Chrome on Android', 'chrome', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'],
  ['Safari on iPhone', 'ios', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'],
  ['Firefox on Android', 'other', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'],
];
const MORE_UAS = [
  ['Naver app on iPhone', 'naver', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.6.6)'],
  ['an Android in-app web view', 'other', 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36'],
  ['Chrome on iPad', 'ios', 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'],
];

for (const [name, br, userAgent] of UAS) {
  test.describe(`${name} (br=${br})`, () => {
    test.use({ userAgent });

    test(`opening the page sends one land signal, then the first press sends one app signal, all /<p>/<src>/<to>/${br}`, async ({ page }) => {
      const beacons = await trap(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/go/tojeong/?src=blog-01');
      expect(await page.evaluate(() => navigator.userAgent)).toBe(userAgent);
      await expect.poll(() => beacons.lands.length, `${name} land`).toBe(1);
      await page.waitForTimeout(300);
      expect(beacons.lands).toHaveLength(1);
      expect(beacons).toHaveLength(0);
      expectSignal(beacons.lands[0], 'base', 'blog-01', 'land', `${name} land`, br);
      const headers = await beacons.lands[0].allHeaders();
      expect(headers.cookie).toBeUndefined();
      expect(headers.referer).toBeUndefined();
      await holdNavigation(page);
      await appButton(page).click();
      await appButton(page).click();
      await expectOneSignal(page, beacons, `${name} app`);
      expectSignal(beacons[0], 'base', 'blog-01', 'app', `${name} app`, br);
      expect(beacons.lands).toHaveLength(1);
      for (const request of [...beacons.lands, ...beacons]) {
        const url = new URL(request.url());
        expect(url.pathname, name).toMatch(BRIDGE_ROUTE);
        expect(url.pathname.split('/'), name).toHaveLength(6);
      }
    });

    test('the screen stays the same: web button only, no Toss note or share link', async ({ page }) => {
      await trap(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/go/tojeong/?src=blog-01');
      await expect(appButton(page)).toHaveAttribute('href', webHref('blog-01'));
      await expectNoToss(page);
    });
  });
}

for (const [name, br, userAgent] of MORE_UAS) {
  test.describe(`${name} (br=${br})`, () => {
    test.use({ userAgent });
    test(`the land signal carries br=${br}`, async ({ page }) => {
      const beacons = await trap(page);
      await page.goto('/go/tojeong/?src=blog-01');
      await expect.poll(() => beacons.lands.length, name).toBe(1);
      expectSignal(beacons.lands[0], 'base', 'blog-01', 'land', name, br);
    });
  });
}

test('the land signal follows the same p and src rules as the press signals', async ({ page }) => {
  const beacons = await trap(page);
  for (const [query, p, src] of [
    ['?src=blog-01', 'base', 'blog-01'],
    ['?src=blog&p=free', 'free', 'blog'],
    ['?src=blog-gilil&p=gilil', 'gilil', 'blog-gilil'],
    ['?src=blog&p=sinnyeon', 'sinnyeon', 'blog'],
    ['?p=GILIL&src=<x>', 'base', 'unknown'],
    ['', 'base', 'unknown'],
  ]) {
    beacons.lands.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect.poll(() => beacons.lands.length, query).toBe(1);
    expectSignal(beacons.lands[0], p, src, 'land', query);
  }
});

test('the land signal goes out once per page view even at PC width, and the page never sends the old 4-part path', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/go/tojeong/?src=blog-01');
  await expect.poll(() => beacons.lands.length).toBe(1);
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  await page.waitForTimeout(300);
  expect(beacons.lands).toHaveLength(1);
  expect(beacons).toHaveLength(1);
  expectSignal(beacons.lands[0], 'base', 'blog-01', 'land');
  expectSignal(beacons[0], 'base', 'blog-01', 'app');
});

test.describe('without JavaScript (signals)', () => {
  test.use({ javaScriptEnabled: false, userAgent: UAS[0][2] });
  test('no signal goes out and the web first-screen link stays', async ({ page }) => {
    const beacons = await trap(page);
    await page.goto('/go/tojeong/?src=blog-01');
    await expect(appButton(page)).toHaveAttribute('href', WEB);
    await page.waitForTimeout(300);
    expect(beacons).toHaveLength(0);
    expect(beacons.lands).toHaveLength(0);
  });
});
