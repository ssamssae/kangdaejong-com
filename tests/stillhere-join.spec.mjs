import { test, expect } from '@playwright/test';
import { appStoreHref, playHref, product } from '../src/lib/catalog.mjs';

// T-261102-002: 살아있음 초대 링크 착지 페이지(/stillhere/join/#STILLHERE2:…).
// 기본 기기(Pixel 7)는 Android 라서 intent 링크, iPhone 은 stillhere:// 링크를 확인한다.
// 초대는 주소의 # 뒤에만 있어야 한다 — 어떤 요청(주소·본문·헤더)이나 콘솔에도 나오면 안 된다.
// T-261223-019: 살아있음은 테란 앱 안에 살아 있다. 「서비스 종료 · 새 설치는 받지 않아요」는 옛 단독 앱 이야기라 뺀다.
//   받기 단추는 정본(catalog.json)의 테란 스토어 주소를 따른다: 없으면 눌리지 않는 「곧 나와요」, 넣으면 그 스토어 링크.
// T-261222-055: Android 단추는 테란(com.daejongkang.appinminusbeta)을 연다. 테란이 없으면
//   S.browser_fallback_url 로 이 쪽에 돌아와 「버튼이 안 되면」 안내가 남는다. iPhone 링크는 그대로.
const MARKER = 'T261102JoinMarker';
const invite = `STILLHERE2:${(MARKER + '_-eyJ2IjoyLCJrIjoiYWJjIn0').repeat(12)}`;
const code = encodeURIComponent(invite);
const TERRAN_PACKAGE = 'com.daejongkang.appinminusbeta';
const STILLHERE_PACKAGE = 'com.daejongkang.stillhere';
const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const INVALID = '초대 링크가 올바르지 않아요. 받은 링크를 다시 눌러 주세요.';
const STAY_GUIDE = '「서로 연결」 탭에서 「클립보드에서 붙여넣기」를 누른 뒤 「코드로 연결」을 눌러 주세요.';
const ENDED = /서비스 종료|새 설치는 받지|이미 받은 분만/;
const terran = product('terran').links;
const stores = [
  { id: 'ios', name: '아이폰(App Store)', href: terran.appStoreId && appStoreHref(terran.appStoreId) },
  { id: 'android', name: '안드로이드(Google Play)', href: terran.playPackage && playHref(terran.playPackage) },
];

const openButton = page => page.getByRole('link', { name: '앱에서 연결하기', exact: true });
async function expectTerranInstall(page) {
  await expect(page.getByRole('heading', { name: '앱이 없나요?' })).toBeVisible();
  for (const store of stores) {
    const button = page.locator(`[data-store="${store.id}"]`);
    if (store.href) {
      await expect(button).toHaveText(store.name);
      await expect(button).toHaveAttribute('href', store.href);
    } else {
      await expect(button).toHaveText(`${store.name} · 곧 나와요`);
      await expect(button).toBeDisabled();
    }
  }
  await expect(page.getByText('아이폰·안드로이드 앱은 곧 나와요.')).toHaveCount(stores.some(store => store.href) ? 0 : 1);
  await expect(page.locator('main')).toContainText('「듬뿍」 앱 안에 들어 있어요');
  await expect(page.locator('main')).not.toContainText(ENDED);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', ENDED);
}
async function expectStayOnPageGuide(page) {
  await expect(page.getByRole('heading', { name: '버튼이 안 되면' })).toBeVisible();
  await expect(page.getByRole('button', { name: '초대 링크 복사' })).toBeVisible();
  await expect(page.locator('main')).toContainText(STAY_GUIDE);
}
async function expectTerranAndroidIntent(page) {
  const href = await openButton(page).getAttribute('href');
  expect(href).toContain(`intent://join?code=${code}#Intent;scheme=stillhere;package=${TERRAN_PACKAGE};`);
  expect(href).toContain('S.browser_fallback_url=');
  expect(href).toMatch(/;end$/);
  expect(href).not.toContain(`package=${STILLHERE_PACKAGE}`);
  const fallback = decodeURIComponent(href.split('S.browser_fallback_url=')[1].replace(/;end$/, ''));
  expect(fallback).toBe(page.url());
  expect(page.url()).toContain('/stillhere/join/');
}

test('valid invite on Android: intent button, install links, copy fallback, invite never leaves the page', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const wire = [];
  page.on('request', request => {
    const url = new URL(request.url());
    url.hash = '';
    wire.push([url.href, request.postData() || '', JSON.stringify(request.headers())].join('\n'));
  });
  const logs = [];
  page.on('console', message => logs.push(message.text()));
  const response = await page.goto(`/stillhere/join/#${invite}`);
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('살아있음 연결 초대');
  // 앱이 보내는 초대 글(invite_link.dart inviteText)과 같은 소개 한 줄.
  await expect(page.locator('main')).toContainText('살아있음은 하루 한 번 버튼을 눌러 서로 잘 지내는지 알리는 앱이에요.');
  await expect(page.locator('main')).toContainText('예전 살아있음 앱을 쓰던 분은 그 앱으로도 연결돼요.');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/stillhere/join/');
  await expectTerranAndroidIntent(page);
  await expect(page.getByText(INVALID)).toBeHidden();
  await expectTerranInstall(page);
  await expectStayOnPageGuide(page);
  await page.getByRole('button', { name: '초대 링크 복사' }).click();
  await expect(page.getByRole('status')).toHaveText('복사했어요');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`stillhere://join?code=${code}`);
  // 처음 열 때 앱으로 자동 이동하지 않는다.
  expect(page.url()).toContain(`/stillhere/join/#STILLHERE2:${MARKER}`);
  expect(wire.length).toBeGreaterThan(0);
  expect(wire.filter(item => item.includes(MARKER) || item.includes('STILLHERE2'))).toEqual([]);
  expect(logs.filter(text => text.includes(MARKER))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe('on iPhone', () => {
  test.use({ userAgent: iPhone });
  test('valid invite opens the stillhere scheme, also when the hash is percent-encoded', async ({ page }) => {
    const longest = `STILLHERE2:${'A'.repeat(4096 - 'STILLHERE2:'.length)}`;
    for (const [hash, expected] of [[invite, invite], [encodeURIComponent(invite), invite], [longest, longest]]) {
      await page.goto('about:blank'); // 매번 새로 연다(# 만 바뀌면 같은 화면 안 이동이 된다).
      await page.goto(`/stillhere/join/#${hash}`);
      await expect(openButton(page)).toHaveAttribute('href', `stillhere://join?code=${encodeURIComponent(expected)}`);
      await expect(openButton(page)).not.toHaveAttribute('href', /intent:/);
      await expectStayOnPageGuide(page);
    }
  });
});

test('missing or invalid invite shows the error with install links only', async ({ page }) => {
  const cases = ['', '#', '#hello', `#STILLHERE2:${'A'.repeat(4096)}`, '#STILLHERE2:abc%20def', '#STILLHERE2:abc%0Adef', '#STILLHERE2:%E0%A4%A'];
  for (const hash of cases) {
    await page.goto('about:blank'); // 매번 새로 연다(# 만 바뀌면 같은 화면 안 이동이 된다).
    await page.goto(`/stillhere/join/${hash}`);
    await expect(page.getByText(INVALID), hash).toBeVisible();
    await expect(openButton(page), hash).toHaveCount(0);
    await expect(page.getByRole('button', { name: '초대 링크 복사' }), hash).toBeHidden();
    await expectTerranInstall(page);
  }
  // 같은 화면에서 # 뒤만 바뀌어도 다시 판단한다.
  await page.evaluate(value => { location.hash = value; }, invite);
  await expectTerranAndroidIntent(page);
  await expect(page.getByText(INVALID)).toBeHidden();
  await expectStayOnPageGuide(page);
});

test('support page linked from the invite: goes on in Terran, and stays true for people with the old app', async ({ page }) => {
  await page.goto('/support-stillhere/');
  const main = page.locator('main');
  await expect(main).not.toContainText(ENDED);
  await expect(main).toContainText('「듬뿍」 앱 안에');
  await expect(main).toContainText('예전 살아있음 앱은 2026년 12월에 스토어 판매를 멈췄어요. 이미 받은 분은 계속 쓸 수 있어요.');
  await expect(main).toContainText('‘앱에서 연결하기’를 누르세요');
});

test('assetlinks.json ships in the build for StillHere and Terran Android app links', async ({ request }) => {
  const response = await request.get('/.well-known/assetlinks.json');
  expect(response.status()).toBe(200);
  const statements = JSON.parse(await response.text());
  expect(statements).toHaveLength(2);
  const byPackage = Object.fromEntries(statements.map(statement => [statement.target.package_name, statement]));
  const stillhere = byPackage[STILLHERE_PACKAGE];
  const terran = byPackage[TERRAN_PACKAGE];
  expect(stillhere.relation).toEqual(['delegate_permission/common.handle_all_urls']);
  expect(stillhere.target.namespace).toBe('android_app');
  // 옛 앱 항목은 그대로 둔다. Play 앱 서명 키와 업로드 키 지문.
  expect(stillhere.target.sha256_cert_fingerprints).toEqual([
    'C8:92:BD:19:1F:78:87:08:11:04:D1:30:13:2E:10:46:55:E9:2E:0F:6C:93:31:C4:2B:9F:41:31:25:9E:62:F7',
    'EB:DD:31:6E:86:12:B3:4F:95:85:0B:7E:7F:48:40:C7:12:F2:73:0D:07:6C:1C:CB:EE:DF:73:08:C0:51:18:32',
  ]);
  expect(terran.relation).toEqual(['delegate_permission/common.handle_all_urls']);
  expect(terran.target.namespace).toBe('android_app');
  // 테란 Play 앱 서명 키와 업로드 키 지문(공개 값).
  expect(terran.target.sha256_cert_fingerprints).toEqual([
    '9C:73:52:59:CB:01:EE:5C:60:E8:29:23:49:FE:A5:23:75:FC:04:62:FF:0A:5C:31:1C:28:2C:84:B9:C1:15:3C',
    'B7:88:E1:01:5F:8C:64:08:3B:25:88:F2:C6:64:79:DA:D6:4D:63:2A:D2:CA:69:28:BA:B8:94:3A:68:DB:28:40',
  ]);
});

test('apple-app-site-association serves the same /stillhere/join paths for StillHere and Terran', async ({ request }) => {
  const response = await request.get('/.well-known/apple-app-site-association');
  expect(response.status()).toBe(200);
  const { applinks } = JSON.parse(await response.text());
  expect(applinks.apps).toEqual([]);
  expect(applinks.details.map(detail => detail.appID)).toEqual([
    '46UH85U2B8.com.daejongkang.stillhere',
    '46UH85U2B8.com.daejongkang.appinminusbeta',
  ]);
  const paths = ['/stillhere/join', '/stillhere/join/*'];
  for (const detail of applinks.details) {
    expect(detail.appIDs, detail.appID).toEqual([detail.appID]);
    expect(detail.paths, detail.appID).toEqual(paths);
    expect(detail.components.map(component => component['/']), detail.appID).toEqual(paths);
  }
});
