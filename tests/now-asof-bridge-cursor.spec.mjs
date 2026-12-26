// T-261226-160: 지은 /now/·/bridge/ 를 한국어와 영어, 폭 320 에서 본다.
import { test, expect } from '@playwright/test';

const koDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' });

test('now page revenue as-of matches /revenue/ and notes stay December 3', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const revenueResponse = await page.goto('/revenue/');
  expect(revenueResponse?.status()).toBe(200);
  const revenueTime = page.locator('[data-revenue-period]').first().locator('time');
  const revenueIso = await revenueTime.getAttribute('datetime');
  const revenueText = (await revenueTime.innerText()).trim();
  expect(revenueIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(revenueText).toBe(koDate.format(new Date(revenueIso)));

  const nowResponse = await page.goto('/now/');
  expect(nowResponse?.status()).toBe(200);
  const asOf = page.locator('p.as-of');
  const revenueOnNow = asOf.locator('time[datetime]').nth(0);
  const notesOnNow = asOf.locator('time[datetime]').nth(1);
  await expect(revenueOnNow).toHaveAttribute('datetime', revenueIso);
  await expect(revenueOnNow).toHaveText(revenueText);
  await expect(notesOnNow).toHaveAttribute('datetime', '2026-12-03');
  await expect(notesOnNow).toHaveText(koDate.format(new Date('2026-12-03')));
  await expect(asOf).toContainText('매출 기준일');
  await expect(asOf).toContainText('글 기준일');
  await expect(asOf).not.toContainText('매출·글');
  console.log(`화면 /revenue/ ${revenueIso} ${revenueText} = /now/ 매출, 글 ${await notesOnNow.innerText()}`);

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const englishDate = (iso) => {
    const [year, month, day] = iso.split('-').map(Number);
    return `${months[month - 1]} ${day}, ${year}`;
  };
  await page.locator('mb-header').getByRole('button', { name: 'EN', exact: true }).click();
  await expect(asOf).toContainText('Revenue as of');
  await expect(asOf).toContainText('Notes as of');
  await expect(revenueOnNow).toHaveText(englishDate(revenueIso));
  await expect(notesOnNow).toHaveText('December 3, 2026');
  await expect(asOf).not.toContainText('매출');
  console.log(`영어 화면 매출 ${englishDate(revenueIso)}, 글 December 3, 2026`);
});

test('bridge cursor card names the old CLI and stays inside 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto('/bridge/');
  expect(response?.status()).toBe(200);
  const card = page.locator('[data-product-id="bridge-cursor"]');
  await expect(card).toContainText('옛 Cursor CLI를 계속 쓰는 분');
  await expect(card).toContainText('그록 브릿지를 쓰세요');
  const fit = () => page.evaluate(() => {
    const node = document.querySelector('[data-product-id="bridge-cursor"]');
    const line = node.querySelector('.p-line');
    return {
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      card: node.scrollWidth - node.clientWidth,
      line: line.scrollWidth - line.clientWidth,
    };
  });
  const korean = await fit();
  expect(korean.page).toBeLessThanOrEqual(0);
  expect(korean.card).toBeLessThanOrEqual(0);
  expect(korean.line).toBeLessThanOrEqual(0);

  await page.locator('mb-header').getByRole('button', { name: 'EN', exact: true }).click();
  await expect(card).toContainText('old Cursor CLI');
  await expect(card).toContainText('Grok bridge');
  await expect(card).not.toContainText('옛');
  const english = await fit();
  expect(english.page).toBeLessThanOrEqual(0);
  expect(english.card).toBeLessThanOrEqual(0);
  expect(english.line).toBeLessThanOrEqual(0);
  console.log(`폭 320 넘침(px) 한국어 ${JSON.stringify(korean)} 영어 ${JSON.stringify(english)}`);
});
