// T-261129-019: 회사 홈 개편 — 첫 화면 칸 순서, 토스 미니앱 칸, 무료 웹 도구 칸, 히어로의 「스튜디오 소개」, 머리글 「무료 웹 도구」,
//   그리고 낡은 정보 최신화(자비스·헌법소원 전자책 빼기, 우리 사이 Google Play, Android 전용 앱, JSON-LD sameAs).
// 공용 머리글 파일(mb-components.js)은 라이브가 아니라 이 저장소의 사본으로 검사한다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';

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
  ['2027 신년 토정비결', 'https://tossminiapp.com/d/cheonwon-tojeong'],
  ['첫이름', 'https://tossminiapp.com/d/cheotireum'],
  ['메모요', 'https://tossminiapp.com/d/memoyo'],
  ['한줄일기', 'https://tossminiapp.com/d/hanjul'],
  ['우리 결혼 지원금', 'https://tossminiapp.com/d/woori-gyeolhon-jiwon'],
  ['우리 아기 지원금', 'https://tossminiapp.com/d/woori-agi-jiwon'],
  ['글 써주는 AI', 'https://tossminiapp.com/d/geulbang'],
  ['모여요', 'https://tossminiapp.com/d/ssot-seongji'],
];
const WEB_TOOLS = ['yeonmal', 'toejik', 'calendar', 'jibang', 'docbox', 'talkyear'];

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
  // T-261129-041: 모여요는 실제 앱 아이콘 그림이 생겨 글자 표식은 4개였다.
  // T-261129-055: 토정·결혼·아기·글방도 CSS 글자(칸의 43~44%) 대신 약먹자 「약」 비율 그림을 쓴다 — 8칸 모두 그림, 글자 표식 0.
  await expect(cards.locator('.app-letter')).toHaveCount(0);
  for (const id of ['tojeong', 'marriage-benefit', 'baby-benefit', 'geulbang']) {
    const img = page.locator(`#miniapps .app-row[data-product-id="${id}"] img`);
    await expect(img).toHaveAttribute('src', `https://kangdaejong.com/brand/products/${id}.webp`);
    await expect(img).toHaveAttribute('srcset', `https://kangdaejong.com/brand/products/${id}.webp, https://kangdaejong.com/brand/products/${id}@2x.webp 2x`);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('free web tools list six links tagged src=kdj-tools', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('#web-tools a.service-row');
  await expect(links).toHaveCount(WEB_TOOLS.length);
  const hrefs = await links.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')));
  expect(hrefs).toEqual(WEB_TOOLS.map(name => `https://${name}.kangdaejong.com/?src=kdj-tools`));
  for (const link of await links.all()) {
    await expect(link.locator('strong')).not.toBeEmpty();
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('free web tools show new guide pages under each tool tagged src=kdj-guides', async ({ page }) => {
  // T-261201-069: 도구 줄 아래 새 안내 쪽 링크(연말정산 3·퇴직금 3·달력 3·지방 3·결산 1). 줄 링크 안에 링크를 넣지 않는다.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const guides = page.locator('#web-tools .service-guides a');
  await expect(guides).toHaveCount(13);
  const hrefs = await guides.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')));
  for (const href of hrefs) expect(href).toMatch(/^https:\/\/(yeonmal|toejik|calendar|jibang|talkyear)\.kangdaejong\.com\/[a-z/-]+\/\?src=kdj-guides$/);
  await expect(page.locator('#web-tools a a')).toHaveCount(0);
  await expect(page.locator('#web-tools .service-item:has(a[data-tool-id="docbox"]) .service-guides')).toHaveCount(0);
  for (const link of await guides.all()) expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('hero shows the studio only and the cheotireum story lives in its card', async ({ page }) => {
  // T-261129-039: 첫 화면 맨 위 첫이름 직행 단추를 뺐다. 이야기 링크는 첫이름 카드 안에 있다.
  await page.goto('/');
  await expect(page.locator('.intro a.intro-cta, .intro .intro-story')).toHaveCount(0);
  await expect(page.locator('.intro')).not.toContainText('첫이름');
  await expect(page.locator('[data-product-id="cheotireum"].web-service-card .service-sublinks a[href="/cheotireum-story/"]')).toHaveText(/만든 이야기/);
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

// ── T-261129-019 4단계: 낡은 정보 최신화 ──

test('Jarvis is gone from the home page, its links and its description', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).not.toContainText('자비스');
  await expect(page.locator('a[href*="jarvis"]')).toHaveCount(0);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /자비스/);
  // 혼자 남은 입타는 쉬운 글 검사기와 같은 한 줄 카드다.
  await expect(page.locator('#projects [data-product-id="ipta"]')).toHaveClass(/text-tool-card/);
});

test('우리 사이 links Google Play and no longer says Android is coming', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('#products .app-row').filter({ has: page.getByRole('heading', { name: '우리 사이', exact: true }) });
  await expect(row.getByRole('link', { name: '우리 사이 Google Play' })).toHaveAttribute('href', 'https://play.google.com/store/apps/details?id=com.woorisai.our_sai');
  await expect(page.locator('main')).not.toContainText('Android 준비 중');
  for (const path of ['/our-sai/support/', '/our-sai/privacy/']) {
    await page.goto(path);
    await expect(page.locator('body')).toContainText('1.1.2 기준');
    await expect(page.locator('body')).not.toContainText('1.1.1 기준');
  }
});

test('the 헌법소원 book is retired: two new books, no page, no sitemap entry, a 301 at the edge', async ({ page, request }) => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  for (const line of ['/books/heonbeop-without-lawyer / 301', '/books/heonbeop-without-lawyer/ / 301', '/books/heonbeop-without-lawyer/* / 301']) expect(redirects).toContain(line);
  expect(existsSync(new URL('../dist/books/heonbeop-without-lawyer/index.html', import.meta.url))).toBe(false);
  expect(readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')).not.toContain('heonbeop');
  // Astro preview 는 Cloudflare 의 _redirects 를 쓰지 않는다 — 로컬에서는 쪽이 없어야 한다.
  expect((await request.get('/books/heonbeop-without-lawyer/')).status()).toBe(404);
  await page.goto('/');
  await expect(page.locator('#new-books .new-book-card')).toHaveCount(2);
  await expect(page.locator('#new-books .section-note')).toHaveText('전자책 2권 · 출간 준비 중');
  await expect(page.locator('#new-books')).not.toContainText('헌법소원');
});

test('Google Play only apps show an Android label and a live store link', async ({ page }) => {
  await page.goto('/');
  for (const [name, id] of [['할일요', 'com.daejongkang.halilyo'], ['모여요', 'com.daejongkang.moyeoyo'], ['통역요', 'com.daejongkang.tongyeokyo'], ['말해줘', 'com.ssamssae.malhaejwo']]) {
    const row = page.locator('#products .app-row').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row.locator('.app-status')).toHaveText('Android');
    // T-261129-041: 실제 앱 아이콘 그림 하나, 작은 글자 표식은 없다.
    await expect(row.locator('img')).toHaveCount(1);
    await expect(row.locator('.app-letter')).toHaveCount(0);
    await expect(row.locator('a')).toHaveCount(1);
    await expect(row.getByRole('link', { name: `${name} Google Play` })).toHaveAttribute('href', `https://play.google.com/store/apps/details?id=${id}`);
  }
});

test('home JSON-LD sameAs matches the shared footer SNS list', async ({ page }) => {
  await page.goto('/');
  const footer = await page.locator('mb-footer').evaluate(el => [...el.shadowRoot.querySelectorAll('.sns a')].map(a => a.getAttribute('href')));
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  expect(graph.find(node => node['@type'] === 'Organization').sameAs).toEqual(footer);
  expect(footer).toHaveLength(9);
});

// ── T-261130-005: 만드는 도구에 공개 저장소 4개 + 그록봇 브릿지 한 글자 타일 ──
const NEW_TOOLS = [
  { id: 'led-switch', name: 'LED 스위치', en: 'LED 스위치 · LED Switch', note: '무료 · 윈도 PC', action: 'GitHub에서 받기', enAction: 'Download on GitHub', href: 'https://github.com/ssamssae/led-switch/releases/tag/v2.0.0' },
  { id: 'mac-hands', name: '맥 손', en: '맥 손 · mac-hands', note: '무료 · 공개 소스 · 맥', action: 'GitHub에서 보기', enAction: 'View on GitHub', href: 'https://github.com/ssamssae/mac-hands' },
  { id: 'windows-hands', name: '윈도 손', en: '윈도 손 · windows-hands', note: '무료 · 공개 소스 · 윈도 PC', action: 'GitHub에서 보기', enAction: 'View on GitHub', href: 'https://github.com/ssamssae/windows-hands' },
  { id: 'live-subtitle', name: '실시간 자막', en: '실시간 자막 · Live Subtitle', note: '무료 · 공개 소스 · macOS 27 이상', action: 'GitHub에서 보기', enAction: 'View on GitHub', href: 'https://github.com/ssamssae/live-subtitle' },
];
for (const width of [390, 1440]) test(`making tools list LED 스위치, 맥 손, 윈도 손, 실시간 자막 with letter icons at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  for (const tool of NEW_TOOLS) {
    const card = page.locator(`#projects article.text-tool-card[data-product-id="${tool.id}"]`);
    await expect(card.locator('h3')).toHaveText(tool.name);
    await expect(card.locator('.project-note')).toHaveText(tool.note);
    await expect(card.getByRole('link', { name: tool.action })).toHaveAttribute('href', tool.href);
    const icon = card.locator('img.project-icon');
    await expect(icon).toHaveAttribute('src', `https://kangdaejong.com/brand/products/${tool.id}.webp`);
    await expect(icon).toHaveAttribute('srcset', `https://kangdaejong.com/brand/products/${tool.id}.webp, https://kangdaejong.com/brand/products/${tool.id}@2x.webp 2x`);
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => icon.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await card.evaluate(el => [...el.querySelectorAll('*')].every(child => { const r = child.getBoundingClientRect(), c = el.getBoundingClientRect(); return r.left >= c.left - 0.5 && r.right <= c.right + 0.5; }))).toBe(true);
  }
  await page.locator('mb-header .lang-button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  for (const tool of NEW_TOOLS) {
    const card = page.locator(`#projects [data-product-id="${tool.id}"]`);
    await expect(card.locator('h3')).toHaveText(tool.en);
    await expect(card.locator(':scope > a')).toHaveText(`${tool.enAction}↗`);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('mb-header .lang-button[data-lang="ko"]').click();
  await expect(page.locator('#projects [data-product-id="led-switch"] h3')).toHaveText('LED 스위치');
});

test('Grok Bot bridge tile is the 「봇」 letter picture with a 2x source', async ({ page }) => {
  await page.goto('/');
  const id = 'bridge-grokbot';
  const tile = page.locator(`#open-tools [data-product-id="${id}"] img.bridge-tile`);
  await expect(tile).toHaveAttribute('src', `https://kangdaejong.com/brand/products/${id}.webp`);
  await expect(tile).toHaveAttribute('srcset', `https://kangdaejong.com/brand/products/${id}.webp, https://kangdaejong.com/brand/products/${id}@2x.webp 2x`);
  await page.locator('#open-tools summary').click();
  await expect.poll(() => tile.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
});
