// T-261224-031: 브릿지 피드백 칸. 서버는 가짜다 — 진짜 주소로는 아무것도 가지 않는다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const API = 'https://feedback.kangdaejong.com/api/reports';
const FULL = '/bridge/feedback/?v=0.0.1&ai=claude&m=telegram&os=wsl';
const WORDS = '사진을 보냈는데\n답이 오지 않아요.';

/** 답을 정해 두고, 쪽이 보낸 것을 모은다. */
async function fakeServer(page, answer) {
  const got = [];
  await page.route('https://feedback.kangdaejong.com/**', async (route) => {
    const request = route.request();
    got.push({ url: request.url(), method: request.method(), type: request.headers()['content-type'], cookie: request.headers().cookie, body: request.postDataJSON() });
    await answer(route, got.length);
  });
  return got;
}
const reply = (status, body = {}) => (route) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
const text = (page) => page.getByLabel('무엇이 안 됐나요?');
const email = (page) => page.getByLabel('답 받을 메일(안 써도 돼요)');
const send = (page) => page.locator('form [type="submit"]');

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
});

test('보낸 뒤에는 고맙다고 하고 칸을 비운다', async ({ page }) => {
  const got = await fakeServer(page, reply(201, { ok: true }));
  await page.goto(FULL);
  await text(page).fill(`  ${WORDS}  `);
  await email(page).fill('guest@example.com');
  await send(page).click();
  await expect(page.getByRole('heading', { name: '보냈어요. 고마워요' })).toBeVisible();
  await expect(page.locator('form')).toBeHidden();
  expect(got).toEqual([{ url: API, method: 'POST', type: 'application/json', cookie: undefined, body: { text: WORDS, email: 'guest@example.com', v: '0.0.1', ai: 'claude', m: 'telegram', os: 'wsl', lang: 'ko', website: '' } }]);
  await page.getByRole('button', { name: '하나 더 알리기' }).click();
  await expect(text(page)).toHaveValue('');
  await expect(text(page)).toBeFocused();
});

test('링크의 값은 정한 것만 보이고 누르면 빠진다', async ({ page }) => {
  const got = await fakeServer(page, reply(201, { ok: true }));
  await page.goto('/bridge/feedback/?v=%3Cb%3E1&ai=chatgpt&m=slack&os=macos&extra=secret');
  const facts = page.locator('[data-fact]:visible');
  await expect(facts).toHaveText(['메신저: 슬랙', '컴퓨터: 맥']);
  await facts.nth(1).click();
  await expect(facts.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await text(page).fill('안 돼요');
  await send(page).click();
  await expect.poll(() => got.length).toBe(1);
  expect(got[0].body).toEqual({ text: '안 돼요', email: '', v: '', ai: '', m: 'slack', os: '', lang: 'ko', website: '' });
});

test('링크에 값이 없으면 그 칸이 안 보인다', async ({ page }) => {
  await page.goto('/bridge/feedback/');
  await expect(send(page)).toBeEnabled();
  await expect(page.getByText('같이 보내는 값')).toBeHidden();
});

for (const [name, answer, words] of [
  ['횟수를 넘겼을 때(429)', reply(429, { error: 'daily_limit' }), '오늘 받을 수 있는 횟수를 넘겼어요'],
  ['받지 않는 글(400)', reply(400, { error: 'bad_request' }), '보낼 수 없는 글이에요'],
  ['다른 곳에서 연 쪽(403)', reply(403, { error: 'forbidden' }), '지금은 보낼 수 없어요'],
  ['서버 고장(500)', reply(500), '보내지 못했어요'],
  ['연결이 끊겼을 때', (route) => route.abort('connectionrefused'), '보내지 못했어요'],
]) test(`${name}: 까닭을 말하고 쓴 글을 그대로 둔다`, async ({ page }) => {
  await fakeServer(page, answer);
  await page.goto(FULL);
  await text(page).fill(WORDS);
  await email(page).fill('guest@example.com');
  await send(page).click();
  await expect(page.getByRole('alert')).toContainText(words);
  await expect(page.locator('[data-failed]:visible')).toHaveCount(1);
  await expect(page.locator('[data-failed-mail]')).toBeVisible();
  await expect(text(page)).toHaveValue(WORDS);
  await expect(email(page)).toHaveValue('guest@example.com');
  await expect(send(page)).toBeEnabled();
  await expect(send(page)).toHaveText('보내기', { useInnerText: true });
});

test('서버가 답하지 않으면 15초 뒤 알리고, 다시 누르면 보낸다', async ({ page }) => {
  await page.clock.install();
  const got = await fakeServer(page, (route, count) => (count === 1 ? new Promise(() => {}) : reply(201, { ok: true })(route)));
  await page.goto(FULL);
  await text(page).fill(WORDS);
  await send(page).click();
  await expect(page.getByText('보내는 중이에요')).toBeVisible();
  await expect(send(page)).toBeDisabled();
  await expect.poll(() => got.length).toBe(1);
  await page.clock.runFor(15_000);
  await expect(page.getByRole('alert')).toContainText('답이 오지 않아서');
  await expect(text(page)).toHaveValue(WORDS);
  await send(page).click();
  await expect(page.getByRole('heading', { name: '보냈어요. 고마워요' })).toBeVisible();
  expect(got).toHaveLength(2);
});

test('빈 글과 틀린 메일은 보내지 않는다', async ({ page }) => {
  const got = await fakeServer(page, reply(201, { ok: true }));
  await page.goto('/bridge/feedback/');
  await text(page).fill('   \n ');
  await send(page).click();
  await expect(page.getByText('무엇이 안 됐는지 적어 주세요.')).toBeVisible();
  await expect(text(page)).toBeFocused();
  await text(page).fill('안 돼요');
  await email(page).fill('메일 아님');
  await send(page).click();
  await expect(page.getByText('메일 주소를 다시 봐 주세요.')).toBeVisible();
  await expect(email(page)).toBeFocused();
  expect(got).toEqual([]);
  await expect(text(page)).toHaveAttribute('maxlength', '2000');
});

test('숨은 칸은 눈에도, 읽어 주는 도구에도, 탭 키에도 걸리지 않는다', async ({ page }) => {
  await page.goto('/bridge/feedback/');
  const trap = page.locator('[name="website"]');
  await expect(trap).toHaveAttribute('tabindex', '-1');
  await expect(trap).toHaveAttribute('autocomplete', 'off');
  await expect(page.locator('[aria-hidden="true"]', { has: trap })).toHaveCount(1);
  await email(page).focus();
  await page.keyboard.press('Tab');
  await expect(send(page)).toBeFocused();
  expect(await page.locator('.feedback-trap').evaluate((node) => { const box = node.getBoundingClientRect(); return box.width <= 1 && box.height <= 1; })).toBe(true);
});

test('영어로 보면 글이 모두 영어이고 lang 도 en 으로 간다', async ({ page }) => {
  const got = await fakeServer(page, (route, count) => reply(count === 1 ? 429 : 201)(route));
  await page.goto(FULL);
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('[name="text"]').fill('No answer');
  await send(page).click();
  await expect(page.getByRole('alert')).toContainText("today's limit");
  const hangul = () => page.locator('main').evaluate((main) => /[가-힣]/.test(main.innerText + main.querySelector('textarea').placeholder));
  expect(await hangul()).toBe(false);
  await send(page).click();
  await expect(page.getByRole('heading', { name: 'Sent. Thank you' })).toBeVisible();
  expect(await hangul()).toBe(false);
  expect(got.map((one) => one.body.lang)).toEqual(['en', 'en']);
});

for (const lang of ['ko', 'en']) test(`${lang}: 폰과 컴퓨터 너비에서 넘치지 않는다`, async ({ page }) => {
  await fakeServer(page, reply(500));
  await page.goto(FULL);
  await page.locator(`mb-header .lang-button[data-lang="${lang}"]`).click();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.locator('[name="text"]').fill('a'.repeat(300));
  await send(page).click();
  await expect(page.locator('[data-failed="down"]')).toBeVisible();
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${lang} ${width}`).toBeLessThanOrEqual(0);
    for (const button of await page.locator('main button:visible').all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('브릿지 쪽과 개인정보 안내가 이 칸으로 이어진다', async ({ page }) => {
  await page.goto('/bridge/');
  await expect(page.locator('main a[href="/bridge/feedback/"]')).toHaveCount(2);
  await page.goto('/bridge/privacy/#feedback');
  await expect(page.locator('#feedback')).toHaveText('브릿지 피드백 칸');
  await expect(page.locator('main')).toContainText('90일이 지나면 저절로 지웁니다');
  for (const fact of ['저장 위치는 싱가포르', '클로드(Anthropic, PBC, 미국)에게 보여 주고', '텔레그램에 온 알림은 저절로 지워지지 않습니다']) await expect(page.locator('main')).toContainText(fact);
  await page.locator('main a[href="/bridge/feedback/"]').click();
  await expect(page.getByRole('heading', { name: '안 되는 것을 알려 주세요' })).toBeVisible();
});
