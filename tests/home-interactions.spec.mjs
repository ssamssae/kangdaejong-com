// T-261025-009 · 홈 UI — ① 누르는 카드(호버·눌림) ② 메일 주소 복사 + 토스트.
// T-261208-062 새 판: 옛 tests/home-ui-interactions.spec.mjs 에서 지금도 쓰는 동작만 옮겼다.
//   누르는 카드 = 홈 갈림길 4칸, 큰 제품 카드·/bridge/ 줄은 평범한 카드(로고·이름만 링크, T-261222-102).
//   스크롤 리빌(data-mb-reveal)은 새 판 어느 쪽도 쓰지 않아 옮기지 않았다(공용 파일 동작은 그대로).
// 공용 머리글 파일(mb-components.js)은 라이브가 아니라 이 저장소의 사본으로 검사한다.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { rgb } from './brand-colors.mjs';

const components = fileURLToPath(new URL('../public/mb-components.js', import.meta.url));
const EMAIL = 'minusbetastudio@gmail.com';
// 라이브 HTML 에서 Cloudflare 가 가린 mailto 주소(2026-10-25 kangdaejong.com 실측).
const CF_PROTECTED_EMAIL = '/cdn-cgi/l/email-protection#016c686f74726364756072757465686e41666c60686d2f626e6c';

test.beforeEach(async ({ page }) => {
  // T-261213-065: 첫 화면 공지 팝업(NoticePopup)이 화면을 덮어 카드·단추 시험을 가린다(main 에서도 실패하던 원인) — 시험에서는 뜨자마자 닫는다.
  await page.addInitScript(() => {
    new MutationObserver(() => { const d = document.getElementById('mb-notice'); if (d && d.open) d.close(); })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
  await page.route('https://kangdaejong.com/mb-components.js', (route) => route.fulfill({ path: components, contentType: 'text/javascript' }));
});

const road = (page, key) => page.locator(`.crossroads li[data-road="${key}"]`);
// 카드 제목 한가운데를 눌렀을 때 실제로 맞는 링크(없으면 null).
const linkUnderTitle = (locator) => locator.evaluate((title) => {
  const box = title.getBoundingClientRect();
  return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest('a')?.getAttribute('href') ?? null;
});

test.describe('pressable road cards', () => {
  test.use({ isMobile: false, hasTouch: false, viewport: { width: 1440, height: 900 } });

  test('a single-link road card opens its link from anywhere on the card', async ({ page }) => {
    await page.goto('/');
    for (const [key, href] of [['organization', '/organization/'], ['work', 'https://kangdaejong.com/work/'], ['now', '/now/'], ['revenue', '/revenue/']]) {
      await road(page, key).scrollIntoViewIfNeeded();
      await expect(road(page, key)).toHaveClass(/mb-press-card/);
      // 갈래 설명 글자 자리도 그 링크가 받는다(덮개 링크).
      expect(await linkUnderTitle(road(page, key).locator('p').first()), key).toBe(href);
    }
    const description = await road(page, 'revenue').locator('p').first().boundingBox();
    await page.mouse.click(description.x + description.width / 2, description.y + description.height / 2);
    await expect(page).toHaveURL(/\/revenue\/$/);
  });

  test('product cards stay plain so each link keeps its own target', async ({ page }) => {
    await page.goto('/');
    const cheotireum = page.locator('#projects .mp-card[data-product-id="cheotireum"]');
    await cheotireum.scrollIntoViewIfNeeded();
    // T-261222-098: 제목은 로고와 같은 여는 링크 안에 있다. 나머지 카드 면은 아무 데로도 안 간다.
    expect(await linkUnderTitle(cheotireum.locator('h3'))).toBe(await cheotireum.locator('.feat-launch').getAttribute('href'));
    expect(await linkUnderTitle(cheotireum.locator('.p-line'))).toBeNull();
    await expect(cheotireum).not.toHaveClass(/mb-press-card/);
    // T-261222-102: 테란 칸은 링크가 여럿이다 — 웹 아이콘과 앱 아이콘이 저마다 제 주소로만 간다.
    const terran = page.locator('#projects .tb');
    await expect(terran).not.toHaveClass(/mb-press-card/);
    expect(await linkUnderTitle(terran.locator('h3'))).toBeNull();
    for (const link of await terran.locator('a').all()) expect(await linkUnderTitle(link)).toBe(await link.getAttribute('href'));
    // 링크가 여럿인 줄(.p-row)은 /bridge/ 에 있다.
    await page.goto('/bridge/');
    expect(await page.locator('.p-row').count()).toBeGreaterThan(0);
    await expect(page.locator('.p-row.mb-press-card')).toHaveCount(0);
  });

  test('hovering a featured logo button draws an outline around the logo (T-261222-098)', async ({ page }) => {
    await page.goto('/');
    const launch = page.locator('#projects .feat-launch').first();
    const mark = launch.locator('.p-mark');
    await expect(mark).toHaveCSS('outline-style', 'none');
    await launch.hover();
    await expect(mark).toHaveCSS('outline-style', 'solid');
  });

  test('hover darkens the card one grey step and pressing shrinks it like a button', async ({ page }) => {
    await page.goto('/');
    const card = road(page, 'now');
    await expect(card).toHaveCSS('background-color', rgb('light', '--bg-elev'));
    await card.hover();
    await expect(card).toHaveCSS('background-color', rgb('light', '--bg-elev2'));
    await page.mouse.down();
    await expect(card).toHaveCSS('transform', 'matrix(0.98, 0, 0, 0.98, 0, 0)');
    // 카드 밖에서 손을 떼야 링크로 넘어가지 않는다(카드 전체가 링크다).
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await expect(card).toHaveCSS('transform', 'none');
    await expect(card).toHaveCSS('background-color', rgb('light', '--bg-elev'));
  });

  test('keyboard focus outlines the whole card and reduced motion keeps its size', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const link = road(page, 'now').locator('a.mb-press-target');
    await link.focus();
    expect(await link.evaluate((a) => getComputedStyle(a, '::after').outlineStyle)).toBe('solid');
    await road(page, 'now').hover();
    await page.mouse.down();
    await expect(road(page, 'now')).toHaveCSS('transform', 'none');
    await page.mouse.move(2, 2);
    await page.mouse.up();
  });
});

// T-261120-020: 홈의 「이야기를 나눠요」 칸(이메일 보내기·주소 복사)이 빠졌다. 복사 동작은 공용 파일(mb-components.js)에 남아 있어,
// 같은 표식(data-mb-copy-email)을 단 시험용 단추를 꽂아 검사한다.
const openHomeWithCopyButton = async (page) => {
  await page.goto('/');
  await page.evaluate((email) => {
    const link = Object.assign(document.createElement('a'), { className: 'contact-email', href: `mailto:${email}`, textContent: '이메일 보내기 ↗' });
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: '주소 복사' });
    button.setAttribute('data-mb-copy-email', '.contact-email');
    document.querySelector('main').append(link, button);
  }, EMAIL);
};

test.describe('copy the email address', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('copies the address and shows a toast for about three seconds', async ({ page }) => {
    await openHomeWithCopyButton(page);
    await page.getByRole('button', { name: '주소 복사', exact: true }).click();
    const toast = page.locator('.mb-toast');
    await expect(toast).toBeVisible();
    await expect(toast).toHaveText('메일 주소를 복사했어요');
    await expect(toast).toHaveAttribute('role', 'status');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
    await page.waitForTimeout(2000);
    await expect(toast).toBeVisible();
    await expect(toast).toBeHidden({ timeout: 4000 });
  });

  test('reads the address back from a Cloudflare-protected link', async ({ page }) => {
    await openHomeWithCopyButton(page);
    await page.locator('.contact-email').evaluate((a, href) => a.setAttribute('href', href), CF_PROTECTED_EMAIL);
    await page.getByRole('button', { name: '주소 복사', exact: true }).click();
    await expect(page.locator('.mb-toast')).toHaveText('메일 주소를 복사했어요');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
  });

  test('says so when the browser refuses to copy', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
      document.execCommand = () => false;
    });
    await openHomeWithCopyButton(page);
    await page.getByRole('button', { name: '주소 복사', exact: true }).click();
    await expect(page.locator('.mb-toast')).toHaveText('복사하지 못했어요. 이메일 보내기를 눌러 주세요');
  });

  test('the button and the toast follow the English page', async ({ page }) => {
    await openHomeWithCopyButton(page);
    await page.locator('mb-header .lang-button[data-lang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Copy address' }).click();
    await expect(page.locator('.mb-toast')).toHaveText('Email address copied');
  });
});
