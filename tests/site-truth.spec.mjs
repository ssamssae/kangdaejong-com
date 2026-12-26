// T-261226-111: 지은 화면에서 보는 것 — 폰 폭에서 옆으로 안 밀림(한국어·영어·글자 200%), 단추 글이 안 잘림, 영어 화면의 머리말·꼬리말, 설명서로 넘기는 말, 접은 앱의 말.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { products } from '../src/lib/catalog.mjs';

const PAGES = ['/', '/products/', '/terran/', '/bridge/', '/tojeong/', '/cheotireum/', '/ipta/', '/seoul-station/', '/seoul-station/food/', '/revenue/', '/now/', '/organization/', '/system/', '/notice/', '/our-sai/support/', '/support-calcalarm/', '/support-deumppuk/', '/apps/hanjul/', '/books/ai-app-shift-worker/', '/protein/'];

async function open(browser, { width, lang }) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, locale: 'ko-KR' });
  await context.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)), contentType: 'text/javascript' }));
  await context.addInitScript((lang) => localStorage.setItem('mb-lang', lang), lang);
  return { context, page: await context.newPage() };
}
async function visit(page, path, lang) {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.evaluate(() => document.fonts.ready);
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
// 폰의 큰 글씨처럼 모든 글자와 줄 높이를 두 배로 키운다(머리말·꼬리말 안쪽까지).
const enlarge = (page) => page.evaluate(() => {
  const all = [];
  const walk = (root) => { for (const el of root.querySelectorAll('*')) { all.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
  walk(document);
  const sizes = all.map((el) => { const s = getComputedStyle(el); return [el, parseFloat(s.fontSize), s.lineHeight]; });
  for (const [el, size, line] of sizes) {
    if (!el.style) continue;
    el.style.setProperty('font-size', `${size * 2}px`, 'important');
    if (line.endsWith('px')) el.style.setProperty('line-height', `${parseFloat(line) * 2}px`, 'important');
  }
});
// 단추의 글이 단추 밖으로 나간 것들.
const spilled = (page) => page.evaluate(() => [...document.querySelectorAll('.mb-btn, .r-button, .mb-option, .tb-store')].flatMap((el) => {
  const box = el.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(el);
  const text = range.getBoundingClientRect();
  if (!box.width || !text.width) return [];
  return text.top < box.top - 1.5 || text.bottom > box.bottom + 1.5 || text.left < box.left - 1.5 || text.right > box.right + 1.5 ? [`${el.className}: ${el.textContent.trim()}`] : [];
}));

for (const lang of ['ko', 'en']) {
  for (const width of [320, 360, 390]) {
    test(`${lang} ${width}px: 옆으로 밀리지 않는다`, async ({ browser }) => {
      test.setTimeout(90_000);
      const { context, page } = await open(browser, { width, lang });
      for (const path of PAGES) {
        await visit(page, path, lang);
        expect(await sideways(page), path).toBeLessThanOrEqual(0);
      }
      await context.close();
    });
  }
  for (const width of [320, 390]) {
    test(`${lang} ${width}px 글자 200%: 옆으로 밀리지 않고 단추 글이 단추 안에 있다`, async ({ browser }) => {
      test.setTimeout(90_000);
      const { context, page } = await open(browser, { width, lang });
      for (const path of PAGES) {
        await visit(page, path, lang);
        await enlarge(page);
        expect(await sideways(page), path).toBeLessThanOrEqual(0);
        expect(await spilled(page), path).toEqual([]);
      }
      await context.close();
    });
  }
}

test('한 줄짜리 단추는 56px 그대로다', async ({ browser }) => {
  const { context, page } = await open(browser, { width: 1280, lang: 'ko' });
  await visit(page, '/terran/', 'ko');
  for (const button of await page.locator('.terran-stores .mb-btn').all()) expect((await button.boundingBox()).height).toBe(56);
  await context.close();
});

test('매출 표의 「근거」는 폭 320 에서 한 줄에 여러 글자가 들어간다', async ({ browser }) => {
  const { context, page } = await open(browser, { width: 320, lang: 'ko' });
  await visit(page, '/revenue/', 'ko');
  for (const cell of await page.locator('.revenue-table tbody td:nth-child(3)').all()) expect((await cell.boundingBox()).width).toBeGreaterThan(150);
  await context.close();
});

test('영어 화면의 머리말·꼬리말에 한국어가 남지 않는다', async ({ browser }) => {
  const { context, page } = await open(browser, { width: 1280, lang: 'en' });
  for (const path of ['/', '/bridge/', '/protein/']) {
    await visit(page, path, 'en');
    const left = await page.evaluate(() => [...document.querySelectorAll('mb-header, mb-footer')].flatMap((host) => {
      const walker = document.createTreeWalker(host.shadowRoot, NodeFilter.SHOW_TEXT);
      const out = [];
      for (let node; (node = walker.nextNode());) if (node.parentElement && !node.parentElement.closest('style, script, [data-i18n-skip]') && /[가-힣]/.test(node.nodeValue)) out.push(node.nodeValue.trim());
      for (const el of host.shadowRoot.querySelectorAll('[aria-label]:not([data-i18n-skip])')) if (/[가-힣]/.test(el.getAttribute('aria-label'))) out.push(el.getAttribute('aria-label'));
      return out;
    }));
    expect(left, path).toEqual([]);
  }
  await context.close();
});

test('고른 말을 설명서 주소로 넘긴다', async ({ browser }) => {
  const { context, page } = await open(browser, { width: 1280, lang: 'en' });
  await visit(page, '/bridge/', 'en');
  const guide = (part) => page.locator(`main a[href*="${part}"]`).first();
  for (const name of ['claude', 'codex', 'cursor', 'grok']) await expect(guide(`/product/${name}-telegram-bridge/`)).toHaveAttribute('href', `/product/${name}-telegram-bridge/?lang=en`);
  await expect(guide('/claude-slack-bridge/')).toHaveAttribute('href', 'https://founder.kangdaejong.com/claude-slack-bridge/?lang=en');
  await expect(guide('grokbot-telegram-bridge/blob')).toHaveAttribute('href', /\/README\.md$/);
  await expect(page.locator('main a[href="https://github.com/ssamssae/claude-telegram-bridge/releases"]')).toHaveCount(1);
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(guide('/product/claude-telegram-bridge/')).toHaveAttribute('href', '/product/claude-telegram-bridge/?lang=ko');
  await expect(guide('grokbot-telegram-bridge/blob')).toHaveAttribute('href', /\/README\.ko\.md$/);
  await context.close();
});

test('접은 앱의 지원 쪽: 받을 수 있다는 말이 없고, 말한 처리방침 링크가 있고, 토스 앱은 끝나는 날을 보인다', async ({ page }) => {
  for (const p of products.filter((p) => p.status === 'retired' && p.links?.support)) {
    await page.goto(p.links.support);
    const text = await page.locator('main').innerText();
    expect(text, p.id).not.toMatch(/받을 수 있어요|공개되어 있/);
    if (text.includes('개인정보 쪽')) await expect(page.locator(`main a[href="${p.links.privacy}"]`).first(), p.id).toBeVisible();
    if (p.platforms?.includes('toss')) {
      await expect(page.locator('.support-head .intro-label')).toHaveText('2027년 1월 18일에 끝나요');
      expect(text, p.id).not.toContain('서비스 종료');
    }
  }
});
