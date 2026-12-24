import { test, expect, devices } from "@playwright/test";

async function visitOrganization(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/organization/");
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('강대종이에요.');
  await expect(page.locator('dl')).toContainText('878-21-02478');
  await expect(page.getByRole('heading', {name:'작은 도구를 만들어 운영하고 있어요.'})).toBeVisible();
  await expect(page.getByRole('link', {name:'제품 전부 보기'})).toHaveAttribute('href','/products/');
  await expect(page.getByRole('link', {name:'회사 건물 구경하기'})).toHaveAttribute('href','/building/');
  // T-261222-102: 조직도의 열한 명 모두 얼굴 그림이 있고 다 열린다.
  const faces = page.locator('.org-face');
  // T-261225-014: 아폴론이 검증 이사로 올라가며 두 자리가 하나가 됐다. 대표 한 명 + AI 직원 아홉 명.
  await expect(faces).toHaveCount(10);
  for (const face of await faces.all()) { await face.scrollIntoViewIfNeeded(); await expect.poll(() => face.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0); }
  await expect(page.locator('main')).not.toContainText('새로운 서비스를 준비하고 있습니다');
  await expect(page.getByRole('link', {name:'minusbetastudio@gmail.com ↗'})).toHaveAttribute('href','mailto:minusbetastudio@gmail.com');
  await expect(page.locator('mb-header')).toHaveCount(1);
  return errors;
}

test("organization page explains responsibility on desktop without console errors", async ({ browser }) => {
  const context = await browser.newContext({ ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  expect(await visitOrganization(page)).toEqual([]);
  await page.screenshot({ path: "/tmp/T-260924-049-organization-desktop.png", fullPage: true });
  await context.close();
});

test("organization page explains responsibility on mobile without console errors", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  expect(await visitOrganization(page)).toEqual([]);
  const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  await page.screenshot({ path: "/tmp/T-260924-049-organization-mobile.png", fullPage: true });
  await context.close();
});
