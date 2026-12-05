import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// T-261205-015: 블로그·SNS 글에서 토스 미니앱 「2027 신년 토정비결」로 보내는 다리 쪽(/go/tojeong/).
// 큰 단추 = intoss:// 링크(삼성 인터넷 실측: 웹 쪽 안 링크로 누르면 토스가 바로 열림), 그 아래 = 공유 링크.
// 단추·링크를 누르면 ?src=<출처> 를 실은 내용 없는 신호를 v.kangdaejong.com 으로 보낸다.
// 신호는 page.route 로 가로채 실제로 보내지 않는다.
const APP = 'intoss://cheonwon-tojeong';
const SHARE = 'https://tossminiapp.com/s/3E7LbGzi';
const BEACON = 'https://v.kangdaejong.com/go-tojeong';
const BUTTON = '토스 앱 『2027 신년 토정비결』 열기';

const appButton = page => page.getByRole('link', { name: BUTTON });
const shareLink = page => page.locator('main a[data-go-to="share"]');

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

test('pressing the button sends one bodiless signal carrying ?src, without cookies or referrer', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog-01');
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  const request = beacons[0];
  const url = new URL(request.url());
  expect(url.origin + url.pathname).toBe(BEACON);
  expect(url.searchParams.get('src')).toBe('blog-01');
  expect(url.searchParams.get('to')).toBe('app');
  expect(request.url()).toContain('src=blog-01');
  expect(request.method()).toBe('POST');
  expect(request.postData()).toBeNull();
  const headers = await request.allHeaders();
  expect(headers.cookie).toBeUndefined();
  expect(headers.referer).toBeUndefined();
});

test('the share link also sends the signal and still leaves for the share address', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=threads_2027');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expect.poll(() => beacons.length).toBe(1);
  const url = new URL(beacons[0].url());
  expect(url.searchParams.get('src')).toBe('threads_2027');
  expect(url.searchParams.get('to')).toBe('share');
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
    const url = new URL(beacons[0].url());
    expect(url.searchParams.get('src'), query).toBe('unknown');
    expect(beacons[0].url(), query).not.toContain('<');
  }
  // 32자는 그대로 보낸다.
  beacons.length = 0;
  const longest = 'A'.repeat(31) + '9';
  await page.goto(`/go/tojeong/?src=${longest}`);
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  expect(new URL(beacons[0].url()).searchParams.get('src')).toBe(longest);
});

test('a failing signal does not stop the share link from leaving', async ({ page }) => {
  await page.route('https://v.kangdaejong.com/**', route => route.abort('connectionrefused'));
  await page.route('https://tossminiapp.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>share</title>' }));
  await page.goto('/go/tojeong/?src=blog-01');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
});

// T-261206-012: 주소에 정확히 ?p=free 가 있을 때만 큰 단추가 앱의 무료 길(intoss://cheonwon-tojeong/free)을 열고,
// 두 신호 끝에 &p=free 가 붙는다. 그 밖의 p 값·없음이면 단추·신호가 지금과 같다.
const FREE_APP = 'intoss://cheonwon-tojeong/free';

test('?p=free points the big button at the free route and tags the signal with p=free', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(appButton(page)).toHaveCount(1);
  await expect(appButton(page)).toHaveAttribute('href', FREE_APP);
  await page.waitForLoadState('networkidle');
  expect(beacons).toHaveLength(0);
  await holdNavigation(page);
  await appButton(page).click();
  await expect.poll(() => beacons.length).toBe(1);
  const url = new URL(beacons[0].url());
  expect(url.origin + url.pathname).toBe(BEACON);
  expect(url.search).toBe('?src=blog&to=app&p=free');
  expect(beacons[0].method()).toBe('POST');
  expect(beacons[0].postData()).toBeNull();
});

test('?p=free share link still leaves for the share address and its signal carries p=free', async ({ page }) => {
  const beacons = await trap(page);
  await page.goto('/go/tojeong/?src=blog&p=free');
  await expect(shareLink(page)).toHaveAttribute('href', SHARE);
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expect.poll(() => beacons.length).toBe(1);
  expect(new URL(beacons[0].url()).search).toBe('?src=blog&to=share&p=free');
});

test('a missing or other p value leaves the button and the signal exactly as before', async ({ page }) => {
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
    expect(new URL(beacons[0].url()).search, query).toBe('?src=blog&to=app');
  }
  // 공유 링크 신호도 p 가 없다.
  beacons.length = 0;
  await page.goto('/go/tojeong/?src=blog&p=paid');
  await Promise.all([page.waitForURL(SHARE), shareLink(page).click()]);
  await expect.poll(() => beacons.length).toBe(1);
  expect(new URL(beacons[0].url()).search).toBe('?src=blog&to=share');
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
