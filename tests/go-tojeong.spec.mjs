import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// T-261205-015: 블로그·SNS 글에서 토스 미니앱 「2027 신년 토정비결」로 보내는 다리 쪽(/go/tojeong/).
// 큰 단추 = intoss:// 링크(삼성 인터넷 실측: 웹 쪽 안 링크로 누르면 토스가 바로 열림), 그 아래 = 공유 링크.
// 단추·링크를 누르면 v.kangdaejong.com/go-tojeong/<p>/<src>/<to> 로 질의 없는 내용 없는 신호를 보낸다(T-261206-059: 옛 ?src=…&to=… 질의 꼴 → 경로 꼴).
// 신호는 page.route 로 가로채 실제로 보내지 않는다.
const APP = 'intoss://cheonwon-tojeong';
const SHARE = 'https://tossminiapp.com/s/3E7LbGzi';
const BEACON = 'https://v.kangdaejong.com/go-tojeong';
const BUTTON = '토스 앱 『2027 신년 토정비결』 열기';

const appButton = page => page.getByRole('link', { name: BUTTON });
const shareLink = page => page.locator('main a[data-go-to="share"]');

// T-261206-059: visit-beacon Worker 규칙(claude-automations workers/visit-beacon/worker.mjs 의 BRIDGE_ROUTE)과 같은 정규식.
// 이 밖의 경로는 Worker 가 404 로 끝내 숫자가 안 쌓인다. 모든 신호를 이 규칙으로 확인한다.
const BRIDGE_ROUTE = /^\/go-tojeong\/(?:base|free)\/[A-Za-z0-9_-]{1,32}\/(?:app|share)$/;

// 신호 하나가 POST <BEACON>/<p>/<src>/<to> 꼴인지 본다 — 질의 없음·본문 없음·Worker 규칙 통과.
function expectSignal(request, p, src, to, note) {
  const url = new URL(request.url());
  expect(request.url(), note).toBe(`${BEACON}/${p}/${src}/${to}`);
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

// 신호와 공유 링크 이동을 가로챈다. 바깥으로 나가는 요청은 없다.
async function trap(page) {
  const beacons = [];
  await page.route('https://v.kangdaejong.com/**', route => {
    beacons.push(route.request());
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
  // 처음 열 때 신호를 보내지 않는다.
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

test('pressing the button sends one bodiless signal to /go-tojeong/base/<src>/app, without cookies or referrer', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expectOneSignal(page, beacons);
  const request = beacons[0];
  expectSignal(request, 'base', 'blog-01', 'app');
  expect(request.url()).toBe('https://v.kangdaejong.com/go-tojeong/base/blog-01/app');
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

// T-261206-059: 유료·무료 길 × 이상한 src × 단추·공유 링크의 모든 신호가 Worker 규칙 경로에 맞고 질의가 없다.
test('every signal path matches the visit-beacon Worker route rule and carries no query string', async ({ page }) => {
  const beacons = await trap(page);
  const queries = ['', '?src=blog-01', '?src=<x>', `?src=${'a'.repeat(33)}`, `?src=${'A'.repeat(31)}9`, '?src=blog&p=free', '?src=blog&p=FREE', '?src=blog&p=paid&p=free', '?p=free'];
  const sent = [];
  for (const query of queries) {
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await holdNavigation(page);
    await appButton(page).click();
    await expect.poll(() => beacons.length, `${query} app`).toBe(1);
    sent.push([`${query} app`, beacons[0].url()]);
    beacons.length = 0;
    await page.goto(`/go/tojeong/${query}`);
    await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
    await expect.poll(() => beacons.length, `${query} share`).toBe(1);
    sent.push([`${query} share`, beacons[0].url()]);
  }
  expect(sent).toHaveLength(queries.length * 2);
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
    await page.goto('/go/tojeong/?src=blog-01');
    await holdNavigation(page);
    await appButton(page).click();
    await appButton(page).click();
    await expectOneSignal(page, beacons, `view ${view}`);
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

// T-261206-136 (리뷰 r10 결함 2): 큰 단추를 누르고 1.5초가 지나도 쪽이 계속 보이면(= 토스가 안 열림) 대안 링크가 큰 단추 꼴이 된다.
const STRONG = /(^|\s)go-strong(\s|$)/;

test('the share link is a plain text link until the big button is pressed', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/');
  await page.waitForTimeout(1900);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test('when the page stays visible after pressing the big button, the share link turns into a big button', async ({ page }) => {
  await trap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/tojeong/?src=blog-01');
  const words = await page.locator('main').innerText();
  const before = await shareLink(page).boundingBox();
  await holdNavigation(page);
  await appButton(page).click();
  // 누른 바로 뒤에는 아직 그대로다.
  await page.waitForTimeout(700);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: 3000 });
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
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: 3000 });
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
  await page.waitForTimeout(2200);
  expect(await page.evaluate(() => document.visibilityState)).toBe('visible');
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test('when the page is still hidden 1.5 seconds after the press, the share link stays a plain link', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await page.evaluate(() => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }));
  await appButton(page).click();
  await page.waitForTimeout(2200);
  await expect(shareLink(page)).not.toHaveClass(STRONG);
});

test('pressing the share link alone never turns it into a big button', async ({ page }) => {
  await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await holdNavigation(page);
  await shareLink(page).click();
  await page.waitForTimeout(2200);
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
  await expect(shareLink(page)).toHaveClass(STRONG, { timeout: 3000 });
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

// T-261207-013 (리뷰 r10 결함 4): 카톡·스레드에 이 쪽 링크를 붙이면 회사 공용 카드 대신 토정 전용 그림(1200×630)과 그 설명 글이 보인다.
// 그림 주소는 레이아웃 기본값처럼 절대 주소다. 꼬리(?v=)가 있으면 그림 파일 내용 sha256 앞 16자다. 설명 글에 가격 낱말(원)은 없다.
const SHARE_IMAGE_PATH = '/product-screens/tojeong-share/tojeong.png';
const SHARE_IMAGE = `https://kangdaejong.com${SHARE_IMAGE_PATH}`;
const COMPANY_ALT = '마이너스베타스튜디오 — 만들고';

async function sharePreview(page) {
  return {
    image: await page.locator('meta[property="og:image"]').getAttribute('content'),
    twitter: await page.locator('meta[name="twitter:image"]').getAttribute('content'),
    alt: await page.locator('meta[property="og:image:alt"]').getAttribute('content'),
  };
}

function expectTojeongPreview(preview, note) {
  const url = new URL(preview.image);
  expect(`${url.origin}${url.pathname}`, note).toBe(SHARE_IMAGE);
  expect(url.search, note).toMatch(/^(\?v=[0-9a-f]{16})?$/);
  if (url.search) {
    const hash = createHash('sha256').update(readFileSync(new URL(`../public${SHARE_IMAGE_PATH}`, import.meta.url))).digest('hex').slice(0, 16);
    expect(url.search, note).toBe(`?v=${hash}`);
  }
  expect(preview.twitter, note).toBe(preview.image);
  expect(preview.alt, note).toContain('토정비결');
  expect(preview.alt, note).not.toMatch(/원/);
  expect(preview.alt, note).not.toContain(COMPANY_ALT);
}

test('a shared link shows the Tojeong picture and its words instead of the company card', async ({ page }) => {
  await page.goto('/go/tojeong/');
  expectTojeongPreview(await sharePreview(page));
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
});

test('?p=free shares the same Tojeong picture and words', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const plain = await sharePreview(page);
  for (const query of ['?p=free', '?src=blog&p=free']) {
    await page.goto(`/go/tojeong/${query}`);
    const free = await sharePreview(page);
    expect(free, query).toEqual(plain);
    expectTojeongPreview(free, query);
  }
});

test('the shared picture ships in the build and the test server serves it as a 1200×630 PNG', async ({ page }) => {
  await page.goto('/go/tojeong/');
  const { pathname } = new URL(await page.locator('meta[property="og:image"]').getAttribute('content'));
  expect(pathname).toBe(SHARE_IMAGE_PATH);
  expect(existsSync(new URL(`../dist${pathname}`, import.meta.url))).toBe(true);
  const response = await page.request.get(pathname);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^image\/png/);
  // PNG 머리(IHDR)의 가로·세로가 레이아웃이 적는 og:image:width·height(1200·630)와 같다.
  const body = await response.body();
  expect(body.readUInt32BE(16)).toBe(1200);
  expect(body.readUInt32BE(20)).toBe(630);
});
