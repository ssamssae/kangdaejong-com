// T-261129-019: 회사 홈 개편 — 첫 화면 칸 순서, 토스 미니앱 칸, 무료 웹 도구 칸, 히어로의 「스튜디오 소개」, 머리글 「무료 웹 도구」.
// 공용 머리글 파일(mb-components.js)은 라이브가 아니라 이 저장소의 사본으로 검사한다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
  await page.route('https://kangdaejong.com/brand/products/*.webp', route => route.fulfill({
    path: fileURLToPath(new URL('../public' + new URL(route.request().url()).pathname, import.meta.url)),
  }));
});

const MINI_APPS = [
  ['천원 토정비결', 'https://tossminiapp.com/d/cheonwon-tojeong'],
  ['첫이름', 'https://tossminiapp.com/d/cheotireum'],
  ['메모요', 'https://tossminiapp.com/d/memoyo'],
  ['한줄일기', 'https://tossminiapp.com/d/hanjul'],
  ['우리 결혼 지원금', 'https://tossminiapp.com/d/woori-gyeolhon-jiwon'],
  ['우리 아기 지원금', 'https://tossminiapp.com/d/woori-agi-jiwon'],
  ['글방', 'https://tossminiapp.com/d/geulbang'],
  ['모여요', 'https://tossminiapp.com/d/ssot-seongji'],
];
const WEB_TOOLS = ['yeonmal', 'calendar', 'jibang', 'docbox', 'talkyear'];

test('home sections follow the revamp order from intro to the crown', async ({ page }) => {
  await page.goto('/');
  const order = await page.locator('#main-content > section').evaluateAll(sections => sections.map(section => section.id || section.className));
  expect(order).toEqual(['intro', 'projects', 'miniapps', 'web-tools', 'products', 'new-books', 'books']);
  await expect(page.locator('#main-content > *').last()).toHaveClass(/throne-egg/);
  await expect(page.locator('main h2')).toHaveText(['만드는 도구', '토스 미니앱', '무료 웹 도구', '생활에 가까운 앱', '새로 쓴 책', '만들며 배운 것']);
});

for (const width of [390, 1440]) test(`Toss mini apps show eight cards that open in Toss at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  const cards = page.locator('#miniapps .app-row');
  await expect(cards).toHaveCount(MINI_APPS.length);
  await expect(cards.locator('h3')).toHaveText(MINI_APPS.map(([name]) => name));
  for (const [index, [name, href]] of MINI_APPS.entries()) {
    const card = cards.nth(index);
    await expect(card.locator('a')).toHaveCount(1);
    await expect(card.getByRole('link', { name: `${name} 토스에서 열기` })).toHaveAttribute('href', href);
    await expect(card.locator('p')).not.toBeEmpty();
    // 그림이 있으면 공용 목록 그림, 없으면 첫 글자 표식 하나.
    expect(await card.locator('img, .app-letter').count()).toBe(1);
  }
  await expect(cards.locator('.app-letter')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('free web tools list five links tagged src=kdj-tools', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('#web-tools a');
  await expect(links).toHaveCount(WEB_TOOLS.length);
  const hrefs = await links.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')));
  expect(hrefs).toEqual(WEB_TOOLS.map(name => `https://${name}.kangdaejong.com/?src=kdj-tools`));
  for (const link of await links.all()) {
    await expect(link.locator('strong')).not.toBeEmpty();
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('hero keeps a plain post label and links the studio page with the shared button', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.intro-story a')).toHaveText(/^글 · 1,000원 작명서를 만든 이야기/);
  await expect(page.locator('.intro')).not.toContainText('새 글');
  const studio = page.locator('.intro-links').getByRole('link', { name: '스튜디오 소개' });
  await expect(studio).toHaveAttribute('href', '/organization/');
  await expect(studio).toHaveClass(/mb-btn mb-btn--secondary/);
  await expect(page.locator('.intro-links a')).toHaveText([/프로젝트 둘러보기/, /스튜디오 소개/, /GitHub/]);
});

test('the shared menu reaches the free web tools on the home page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: '주요 메뉴' }).getByRole('link')).toHaveText(['프로젝트', '앱', '연락']);
  await page.getByRole('button', { name: '둘러보기', exact: true }).click();
  const link = page.getByRole('navigation', { name: '스튜디오 둘러보기' }).getByRole('link', { name: /^무료 웹 도구/ });
  await expect(link).toHaveAttribute('href', '#web-tools');
  await link.click();
  await expect(page).toHaveURL(/#web-tools$/);
  await expect(page.locator('#web-tools')).toBeInViewport();
});

test('new sections switch to English and back', async ({ page }) => {
  await page.goto('/');
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(page.locator('#miniapps-title')).toHaveText('Toss mini apps');
  await expect(page.locator('#web-tools-title')).toHaveText('Free web tools');
  await expect(page.locator('#miniapps .store-links a').first()).toHaveText('Open in Toss ↗');
  await expect(page.locator('#web-tools .service-note').first()).toHaveText('Open ↗');
  await expect(page.locator('.intro-links')).toContainText('About the studio');
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(page.locator('#miniapps-title')).toHaveText('토스 미니앱');
});
