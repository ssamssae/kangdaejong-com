// T-261229-066: 숫자 묶음이 본문 글을 바꾸지 않는지 본다.
// ① 묶기와 되돌리기 ② 한국어 → EN → 한국어 ③ EN 본문이 사전으로 옮긴 원래 글과 같음 ④ 저장된 EN으로 연 첫 화면.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dict from '../src/data/i18n-en.json' with { type: 'json' };

const PAGES = ['/cheotireum/', '/now/', '/books/ai-app-shift-worker/'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const components = fileURLToPath(new URL('../public/mb-components.js', import.meta.url));
const keepNumbersSource = readFileSync(new URL('../src/scripts/keep-numbers.js', import.meta.url), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const dialog = document.getElementById('mb-notice');
      if (dialog && dialog.open) dialog.close();
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: components, contentType: 'application/javascript' }));
});

function clip(text, index) {
  return text.slice(Math.max(0, index - 24), index + 48);
}

function firstDiff(actual, expected) {
  const limit = Math.min(actual.length, expected.length);
  let index = 0;
  while (index < limit && actual[index] === expected[index]) index += 1;
  return `index ${index} actual ${JSON.stringify(clip(actual, index))} expected ${JSON.stringify(clip(expected, index))} lengths ${actual.length}/${expected.length}`;
}

async function mainText(page) {
  return page.locator('main').evaluate((main) => main.textContent);
}

async function expectedEnglish(page, path) {
  const html = await (await page.request.get(path)).text();
  return page.evaluate(({ html, dict, months }) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('main');
    const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
    const nodes = [];
    const walker = doc.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    for (const textNode of nodes) {
      const parent = textNode.parentElement;
      if (!parent || skip.has(parent.tagName) || parent.closest('[data-i18n-skip]')) continue;
      const original = textNode.nodeValue;
      const key = original.replace(/\s+/g, ' ').trim();
      if (!key) continue;
      let next;
      if (Object.prototype.hasOwnProperty.call(dict, key)) next = dict[key];
      else {
        const date = key.match(/^(\d{4})년 (\d{1,2})월 (\d{1,2})일$/);
        if (date && Number(date[2]) >= 1 && Number(date[2]) <= 12) next = `${months[Number(date[2]) - 1]} ${Number(date[3])}, ${date[1]}`;
      }
      if (next === undefined) continue;
      textNode.nodeValue = original.match(/^\s*/)[0] + next + original.match(/\s*$/)[0];
    }
    return main.textContent;
  }, { html, dict, months: MONTHS });
}

async function openKorean(page, path) {
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('main span[data-keep-num]').first()).toBeAttached();
}

test('묶으면 실제 쪽의 2,000원이 nowrap span이고 되돌리면 같은 글 조각이다', async ({ page }) => {
  await openKorean(page, '/cheotireum/');
  const live = await page.locator('main span[data-keep-num]', { hasText: '2,000원' }).evaluateAll((spans) => {
    const span = spans.find((item) => item.textContent === '2,000원');
    const range = document.createRange();
    range.selectNodeContents(span);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return {
      text: span.textContent,
      nowrap: getComputedStyle(span).whiteSpace,
      selected: selection.toString(),
      joiner: span.textContent.includes('\u2060'),
    };
  });
  expect(live).toEqual({ text: '2,000원', nowrap: 'nowrap', selected: '2,000원', joiner: false });

  const restored = await page.evaluate(async (code) => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const mod = await import(url);
    const real = [...document.querySelectorAll('main p, main li')].map((element) => element.textContent).find((text) => text.includes('2,000원'));
    const host = document.createElement('div');
    host.innerHTML = '<p id="sample"></p><pre><code>1,000원</code></pre><textarea>2,000원</textarea><p id="match-count">12,000원</p><span data-food-count-num>12,000원</span><p id="plain">코드 밖 3,000원</p>';
    document.body.append(host);
    host.querySelector('#sample').textContent = real;
    const sample = host.querySelector('#sample');
    const before = [...sample.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
    mod.wrapNumbers(host);
    const span = [...sample.querySelectorAll('span[data-keep-num]')].find((item) => item.textContent === '2,000원');
    const result = {
      real: real.includes('2,000원'),
      nowrap: span ? getComputedStyle(span).whiteSpace : '',
      text: span ? span.textContent : '',
      code: Boolean(host.querySelector('code span[data-keep-num]')),
      area: Boolean(host.querySelector('textarea span')),
      count: Boolean(host.querySelector('#match-count span')),
      food: Boolean(host.querySelector('[data-food-count-num] span')),
      plain: host.querySelector('#plain span[data-keep-num]')?.textContent || '',
    };
    mod.unwrapNumbers(host);
    const after = [...sample.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
    result.sameNode = after.length === before.length && after.every((node, index) => node === before[index]);
    result.sameValue = after.map((node) => node.nodeValue).join('\n') === before.map((node) => node.nodeValue).join('\n');
    host.remove();
    return result;
  }, keepNumbersSource);
  expect(restored).toEqual({
    real: true,
    nowrap: 'nowrap',
    text: '2,000원',
    code: false,
    area: false,
    count: false,
    food: false,
    plain: '3,000원',
    sameNode: true,
    sameValue: true,
  });
});

for (const path of PAGES) {
  test(`${path} 한국어에서 EN으로 갔다가 돌아와도 본문이 같고 EN은 고치기 전과 같다`, async ({ page }) => {
    await openKorean(page, path);
    const korean = await mainText(page);
    const source = await (await page.request.get(path)).text();
    const sourceKorean = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('main').textContent, source);
    expect(korean, firstDiff(korean, sourceKorean)).toBe(sourceKorean);

    await page.locator('mb-header .lang-button[data-lang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const english = await mainText(page);
    const expected = await expectedEnglish(page, path);
    expect(english, firstDiff(english, expected)).toBe(expected);
    expect(await page.locator('main span[data-keep-num]').count()).toBe(0);

    await page.locator('mb-header .lang-button[data-lang="ko"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    expect(await mainText(page)).toBe(korean);
    await expect(page.locator('main span[data-keep-num]').first()).toBeAttached();
  });

  test(`${path} 저장된 EN으로 연 첫 화면 본문이 고치기 전과 같다`, async ({ browser }) => {
    const context = await browser.newContext({ locale: 'ko-KR' });
    await context.addInitScript(() => localStorage.setItem('mb-lang', 'en'));
    const page = await context.newPage();
    await page.addInitScript(() => {
      new MutationObserver(() => {
        const dialog = document.getElementById('mb-notice');
        if (dialog && dialog.open) dialog.close();
      }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    });
    await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: components, contentType: 'application/javascript' }));
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const english = await mainText(page);
    const expected = await expectedEnglish(page, path);
    expect(english, firstDiff(english, expected)).toBe(expected);
    expect(await page.locator('main span[data-keep-num]').count()).toBe(0);
    await context.close();
  });
}
