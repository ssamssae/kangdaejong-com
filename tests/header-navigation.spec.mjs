import { test, expect } from "@playwright/test";
import {fileURLToPath} from 'node:url';

test.beforeEach(async({page})=>{
  await page.route('https://kangdaejong.com/mb-components.js',route=>route.fulfill({path:fileURLToPath(new URL('../public/mb-components.js',import.meta.url)),contentType:'text/javascript'}));
});

const more = page => page.getByRole('button', { name: '둘러보기', exact: true });
const menu = page => page.getByRole('navigation', { name: '스튜디오 둘러보기' });

test('all secondary destinations are reachable in one panel', async ({ page }) => {
  await page.goto('/system/');
  await more(page).click();
  // T-261129-019: 「제품과 도구」에 「무료 웹 도구」를 더해 14개.
  // T-261222-102: 제품 6(큰 것 다섯 + 잡탕 모음) · 회사 6 · 기록 4 · 시스템과 실험 3 = 19개. 「전체 제품」은 머리 메뉴 「제품」이 맡는다.
  await expect(menu(page).getByRole('link')).toHaveCount(19);
  // T-261013-003: 오프보딩한 전자책 메뉴는 없다.
  await expect(menu(page).getByRole('link', { name: /^책·템플릿/ })).toHaveCount(0);
  // T-261019-026: 10/18 닫은 초소의 「초소」·「운영 정의」 메뉴는 없다.
  await expect(menu(page).getByRole('link', { name: /^(초소|운영 정의)/ })).toHaveCount(0);
  // 시험 서버(127.0.0.1)·미리보기 주소에서는 이 저장소가 만드는 회사 쪽 링크가 같은 사이트 경로로 바뀐다(mb-components.js localHref).
  for (const [label, href] of [
    ['스튜디오 소개', '/organization/'],
    ['지금까지', '/now/'],
    ['작업장', 'https://kangdaejong.com/work/'],
    ['듬뿍', '/terran/'],
    ['브릿지', '/bridge/'],
    ['입타', '/ipta/'],
    ['토정비결', '/tojeong/'],
    ['첫이름', '/cheotireum/'],
    ['잡탕 모음', '/products/#misc'],
    ['개발·운영 시스템', 'https://kangdaejong.com/work/system/'],
    ['실험실', 'https://kangdaejong.com/work/lab/'],
    ['타임라인', 'https://kangdaejong.com/work/timeline/'],
  ]) {
    const link = menu(page).getByRole('link', { name: new RegExp('^' + label) });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', href);
  }
  // T-261129-019: 스튜디오 소개 쪽에 조직도가 생겨 설명에 넣는다.
  await expect(menu(page).getByRole('link', { name: /^스튜디오 소개/ })).toContainText('조직도');
});

test('newsletter opens the workshop newsletter page in the same tab', async ({ page, context }) => {
  await context.route('https://kangdaejong.com/work/newsletter/', route => route.fulfill({ body: 'Newsletter' }));
  await page.goto('/system/');
  await more(page).click();
  const link = menu(page).getByRole('link', { name: /^뉴스레터/ });
  await expect(link).toHaveAttribute('href', 'https://kangdaejong.com/work/newsletter/');
  await expect(link).not.toHaveAttribute('target', '_blank');
  await link.click();
  await expect(page).toHaveURL('https://kangdaejong.com/work/newsletter/');
});

test('keyboard opens at the first destination and Escape restores the trigger', async ({ page }) => {
  await page.goto('/system/');
  await more(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu(page).getByRole('link', { name: /^듬뿍/ })).toBeFocused();
  // The deep-document destination is on work.kangdaejong.com, not this local summary.
  await expect(menu(page).getByRole('link', { name: /^개발·운영 시스템/ })).not.toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(more(page)).toBeFocused();
  await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
});

for (const width of [320, 390, 800, 1280]) {
  test(`menu stays within the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/system/');
    await more(page).click();
    const box = await menu(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(700);
    await page.getByRole('button', { name: '둘러보기 닫기' }).click();
    await expect(menu(page)).toBeHidden();
    await expect(more(page)).toBeFocused();
  });
}

test('outside click and focus departure close the panel', async ({ page }) => {
  await page.goto('/system/');
  await more(page).click();
  await page.mouse.click(2, 600);
  await expect(menu(page)).toBeHidden();
  await more(page).click();
  await page.getByRole('navigation', { name: '주요 메뉴' }).getByRole('link', { name: '제품', exact: true }).focus();
  await expect(menu(page)).toBeHidden();
});

test('lab is a direct destination without a hover flyout', async ({ page, context }) => {
  await context.route('https://kangdaejong.com/work/lab/', route => route.fulfill({ body: 'Lab' }));
  await page.goto('/system/');
  await more(page).click();
  await menu(page).getByRole('link', { name: /^실험실/ }).click();
  await expect(page).toHaveURL('https://kangdaejong.com/work/lab/');
});

test("protein remains reachable from the shared menu and opens the company path", async ({ page, context }) => {
  await context.route('https://kangdaejong.com/protein/', route => route.fulfill({ body: 'Protein atlas' }));
  await page.goto('/system/');
  const links = page.getByRole('navigation', { name: '주요 메뉴' }).getByRole('link');
  // 머리 메뉴 = 제품 · 지금까지 · 회사 · 기록 · 공지(T-261213-061) · 매출(T-261221-107).
  await expect(links).toHaveText(['제품', '지금까지', '회사', '기록', '공지', '매출']);
  await more(page).click();
  await menu(page).getByRole('link', { name: /^단백질(?: 현재 위치)? 아미노산 구조를 살펴보는 실험$/ }).click();
  await expect(page).toHaveURL(/\/protein\/$/);
});

// T-261223-064: 영어는 낱말이 길다. 어느 너비에서도 메뉴가 화면 밖으로 나가거나 상호·둘러보기와 겹치지 않는다.
for (const lang of ['ko', 'en']) test(`shared header fits every width in ${lang}`, async ({ page }) => {
  await page.goto('/products/');
  await page.locator(`mb-header .lang-button[data-lang="${lang}"]`).click();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  for (const width of [320, 360, 390, 411, 412, 430, 460, 461, 650, 651, 699, 700, 768, 899, 900, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const problems = await page.evaluate(() => {
      const shadow = document.querySelector('mb-header').shadowRoot;
      const items = [...shadow.querySelectorAll('.brand, .links a, .lang, .more-button')].map((n) => ({ name: n.textContent.trim().slice(0, 12), box: n.getBoundingClientRect() }));
      const found = items.filter(({ box }) => box.left < 0 || box.right > document.documentElement.clientWidth).map(({ name }) => `${name} 화면 밖`);
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
        const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left), y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (x > 0.5 && y > 0.5) found.push(`${a.name}·${b.name} 겹침`);
      }));
      const lines = new Set([...shadow.querySelectorAll('.links a')].map((n) => Math.round(n.getBoundingClientRect().top))).size;
      if (lines > 1 && innerWidth >= 360) found.push('메뉴가 두 줄');
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) found.push('쪽이 옆으로 밀림');
      return found;
    });
    expect(problems, `${lang} ${width}px`).toEqual([]);
  }
});

// T-261024-062: 대종님 「헤더가 아래로 내려가면 안보이는데 틀고정 효과로 헤더가 항상 위로 보이게」 — 공용 헤더는 스크롤해도 화면 위에 붙고,
// #앵커 이동은 헤더 높이만큼 비워 둔 scroll-padding 덕에 헤더 아래로 숨지 않는다(휴대전화 두 줄 헤더도 같다).
for (const width of [390, 1440]) test(`shared header stays pinned to the top while scrolling at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/');
  const header = page.locator('mb-header');
  await expect(header).toBeVisible();
  expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  expect((await header.boundingBox()).y).toBe(0);
  const headerHeight = (await header.boundingBox()).height;
  const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
  expect(padding).toBeGreaterThanOrEqual(Math.floor(headerHeight));
});
