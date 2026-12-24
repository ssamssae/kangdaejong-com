// T-261224-031: 브릿지 쪽 셋은 저장된 말이 없으면 브라우저의 말을 보고 연다. 회사 홈의 다른 쪽은 한국어가 기본이다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const PAGES = ['/bridge/feedback/', '/bridge/privacy/', '/bridge/'];
const DICT = /\/_astro\/i18n-en\.[^/]*\.js$/;

/** 새 손님의 창. 눈에 보인 채로 본문에 한글이 나온 적이 있는지를 화면이 그려질 때마다 적는다. */
async function visit(browser, { locale, saved, userAgent, dict }) {
  const context = await browser.newContext({ locale, ...(userAgent ? { userAgent } : {}) });
  await context.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
  if (dict) await context.route(DICT, dict);
  await context.addInitScript((saved) => {
    if (saved) localStorage.setItem('mb-lang', saved);
    window.sawKorean = false;
    const look = () => {
      const main = document.querySelector('main');
      if (main && getComputedStyle(main).visibility === 'visible' && /[가-힣]/.test(main.innerText)) window.sawKorean = true;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, saved);
  return { context, page: await context.newPage() };
}
const slowly = async (route) => { await new Promise((resolve) => setTimeout(resolve, 700)); await route.continue(); };

async function expectLang(page, lang) {
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  for (const one of ['ko', 'en']) await expect(page.locator(`mb-header .lang-button[data-lang="${one}"]`)).toHaveAttribute('aria-pressed', String(one === lang));
  expect(await page.locator('main').evaluate((main) => /[가-힣]/.test(main.innerText))).toBe(lang === 'ko');
}

for (const [locale, saved, lang] of [
  ['ko-KR', '', 'ko'], ['en-US', '', 'en'], ['ja-JP', '', 'en'],
  ['ko-KR', 'en', 'en'], ['en-US', 'ko', 'ko'], ['en-US', 'en', 'en'], ['ko-KR', 'ko', 'ko'],
]) test(`${locale}, 저장된 말 ${saved || '없음'} → ${lang}`, async ({ browser }) => {
  const { context, page } = await visit(browser, { locale, saved, dict: slowly });
  for (const path of PAGES) {
    await page.goto(path);
    await expectLang(page, lang);
    if (lang === 'en') expect(await page.evaluate(() => window.sawKorean), `${path} 한국어가 먼저 보임`).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('mb-lang')), `${path} 저장`).toBe(saved || null);
  }
  await context.close();
});

test('영어로 열린 쪽에서 KO 를 누르면 한국어로 바뀌고 다음 쪽도 한국어다', async ({ browser }) => {
  const { context, page } = await visit(browser, { locale: 'en-US' });
  await page.goto('/bridge/feedback/');
  await expectLang(page, 'en');
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expectLang(page, 'ko');
  await page.goto('/bridge/privacy/');
  await expectLang(page, 'ko');
  await context.close();
});

test('회사 홈의 다른 쪽은 영어 브라우저에서도 한국어로 열린다', async ({ browser }) => {
  const { context, page } = await visit(browser, { locale: 'en-US' });
  await page.goto('/bridge/');
  await expectLang(page, 'en');
  for (const path of ['/', '/products/', '/organization/']) {
    await page.goto(path);
    await expectLang(page, 'ko');
  }
  await context.close();
});

test('검색 로봇에게는 한국어 그대로 보인다', async ({ browser }) => {
  const { context, page } = await visit(browser, { locale: 'en-US', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/140.0.0.0 Safari/537.36' });
  await page.goto('/bridge/');
  await expectLang(page, 'ko');
  await expect(page).toHaveTitle('브릿지 — 마이너스베타스튜디오');
  await context.close();
});

test('영어 사전이 오지 않으면 4초 뒤에 한국어라도 보여 준다', async ({ browser }) => {
  const { context, page } = await visit(browser, { locale: 'en-US', dict: (route) => route.abort() });
  await page.clock.install();
  await page.goto('/bridge/feedback/');
  await expect(page.locator('main')).toBeHidden();
  await page.clock.runFor(4_000);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByLabel('무엇이 안 됐나요?')).toBeVisible();
  await context.close();
});
