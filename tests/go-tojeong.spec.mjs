import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// T-261205-015: 블로그·SNS 글에서 토스 미니앱 「2027 신년 토정비결」로 보내는 다리 쪽(/go/tojeong/).
// 큰 단추 = intoss:// 링크(삼성 인터넷 실측: 웹 쪽 안 링크로 누르면 토스가 바로 열림), 그 아래 = 공유 링크.
// 단추·링크를 누르면 v.kangdaejong.com/go-tojeong/<p>/<src>/<to> 로 질의 없는 내용 없는 신호를 보낸다(T-261206-059: 옛 ?src=…&to=… 질의 꼴 → 경로 꼴).
// T-261207-065: 경로가 5조각 /<p>/<src>/<to>/<br> 이 된다. to 에 land(쪽을 열면 한 번)가 더해지고, br = 브라우저 종류 이름(naver·ios·samsung·chrome·other)이다.
// 신호는 page.route 로 가로채 실제로 보내지 않는다.
const APP = 'intoss://cheonwon-tojeong';
const SHARE = 'https://tossminiapp.com/s/3E7LbGzi';
const BEACON = 'https://v.kangdaejong.com/go-tojeong';
const BUTTON = '토스 앱 『2027 신년 토정비결』 열기';

const appButton = page => page.getByRole('link', { name: BUTTON });
const shareLink = page => page.locator('main .go-fallback a[data-go-to="share"]');
// T-261207-065: 네이버 앱 안에서만 보이는 안내 한 줄·공유 주소 글자 링크 한 줄(같은 share 신호).
const shareAddress = page => page.locator('main .go-naver-url a[data-go-to="share"]');
const naverNote = page => page.locator('main .go-naver-note');

// T-261206-059: visit-beacon Worker 규칙(claude-automations workers/visit-beacon/worker.mjs 의 BRIDGE_ROUTE)과 같은 정규식.
// 이 밖의 경로는 Worker 가 404 로 끝내 숫자가 안 쌓인다. 모든 신호를 이 규칙으로 확인한다.
// T-261207-061: p 조각에 상품 직행 값 6개(gilil·ireum·gunghap·saju·samjae·sinnyeon)를 더한다. Worker 규칙은 다른 PR 이 같은 값 목록으로 바꾼다.
// T-261207-065: 신호 계약 5조각 — to 에 land 를 더하고 br(naver·samsung·chrome·ios·other) 조각을 붙인다. Worker 규칙은 다른 PR(T-261207-066)이 같은 꼴로 바꾼다.
const BRIDGE_ROUTE = /^\/go-tojeong\/(?:base|free|gilil|ireum|gunghap|saju|samjae|sinnyeon)\/[A-Za-z0-9_-]{1,32}\/(?:land|app|share)\/(?:naver|samsung|chrome|ios|other)$/;
// 시험 기본 기기(playwright.config 의 Pixel 7 = 안드로이드 크롬 UA)의 br.
const DEFAULT_BR = 'chrome';

// 신호 하나가 POST <BEACON>/<p>/<src>/<to>/<br> 꼴인지 본다 — 질의 없음·본문 없음·Worker 규칙 통과.
function expectSignal(request, p, src, to, note, br = DEFAULT_BR) {
  const url = new URL(request.url());
  expect(request.url(), note).toBe(`${BEACON}/${p}/${src}/${to}/${br}`);
  expect(url.search, note).toBe('');
  expect(url.pathname, note).toMatch(BRIDGE_ROUTE);
  expect(request.method(), note).toBe('POST');
  expect(request.postData(), note).toBeNull();
}

// 한 번 누름 = 신호 1개. 옛 꼴·새 꼴이 같이 나가면 발행기가 두 번 센다. 두 번째 신호가 뒤늦게 오지 않는지 잠깐 기다린 뒤 센다.
async function expectOneSignal(page, beacons, note) {
  await expect.poll(() => beacons.length, note).toBe(1);
  await page.waitForTimeout(300);
  expect(beacons, note).toHaveLength(1);
}

// T-261207-065: 쪽을 열기만 해도 land 신호가 가므로, trap 을 안 쓰는 시험에서도 신호가 실제로 나가지 않게 기본으로 막는다.
//   (뒤에 건 page.route 가 먼저 돈다 — trap·실패 시험의 가로채기가 이 기본보다 앞선다.)
test.beforeEach(async ({ page }) => {
  await page.route('https://v.kangdaejong.com/**', route => route.fulfill({ status: 204 }));
});

// 신호와 공유 링크 이동을 가로챈다. 바깥으로 나가는 요청은 없다.
// T-261207-065: to 조각으로 나눠 담는다. beacons = 누름 신호(app·share — to 를 못 읽는 이상한 신호도 여기 들어가 꼴 검사에서 걸린다),
//   beacons.lands = 도착(land) 신호. 누름 신호만 세는 시험은 그대로 beacons 를 센다.
async function trap(page) {
  const beacons = [];
  beacons.lands = [];
  await page.route('https://v.kangdaejong.com/**', route => {
    const request = route.request();
    const to = new URL(request.url()).pathname.split('/')[4];
    (to === 'land' ? beacons.lands : beacons).push(request);
    return route.fulfill({ status: 204 });
  });
  await page.route('https://tossminiapp.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>share</title>' }));
  return beacons;
}

// 맞춤 스킴(intoss://) 이동을 시험 브라우저가 따라가지 않게 기본 동작만 막는다. 쪽의 신호 처리는 그대로 돈다.
const holdNavigation = page => page.evaluate(() => document.addEventListener('click', event => event.preventDefault()));

test('one big button opens the Toss mini app, the share link sits below it, no price words', async ({ page }) => {
  const response = await page.goto('/go/tojeong/');
  expect(response.status()).toBe(200);
  await expect(appButton(page)).toHaveCount(1);
  await expect(appButton(page)).toHaveAttribute('href', APP);
  await expect(appButton(page)).toBeVisible();
  await expect(page.locator('main')).toContainText('토스 앱이 안 열리면');
  await expect(shareLink(page)).toHaveCount(1);
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  // 큰 단추가 공유 링크보다 위에 있다.
  const [button, share] = await Promise.all([appButton(page).boundingBox(), shareLink(page).boundingBox()]);
  expect(button.y + button.height).toBeLessThanOrEqual(share.y);
  // 가격 문구가 없다(쪽 글·제목·설명).
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/원/);
  expect(await page.title()).not.toMatch(/원/);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /원/);
  // 처음 열 때 쪽이 스스로 다른 곳(intoss:// 등)으로 넘어가지 않는다.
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

test('the share link also sends the signal and still leaves for the share address', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=threads_2027');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expectOneSignal(page, beacons);
  expectSignal(beacons[0], 'base', 'threads_2027', 'share');
});

test('a strange, too long or missing src is sent as unknown', async ({ page }) => {
  const beacons = await trap(page);
  const cases = ['?src=%3Cx%3E', '?src=<x>', `?src=${'a'.repeat(33)}`, '?src=blog%2001', '?src=', '', '?from=blog-01'];
  for (const query of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'unknown', 'app', query);
    expect(beacons[0].url(), query).not.toContain('<');
  }
  // 32자는 그대로 보낸다.
  beacons.length = 0;
  const longest = 'A'.repeat(31) + '9';
  await page.goto(`/go/tojeong/?src=${longest}`);
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  expectSignal(beacons[0], 'base', longest, 'app');
});

test('a failing signal does not stop the share link from leaving', async ({ page }) => {
  await page.route('https://v.kangdaejong.com/**', route => route.abort('connectionrefused'));
  await page.route('https://tossminiapp.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>share</title>' }));
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
});

// T-261206-012: 주소에 정확히 ?p=free 가 있을 때만 큰 단추가 앱의 무료 길(intoss://cheonwon-tojeong/free)을 연다.
// T-261206-059: 그때 두 신호의 p 조각이 free(/go-tojeong/free/<src>/<to>)가 된다. 그 밖의 p 값·없음이면 단추는 그대로, 신호 p 조각은 base 다.
const FREE_APP = 'intoss://cheonwon-tojeong/free';

test('?p=free points the big button at the free route and sends the signal down /go-tojeong/free/<src>/app', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(appButton(page)).toHaveCount(1);
  await expect(appButton(page)).toHaveAttribute('href', FREE_APP);
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expectOneSignal(page, beacons);
  expectSignal(beacons[0], 'free', 'blog', 'app');
});

test('?p=free share link still leaves for the share address and its signal goes to /go-tojeong/free/<src>/share', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expectOneSignal(page, beacons);
  expectSignal(beacons[0], 'free', 'blog', 'share');
});

test('a missing or other p value leaves the button as before and sends the signal down /go-tojeong/base/<src>/<to>', async ({ page }) => {
  const beacons = await trap(page);
  const cases = ['?src=blog', '?src=blog&p=FREE', '?src=blog&p=paid', '?src=blog&p=', '?src=blog&p=paid&p=free', '?src=blog&p=free%20'];
  for (const query of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', APP);
    await expect(shareLink(page), query).toHaveAttribute('href', SHARE);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'blog', 'app', query);
  }
  // 공유 링크 신호도 base 길이다.
  beacons.length = 0;
  await page.goto('/go/tojeong/?src=blog&p=paid');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expect.poll(() => beacons.length).toBe(1);
  expectSignal(beacons[0], 'base', 'blog', 'share');
});

// T-261207-061: 상품 직행. ?p= 가 정확히 하나이고 아래 6개 중 하나면 큰 단추가 그 상품 첫 화면(intoss://cheonwon-tojeong/p/<값>)을 열고,
//   두 신호의 p 조각이 그 값(/go-tojeong/<값>/<src>/<to>)이 된다. 공유 링크·QR 은 그대로(늘 미니앱 첫 화면).
//   대소문자 다름·목록 밖 값(suri 등)·여러 개·빈 값·앞뒤 빈칸은 지금처럼 첫 화면·base 다.
const PRODUCTS = ['gilil', 'ireum', 'gunghap', 'saju', 'samjae', 'sinnyeon'];
const productApp = product => `${APP}/p/${product}`;

for (const product of PRODUCTS) {
  test(`?p=${product} points the big button at the ${product} product screen and sends one signal down /go-tojeong/${product}/<src>/app`, async ({ page }) => {
    const beacons = await trap(page);
    await page.goto(`/go/tojeong/?src=blog-${product}&p=${product}`);
    await expect(appButton(page)).toHaveCount(1);
    await expect(appButton(page)).toHaveAttribute('href', productApp(product));
    await expect(shareLink(page)).toHaveAttribute('href', SHARE);
    await page.waitForLoadState('networkidle');
    expect(beacons).toHaveLength(0);
    await holdNavigation(page);
    await appButton(page).click();
    await expectOneSignal(page, beacons, `${product} app`);
    expectSignal(beacons[0], product, `blog-${product}`, 'app', product);
  });

  test(`?p=${product} share link still leaves for the share address and its signal goes to /go-tojeong/${product}/<src>/share`, async ({ page }) => {
    const beacons = await trap(page);
    await page.goto(`/go/tojeong/?src=blog-${product}&p=${product}`);
    await expect(shareLink(page)).toHaveAttribute('href', SHARE);
    await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
    await expectOneSignal(page, beacons, `${product} share`);
    expectSignal(beacons[0], product, `blog-${product}`, 'share', product);
  });
}

test('a product value in other case, outside the list, given twice, empty or with a space falls back to the first screen and base', async ({ page }) => {
  const beacons = await trap(page);
  const cases = ['?p=GILIL', '?p=Ireum', '?p=suri', '?p=tojeong', '?p=gilil&p=ireum', '?p=gilil&p=gilil', '?p=ireum&p=free', '?p=gilil%20', '?p=%20gilil', '?p=gilil/', '?p=p/gilil', '?p='];
  for (const query of cases) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await expect(appButton(page), query).toHaveAttribute('href', APP);
    await expect(shareLink(page), query).toHaveAttribute('href', SHARE);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, query).toBe(1);
    expectSignal(beacons[0], 'base', 'unknown', 'app', query);
  }
});

test('?p=<product> changes nothing else: same words, title, share link, canonical, robots and no price words', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const plain = {
    text: await page.locator('main').innerText(),
    title: await page.title(),
    description: await page.locator('meta[name="description"]').getAttribute('content'),
  };
  for (const product of PRODUCTS) {
    await page.goto(`/go/tojeong/?src=blog&p=${product}`);
    await expect(appButton(page), product).toHaveAttribute('href', productApp(product));
    const text = await page.locator('main').innerText();
    expect(text, product).toBe(plain.text);
    expect(text, product).not.toMatch(/원/);
    expect(await page.title(), product).toBe(plain.title);
    await expect(page.locator('meta[name="description"]'), product).toHaveAttribute('content', plain.description);
    await expect(shareLink(page), product).toHaveAttribute('href', SHARE);
    await expect(page.locator('link[rel="canonical"]'), product).toHaveAttribute('href', 'https://kangdaejong.com/go/tojeong/');
    await expect(page.locator('meta[name="robots"]'), product).toHaveAttribute('content', /noindex/);
    // QR 은 늘 미니앱 첫 화면 그림이다.
    await expect(page.locator('main img[src="/qr/cheonwon-tojeong.svg"]'), product).toHaveCount(1);
  }
});

// T-261206-059: 유료·무료 길 × 이상한 src × 단추·공유 링크의 모든 신호가 Worker 규칙 경로에 맞고 질의가 없다.
// T-261207-061: 상품 직행 값 6개와 그 이상한 꼴도 같이 본다.
test('every signal path matches the visit-beacon Worker route rule and carries no query string', async ({ page }) => {
  const beacons = await trap(page);
  const queries = [
    '', '?src=blog-01', '?src=<x>', `?src=${'a'.repeat(33)}`, `?src=${'A'.repeat(31)}9`, '?src=blog&p=free', '?src=blog&p=FREE', '?src=blog&p=paid&p=free', '?p=free',
    '?src=blog-gilil&p=gilil', '?src=blog-ireum&p=ireum', '?src=blog&p=gunghap', '?src=blog&p=saju', '?src=blog&p=samjae', '?src=blog&p=sinnyeon', '?p=gilil&src=<x>',
    '?src=blog&p=GILIL', '?src=blog&p=suri', '?src=blog&p=gilil&p=ireum', '?src=blog&p=gilil%20',
  ];
  const sent = [];
  // T-261207-065: 보기마다 오는 land 신호도 같이 본다(보기 2번 × land 1 + 누름 1).
  for (const query of queries) {
    beacons.length = 0;
    beacons.lands.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, `${query} app`).toBe(1);
    await expect.poll(() => beacons.lands.length, `${query} land 1`).toBe(1);
    sent.push([`${query} land 1`, beacons.lands[0].url()]);
    sent.push([`${query} app`, beacons[0].url()]);
    beacons.length = 0;
    beacons.lands.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
    await expect.poll(() => beacons.length, `${query} share`).toBe(1);
    await expect.poll(() => beacons.lands.length, `${query} land 2`).toBe(1);
    sent.push([`${query} land 2`, beacons.lands[0].url()]);
    sent.push([`${query} share`, beacons[0].url()]);
  }
  expect(sent).toHaveLength(queries.length * 4);
  for (const [note, address] of sent) {
    const url = new URL(address);
    expect(url.origin, note).toBe('https://v.kangdaejong.com');
    expect(url.search, note).toBe('');
    expect(url.pathname, note).toMatch(BRIDGE_ROUTE);
  }
});

test('?p=free changes nothing else: same words, title, share link, canonical, robots and no price words', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const plain = {
    text: await page.locator('main').innerText(),
    title: await page.title(),
    description: await page.locator('meta[name="description"]').getAttribute('content'),
  };
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(appButton(page)).toHaveAttribute('href', FREE_APP);
  const text = await page.locator('main').innerText();
  expect(text).toBe(plain.text);
  expect(text).not.toMatch(/원/);
  expect(await page.title()).toBe(plain.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', plain.description);
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/go/tojeong/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('?p=free still ships the plain first-screen link in the built HTML', async ({ page }) => {
    await page.goto('/go/tojeong/?src=blog&p=free');
    await expect(appButton(page)).toHaveAttribute('href', APP);
  });
  // T-261207-061: 상품 직행도 쪽 스크립트가 바꾼다. 스크립트가 없으면 첫 화면 링크 그대로다.
  test('?p=gilil still ships the plain first-screen link in the built HTML', async ({ page }) => {
    await page.goto('/go/tojeong/?src=blog-gilil&p=gilil');
    await expect(appButton(page)).toHaveAttribute('href', APP);
  });
});

test('fits a 390px phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/');
  await expect(appButton(page)).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const box = await appButton(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

// T-261206-136 (리뷰 r10 결함 3): 신호는 같은 페이지 보기에서 to(app·share)별 첫 누름만 보낸다. 이동(기본 href)은 매번 그대로다.
test('pressing the big button twice sends one app signal; the share link then sends its own one', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  // 누를 때마다 링크 누름이 그대로 일어나는지 센다(시험에서는 holdNavigation 이 실제 이동만 막는다).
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
  await shareLink(page).click();
  await shareLink(page).click();
  await expect.poll(() => beacons.length, 'share x2').toBe(2);
  await page.waitForTimeout(300);
  expect(beacons).toHaveLength(2);
  expectSignal(beacons[1], 'base', 'blog-01', 'share');
  // 다섯 번 누름 모두 링크의 원래 주소 그대로였다(href 가 안 바뀜).
  expect(await page.evaluate(() => window.__presses)).toEqual([APP, APP, APP, SHARE, SHARE]);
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
    // T-261207-065: land 도 보기마다 한 번이다.
    expect(beacons.lands, `view ${view} land`).toHaveLength(1);
    expectSignal(beacons.lands[0], 'base', 'blog-01', 'land', `view ${view} land`);
  }
});

test('the second press of the share link still leaves for the share address without a second signal', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  // 첫 누름은 이동만 막아 같은 페이지 보기에 머문다.
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await shareLink(page).click();
  await expectOneSignal(page, beacons, 'first press');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await page.waitForTimeout(300);
  expect(beacons).toHaveLength(1);
});

// T-261206-136 (리뷰 r10 결함 2): 큰 단추를 누른 뒤 쪽이 계속 보이면(= 토스가 안 열림) 대안 링크가 큰 단추 꼴이 된다.
// T-261207-012: 기다림 1.5초 → 2.5초(S24 실측: 토스가 1.5초보다 늦게 열린 적이 있다). 2초에는 아직 보통 링크다.
//   누른 뒤 visibilitychange(hidden)·pagehide·window blur 중 하나라도 오면(= 토스가 열림) 보통 링크로 남는다.
const STRONG = /(^|\s)go-strong(\s|$)/;
const WAIT_MS = 2500;

// 큰 단추 누름 시각(쪽 안 시계)과 대안 링크가 큰 단추 꼴이 된 시각을 쪽 안에서 잰다. 시험 쪽 지연과 무관하게 기다림 길이를 본다.
const timeStrong = page => page.evaluate(() => {
  window.__pressedAt = 0;
  window.__strongAt = 0;
  document.addEventListener('click', event => {
    if (event.target.closest('a[data-go-to="app"]')) window.__pressedAt = performance.now();
  }, true);
  const alt = document.querySelector('main .go-fallback a[data-go-to="share"]');
  new MutationObserver(() => {
    if (!window.__strongAt && alt.classList.contains('go-strong')) window.__strongAt = performance.now();
  }).observe(alt, { attributes: true, attributeFilter: ['class'] });
});

test('the share link is a plain text link until the big button is pressed', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/');
  await page.waitForTimeout(WAIT_MS + 500);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test('when the page stays visible after pressing the big button, the share link turns into a big button', async ({ page }) => {
  await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-01');
  const words = await page.locator('main').innerText();
  const before = await shareLink(page).boundingBox();
  await holdNavigation(page);
  await timeStrong(page);
  await appButton(page).click();
  // 누르고 2초에는 아직 그대로다.
  await page.waitForTimeout(2000);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
  // 2.5초가 지나면 큰 단추 꼴이 된다.
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: 3000 });
  const { pressedAt, strongAt } = await page.evaluate(() => ({ pressedAt: window.__pressedAt, strongAt: window.__strongAt }));
  expect(pressedAt).toBeGreaterThan(0);
  expect(strongAt - pressedAt).toBeGreaterThanOrEqual(WAIT_MS - 50);
  expect(strongAt - pressedAt).toBeLessThan(WAIT_MS + 1500);
  const [button, after] = await Promise.all([appButton(page).boundingBox(), shareLink(page).boundingBox()]);
  // 큰 단추와 같은 폭·높이의 단추 꼴이고, 여전히 큰 단추 아래에 있다.
  expect(after.width).toBeGreaterThan(before.width);
  expect(Math.round(after.width)).toBe(Math.round(button.width));
  expect(Math.round(after.height)).toBe(Math.round(button.height));
  expect(button.y + button.height).toBeLessThanOrEqual(after.y);
  const look = el => { const style = getComputedStyle(el); return [style.backgroundColor, style.color, style.textDecorationLine]; };
  // .mb-btn 의 배경색 전환이 끝날 때까지 기다린다(붙은 바로 뒤에는 중간 색이 잡힐 수 있다). 두 단추를 매번 함께 다시 잰다.
  const looks = async () => { const [share, app] = await Promise.all([shareLink(page).evaluate(look), appButton(page).evaluate(look)]); return { share, app }; };
  await expect.poll(async () => { const { share, app } = await looks(); return share.join('|') === app.join('|'); }).toBe(true);
  const settled = await looks();
  expect(settled.share).toEqual(settled.app);
  // 글자·주소는 그대로이고 옆으로 넘치지 않는다.
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  await expect(appButton(page)).toHaveAttribute('href', APP);
  expect((await page.locator('main').innerText()).replace(/\s+/g, ' ')).toBe(words.replace(/\s+/g, ' '));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the share link turned into a big button still leaves for the share address', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  // 큰 단추 누름의 이동만 막는다(맞춤 스킴). 대안 링크 누름은 그대로 둔다.
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await appButton(page).click();
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: WAIT_MS + 1500 });
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
});

test('when the page gets hidden after pressing the big button (Toss opened), the share link stays a plain link', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await appButton(page).click();
  // 토스가 열려 쪽이 숨겨졌다가, 손님이 금방 돌아와 다시 보이는 흐름.
  await page.evaluate(() => {
    const set = state => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); document.dispatchEvent(new Event('visibilitychange')); };
    set('hidden');
    setTimeout(() => set('visible'), 400);
  });
  await page.waitForTimeout(WAIT_MS + 500);
  expect(await page.evaluate(() => document.visibilityState)).toBe('visible');
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test('when the page is still hidden 2.5 seconds after the press, the share link stays a plain link', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await page.evaluate(() => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }));
  await appButton(page).click();
  await page.waitForTimeout(WAIT_MS + 500);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

// T-261207-012: 토스가 열릴 때 visibilitychange 대신 pagehide 나 window blur 만 오는 브라우저도 「토스가 열림」으로 본다.
for (const [name, fire] of [
  ['pagehide', () => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))],
  ['window blur', () => window.dispatchEvent(new FocusEvent('blur'))],
]) {
  test(`when ${name} comes after pressing the big button (Toss opened), the share link stays a plain link`, async ({ page }) => {
    await trap(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/go/tojeong/?src=blog-01');
    await holdNavigation(page);
    await appButton(page).click();
    await page.evaluate(fire);
    await page.waitForTimeout(WAIT_MS + 500);
    expect(await page.evaluate(() => document.visibilityState)).toBe('visible');
    await expect(shareLink(page)).not.toHaveClass(STRONG);
  });
}

test('pressing the big button again starts the check over: a blur before the new press does not count', async ({ page }) => {
  await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await appButton(page).click();
  await page.evaluate(() => window.dispatchEvent(new FocusEvent('blur')));
  await page.waitForTimeout(300);
  // 손님이 토스에서 돌아와 큰 단추를 다시 눌렀는데 이번에는 안 열린 흐름.
  await appButton(page).click();
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: WAIT_MS + 1500 });
});

test('pressing the share link alone never turns it into a big button', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await shareLink(page).click();
  await page.waitForTimeout(WAIT_MS + 500);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test.describe('without JavaScript (T-261206-136)', () => {
  test.use({ javaScriptEnabled: false });
  test('both links keep their plain href and the share link stays a plain text link', async ({ page }) => {
    await page.goto('/go/tojeong/?src=blog-01');
    await expect(appButton(page)).toHaveAttribute('href', APP);
    await expect(shareLink(page)).toHaveAttribute('href', SHARE);
    await expect(shareLink(page)).toBeVisible();
    await expect(shareLink(page)).not.toHaveClass(STRONG);
  });
});

// T-261206-153 (리뷰 r10 결함 5): 320px 폭·글자 200%에서도 큰 단추 글이 단추 안에 다 들어가고 옆으로 넘치지 않는다.
// 글자 크기 값이 px 라 html font-size 만으로는 안 커질 수 있어, 쪽 글자(html)와 두 단추의 글자를 함께 2배로 키운다.
const enlarge = page => page.evaluate(() => {
  const links = [...document.querySelectorAll('main a[data-go-to]')];
  const sizes = links.map(link => parseFloat(getComputedStyle(link).fontSize));
  document.documentElement.style.fontSize = '200%';
  links.forEach((link, index) => { link.style.fontSize = `${sizes[index] * 2}px`; });
});
// 단추 안 글 상자(Range)가 단추 상자 안에 있는지 잰다.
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
const noSidewaysScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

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
    // 글이 여러 줄이 되어 단추가 커졌다(56px 고정이 아니다).
    expect(big.box.height).toBeGreaterThan(plain.box.height);
    expect(big.box.right).toBeLessThanOrEqual(width);
    expect(await noSidewaysScroll(page)).toBe(true);
    await expect(appButton(page)).toHaveText(BUTTON);
  });
}

test('at 320px with text at 200% the share link turned into a big button also keeps its words inside', async ({ page }) => {
  await trap(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/go/tojeong/');
  await holdNavigation(page);
  await appButton(page).click();
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: WAIT_MS + 1500 });
  expectFits(await fit(shareLink(page)), 'plain');
  await enlarge(page);
  const big = await fit(shareLink(page));
  expectFits(big, '200%');
  expect(big.box.height).toBeGreaterThanOrEqual(56);
  expect(big.box.right).toBeLessThanOrEqual(320);
  expectFits(await fit(appButton(page)), 'app 200%');
  expect(await noSidewaysScroll(page)).toBe(true);
});

// T-261206-153 (리뷰 r10 결함 7): 공용 헤더·푸터가 없어 큰 단추가 첫 화면 위쪽에 온다. 「본문으로 건너뛰기」는 남는다.
test('no shared header or footer; the skip link stays and the big button sits near the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/');
  await page.waitForLoadState('load');
  await expect(page.locator('mb-header')).toHaveCount(0);
  await expect(page.locator('mb-footer')).toHaveCount(0);
  await expect(page.locator('a.skip-link[href="#main-content"]')).toHaveCount(1);
  await expect(page.locator('main#main-content')).toHaveCount(1);
  const [heading, button] = await Promise.all([page.locator('main h1').boundingBox(), appButton(page).boundingBox()]);
  // 쪽 맨 위에는 제목뿐이다(헤더가 있으면 제목이 그 높이만큼 내려간다).
  expect(heading.y).toBeLessThan(60);
  expect(button.y + button.height).toBeLessThan(300);
});

// T-261206-153 (리뷰 r10 결함 7): PC 폭에서만 QR 그림과 한 줄 안내가 보인다. 폰 폭에서는 숨긴다. 가격 말은 없다.
const qr = page => page.locator('main img[src="/qr/cheonwon-tojeong.svg"]');
const QR_NOTE = '휴대폰 카메라로 찍으면 토스 앱에서 열려요';

test('the QR picture shows on a 1280px screen with its one-line note, below the links', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const response = await page.goto('/go/tojeong/');
  expect(response.status()).toBe(200);
  await expect(qr(page)).toHaveCount(1);
  await expect(qr(page)).toBeVisible();
  await expect(qr(page)).toHaveAttribute('alt', '토스 앱에서 2027 신년 토정비결을 여는 QR');
  await expect(qr(page)).toHaveAttribute('loading', 'lazy');
  await expect(page.getByText(QR_NOTE)).toBeVisible();
  // 그림이 실제로 읽혔고(깨진 그림 아님) 찍을 만한 크기다.
  await expect.poll(() => qr(page).evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(appButton(page)).toBeVisible();
  const [picture, share, button] = await Promise.all([qr(page).boundingBox(), shareLink(page).boundingBox(), appButton(page).boundingBox()]);
  expect(picture.width).toBeGreaterThanOrEqual(120);
  expect(Math.round(picture.width)).toBe(Math.round(picture.height));
  expect(share.y + share.height).toBeLessThanOrEqual(picture.y);
  expect(button.y + button.height).toBeLessThanOrEqual(picture.y);
  const text = await page.locator('main').innerText();
  expect(text).toContain(QR_NOTE);
  expect(text).not.toMatch(/원/);
  expect(await qr(page).getAttribute('alt')).not.toMatch(/원/);
  expect(await noSidewaysScroll(page)).toBe(true);
});

test('the QR picture and its note are hidden on a 390px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/');
  await expect(qr(page)).toHaveCount(1);
  await expect(qr(page)).toBeHidden();
  await expect(page.getByText(QR_NOTE)).toBeHidden();
  const text = await page.locator('main').innerText();
  expect(text).not.toContain(QR_NOTE);
  expect(text).not.toMatch(/원/);
  await expect(appButton(page)).toBeVisible();
});

// T-261207-012: PC 폭(QR 이 보이는 900px 이상)에서는 큰 단추가 intoss:// 로 넘어가지 않는다
//   (에고 Chromium 실측: ERR_UNKNOWN_URL_SCHEME 오류 화면). 쪽이 이동을 막고 QR 을 강조하며, 대안 링크는 보통 링크로 남는다.
//   폰 폭(900px 미만)은 그대로 intoss:// 로 이동한다. 신호(app)는 두 폭 모두 첫 누름 1번이다.
// 쪽이 이동을 막았는지는 document 의 bubble 단계 click 리스너에서 event.defaultPrevented 로 읽는다(시험이 먼저 막지 않는다).
const QR_STRONG = /(^|\s)go-qr--strong(\s|$)/;
const qrBox = page => page.locator('main p.go-qr');
const readPrevented = (page, { hold }) => page.evaluate(holdAfterReading => {
  window.__prevented = [];
  document.addEventListener('click', event => {
    if (!event.target.closest('a[data-go-to="app"]')) return;
    window.__prevented.push(event.defaultPrevented);
    // 폰 폭 시험만: 쪽의 판단을 읽은 뒤에 막는다(시험 브라우저는 intoss:// 를 따라갈 수 없다).
    if (holdAfterReading) event.preventDefault();
  });
}, hold);

test('on a 1280px screen the big button stays on the page and points at the QR instead of opening intoss://', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/go/tojeong/?src=blog-01');
  await expect(qrBox(page)).not.toHaveClass(QR_STRONG);
  const plainBorder = await qrBox(page).evaluate(el => parseFloat(getComputedStyle(el).borderTopWidth));
  await readPrevented(page, { hold: false });
  await appButton(page).click();
  // 쪽이 기본 이동을 막았다.
  expect(await page.evaluate(() => window.__prevented)).toEqual([true]);
  await expect(page).toHaveURL(/\/go\/tojeong\/\?src=blog-01$/);
  // QR 문단이 강조된다(테두리·굵은 안내 글자). 그림·글자는 그대로다.
  await expect(qrBox(page)).toHaveClass(QR_STRONG);
  await expect(qr(page)).toBeVisible();
  await expect(qr(page)).toBeInViewport();
  const strong = await qrBox(page).evaluate(el => ({
    border: parseFloat(getComputedStyle(el).borderTopWidth),
    weight: Number(getComputedStyle(el.querySelector('span')).fontWeight),
  }));
  expect(plainBorder).toBe(0);
  expect(strong.border).toBeGreaterThan(0);
  expect(strong.weight).toBeGreaterThanOrEqual(600);
  await expect(page.getByText(QR_NOTE)).toBeVisible();
  // 신호는 1개(첫 누름), 3초 뒤에도 대안 링크는 보통 링크다.
  await expectOneSignal(page, beacons, '1280 app');
  expectSignal(beacons[0], 'base', 'blog-01', 'app');
  await page.waitForTimeout(3000);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
  // 큰 단추·대안 링크의 주소는 그대로다.
  await expect(appButton(page)).toHaveAttribute('href', APP);
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  expect(await noSidewaysScroll(page)).toBe(true);
});

test('on a 390px phone the big button still leaves for intoss:// (the page does not stop it)', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-01');
  await expect(appButton(page)).toHaveAttribute('href', APP);
  await readPrevented(page, { hold: true });
  await appButton(page).click();
  expect(await page.evaluate(() => window.__prevented)).toEqual([false]);
  await expect(appButton(page)).toHaveAttribute('href', APP);
  await expect(qrBox(page)).not.toHaveClass(QR_STRONG);
  await expectOneSignal(page, beacons, '390 app');
});

// T-261207-061: 상품 직행이어도 PC 폭 동작은 같다 — 이동을 막고 QR(늘 미니앱 첫 화면)을 강조한다. 신호 p 조각만 상품 값이다.
test('on a 1280px screen ?p=gilil still points at the QR instead of opening intoss:// and sends one gilil signal', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/go/tojeong/?src=blog-gilil&p=gilil');
  await expect(appButton(page)).toHaveAttribute('href', productApp('gilil'));
  await readPrevented(page, { hold: false });
  await appButton(page).click();
  expect(await page.evaluate(() => window.__prevented)).toEqual([true]);
  await expect(page).toHaveURL(/\/go\/tojeong\/\?src=blog-gilil&p=gilil$/);
  await expect(qrBox(page)).toHaveClass(QR_STRONG);
  await expect(qr(page)).toBeVisible();
  await expectOneSignal(page, beacons, '1280 gilil app');
  expectSignal(beacons[0], 'gilil', 'blog-gilil', 'app');
});

// T-261207-061: 폰 폭에서 상품 직행 단추도 쪽이 막지 않고 intoss://cheonwon-tojeong/p/<값> 으로 넘어간다.
test('on a 390px phone ?p=ireum still leaves for the ireum product screen (the page does not stop it)', async ({ page }) => {
  const beacons = await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-ireum&p=ireum');
  await readPrevented(page, { hold: true });
  await appButton(page).click();
  expect(await page.evaluate(() => window.__prevented)).toEqual([false]);
  await expect(appButton(page)).toHaveAttribute('href', productApp('ireum'));
  await expectOneSignal(page, beacons, '390 ireum app');
  expectSignal(beacons[0], 'ireum', 'blog-ireum', 'app');
});

// T-261207-065: 도착(land) 신호 · 브라우저 종류(br) · 네이버 앱 안 큰 단추.
//   쪽을 열면 land 신호가 같은 보기에서 한 번 간다. 누름 신호(app·share)는 지금처럼 to 별 첫 누름 한 번이다. 모두 5조각 /<p>/<src>/<to>/<br>.
//   br 판정(navigator.userAgent, 위에서부터 먼저 맞는 것): NAVER( → naver · iPhone/iPad/iPod → ios · SamsungBrowser/ → samsung
//   · Chrome/ 이 있고 「; wv)」가 없음 → chrome · 그 밖 → other. UA 원문·그 일부는 신호에 없다(주소가 계약 꼴과 글자까지 같다).
const UAS = [
  ['Naver app on Android', 'naver', 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.3)'],
  ['Samsung Internet', 'samsung', 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36'],
  ['Chrome on Android', 'chrome', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'],
  ['Safari on iPhone', 'ios', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'],
  ['Firefox on Android', 'other', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'],
];
// 규칙 순서(네이버가 iOS 보다 먼저)·「; wv)」 거름·iPad 를 보는 덧붙임 경우. land 의 br 만 본다.
const MORE_UAS = [
  ['Naver app on iPhone', 'naver', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.6.6)'],
  ['an Android in-app web view', 'other', 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36'],
  ['Chrome on iPad', 'ios', 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'],
];
const NAVER_NOTE = '네이버 앱에서는 토스가 바로 안 열릴 수 있어요. 아래 단추를 눌러 주세요.';

for (const [name, br, userAgent] of UAS) {
  test.describe(`${name} (br=${br})`, () => {
    test.use({ userAgent });

    test(`opening the page sends one land signal, then the first presses send one app and one share signal, all /<p>/<src>/<to>/${br}`, async ({ page }) => {
      const beacons = await trap(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/go/tojeong/?src=blog-01');
      expect(await page.evaluate(() => navigator.userAgent)).toBe(userAgent);
      // 열기만 했을 때 = land 1개, 누름 신호 0개.
      await expect.poll(() => beacons.lands.length, `${name} land`).toBe(1);
      await page.waitForTimeout(300);
      expect(beacons.lands).toHaveLength(1);
      expect(beacons).toHaveLength(0);
      expectSignal(beacons.lands[0], 'base', 'blog-01', 'land', `${name} land`, br);
      const headers = await beacons.lands[0].allHeaders();
      expect(headers.cookie).toBeUndefined();
      expect(headers.referer).toBeUndefined();
      // 큰 단추 두 번 = app 1개.
      await holdNavigation(page);
      await appButton(page).click();
      await appButton(page).click();
      await expectOneSignal(page, beacons, `${name} app`);
      expectSignal(beacons[0], 'base', 'blog-01', 'app', `${name} app`, br);
      // 대안 링크 두 번 = share 1개. land 는 그대로 1개다.
      await shareLink(page).click();
      await shareLink(page).click();
      await expect.poll(() => beacons.length, `${name} share`).toBe(2);
      await page.waitForTimeout(300);
      expect(beacons).toHaveLength(2);
      expectSignal(beacons[1], 'base', 'blog-01', 'share', `${name} share`, br);
      expect(beacons.lands).toHaveLength(1);
      for (const request of [...beacons.lands, ...beacons]) {
        const url = new URL(request.url());
        expect(url.pathname, name).toMatch(BRIDGE_ROUTE);
        expect(url.pathname.split('/'), name).toHaveLength(6);
      }
    });

    if (br === 'naver') {
      test('the share link is a big button from the start, with the note above it and the address line below it', async ({ page }) => {
        await trap(page);
        await page.setViewportSize({ width: 360, height: 780 });
        await page.goto('/go/tojeong/?src=blog-01');
        // 아무것도 누르기 전에 이미 큰 단추 꼴이다.
        await expect(shareLink(page)).toHaveClass(STRONG);
        await expect(shareLink(page)).toBeVisible();
        await expect(shareLink(page)).toHaveAttribute('href', SHARE);
        await expect(naverNote(page)).toBeVisible();
        await expect(naverNote(page)).toHaveText(NAVER_NOTE);
        await expect(shareAddress(page)).toHaveCount(1);
        await expect(shareAddress(page)).toBeVisible();
        await expect(shareAddress(page)).toHaveText(SHARE);
        await expect(shareAddress(page)).toHaveAttribute('href', SHARE);
        // 주소 글자 줄은 글자 링크 그대로다(큰 단추 꼴 아님).
        await expect(shareAddress(page)).not.toHaveClass(STRONG);
        // 큰 단추(intoss://)는 그대로 맨 위에 있다.
        await expect(appButton(page)).toHaveAttribute('href', APP);
        const [button, note, share, address] = await Promise.all([appButton(page), naverNote(page), shareLink(page), shareAddress(page)].map(el => el.boundingBox()));
        expect(button.y + button.height).toBeLessThanOrEqual(note.y);
        expect(note.y + note.height).toBeLessThanOrEqual(share.y);
        expect(share.y + share.height).toBeLessThanOrEqual(address.y);
        // 큰 단추와 같은 폭의 단추 꼴이다.
        expect(Math.round(share.width)).toBe(Math.round(button.width));
        expect(share.height).toBeGreaterThanOrEqual(44);
        expect(address.height).toBeGreaterThanOrEqual(44);
        const text = await page.locator('main').innerText();
        expect(text).toContain(NAVER_NOTE);
        expect(text).toContain(SHARE);
        expect(text).not.toMatch(/원/);
        expect(await noSidewaysScroll(page)).toBe(true);
      });

      test('the address line sends the one share signal and leaves for the share address', async ({ page }) => {
        const beacons = await trap(page);
        await page.goto('/go/tojeong/?src=blog-01');
        await Promise.all([page.waitForURL(SHARE), shareAddress(page).click()]);
        await expectOneSignal(page, beacons, 'address line');
        expectSignal(beacons[0], 'base', 'blog-01', 'share', 'address line', 'naver');
      });

      test('the address line and the big-button share link share one share signal per page view', async ({ page }) => {
        const beacons = await trap(page);
        await page.goto('/go/tojeong/?src=blog-01');
        await holdNavigation(page);
        await shareLink(page).click();
        await shareAddress(page).click();
        await expectOneSignal(page, beacons, 'share link + address line');
        expectSignal(beacons[0], 'base', 'blog-01', 'share', 'share link + address line', 'naver');
      });

      test('after pressing the big button and waiting 2.5 seconds, only the share link is a big button; the address line stays a text link', async ({ page }) => {
        await trap(page);
        await page.setViewportSize({ width: 360, height: 780 });
        await page.goto('/go/tojeong/?src=blog-01');
        await holdNavigation(page);
        await appButton(page).click();
        await page.waitForTimeout(WAIT_MS + 500);
        await expect(shareLink(page)).toHaveClass(STRONG);
        await expect(shareAddress(page)).not.toHaveClass(STRONG);
        await expect(shareAddress(page)).toBeVisible();
      });

      test('a failing signal leaves the Naver screen as it is', async ({ page }) => {
        await page.route('https://v.kangdaejong.com/**', route => route.abort('connectionrefused'));
        await page.route('https://tossminiapp.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>share</title>' }));
        await page.goto('/go/tojeong/?src=blog-01');
        await expect(shareLink(page)).toHaveClass(STRONG);
        await expect(naverNote(page)).toBeVisible();
        await expect(shareAddress(page)).toBeVisible();
        await expect(appButton(page)).toHaveAttribute('href', APP);
        await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
      });
    } else {
      test('the screen stays as before: no note, no address line, a plain share link until the big button is pressed', async ({ page }) => {
        await trap(page);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/go/tojeong/?src=blog-01');
        await expect(shareLink(page)).toBeVisible();
        await expect(shareLink(page)).not.toHaveClass(STRONG);
        await expect(naverNote(page)).toBeHidden();
        await expect(shareAddress(page)).toHaveCount(1);
        await expect(shareAddress(page)).toBeHidden();
        const text = await page.locator('main').innerText();
        expect(text).not.toContain(NAVER_NOTE);
        expect(text).not.toContain(SHARE);
        // 큰 단추를 누르고 2.5초 뒤 큰 단추 꼴이 되는 것은 대안 링크뿐이고, 주소 글자 줄은 숨은 채 그대로다.
        await holdNavigation(page);
        await appButton(page).click();
        await expect(shareLink(page)).toHaveClass(STRONG, { timeout: WAIT_MS + 1500 });
        await expect(shareAddress(page)).toBeHidden();
        await expect(shareAddress(page)).not.toHaveClass(STRONG);
      });
    }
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
  await appButton(page).click();
  await shareLink(page).evaluate(el => el.addEventListener('click', event => event.preventDefault(), { once: true }));
  await shareLink(page).click();
  await expect.poll(() => beacons.length).toBe(2);
  await page.waitForTimeout(300);
  expect(beacons.lands).toHaveLength(1);
  expect(beacons).toHaveLength(2);
  expectSignal(beacons.lands[0], 'base', 'blog-01', 'land');
  expectSignal(beacons[0], 'base', 'blog-01', 'app');
  expectSignal(beacons[1], 'base', 'blog-01', 'share');
});

test.describe('without JavaScript (T-261207-065)', () => {
  test.use({ javaScriptEnabled: false, userAgent: UAS[0][2] });
  test('the Naver note and address line stay hidden and no signal goes out', async ({ page }) => {
    const beacons = await trap(page);
    await page.goto('/go/tojeong/?src=blog-01');
    await expect(naverNote(page)).toBeHidden();
    await expect(shareAddress(page)).toBeHidden();
    await expect(shareLink(page)).toBeVisible();
    await page.waitForTimeout(300);
    expect(beacons).toHaveLength(0);
    expect(beacons.lands).toHaveLength(0);
  });
});
