import { test, expect } from "@playwright/test";
import { brand, rgb } from './brand-colors.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PRODUCT_PAGES } from '../workshop-router/product-guides.mjs';
import { freeBooks, groupItems } from '../src/lib/catalog.mjs';

test.beforeEach(async ({ page }) => {
  await page.route('https://kangdaejong.com/mb-components.js', route => route.fulfill({
    path: fileURLToPath(new URL('../public/mb-components.js', import.meta.url)),
    contentType: 'application/javascript',
  }));
  // T-261224-043: 제품 그림은 운영 주소(kangdaejong.com/brand/products/)를 가리킨다. 새 제품의 그림은 공개 전이라 거기에 없다.
  //   그래서 이 가지로 빌드한 파일(dist/ — 시험이 보는 화면과 같은 빌드)을 준다. 1x·@2x 모두 같은 길로 읽는다.
  //   빌드에 없는 그림은 404 로 답해 아래 그림 시험이 떨어지게 한다. route.fulfill 의 path 가 없는 파일이면
  //   ENOENT 를 던지고 요청이 끝나지 않아, 그림이 「받는 중」으로 남고 깨진 그림 검사가 못 잡는다.
  await page.route('https://kangdaejong.com/brand/products/*.webp', route => {
    const file = fileURLToPath(new URL('../dist' + new URL(route.request().url()).pathname, import.meta.url));
    return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, contentType: 'text/plain', body: 'product icon is not in the build' });
  });
});

const routes = ["/", "/products/", "/bridge/", "/now/", "/organization/", "/system/", "/cheotireum/"];
const retiredTemplateRoutes = [
  "/ai-team-ebook/vol2/templates/t01-task-queue/",
  "/ai-team-ebook/vol2/templates/t02-distribution-rules/",
  "/ai-team-ebook/vol2/templates/t03-approval-gate/",
  "/ai-team-ebook/vol2/templates/t04-incident-response/",
  "/ebook-automation-workshop/vol1/templates/t01-repeat-work-inventory/",
  "/ebook-automation-workshop/vol1/templates/t02-automation-priority-score/",
  "/ebook-automation-workshop/vol1/templates/t03-ai-assistant-role-card/",
  "/ebook-automation-workshop/vol1/templates/t04-customer-reply-prompt/",
  "/ebook-automation-workshop/vol1/templates/t05-naver-kakao-log/",
  "/ebook-automation-workshop/vol1/templates/t06-content-calendar-prompt/",
  "/ebook-automation-workshop/vol1/templates/t07-zoom-consulting-summary/",
  "/ebook-automation-workshop/vol1/templates/t08-proposal-estimate-prompt/",
  "/ebook-automation-workshop/vol1/templates/t09-weekly-automation-review/",
  "/ebook-automation-workshop/vol1/templates/t10-privacy-quality-check/",
];

// T-261222-102: 큰 제품·책은 /products/, 브릿지는 /bridge/ 에 있다. T-261224-040: 무료 책과 브릿지의 수·이름표는 정본(src/lib/catalog.mjs)에서 센다.
test("products and bridge pages present web services, every free book and every bridge", async ({ page }) => {
  const books = freeBooks().map((p) => p.id);
  const bridges = groupItems('bridges').map((p) => p.id);
  expect(books.length, '정본에 무료 책이 있다').toBeGreaterThan(0);
  expect(bridges.length, '정본에 브릿지가 있다').toBeGreaterThan(0);
  const idsOf = (locator) => locator.evaluateAll((nodes) => nodes.map((node) => node.dataset.productId));
  await page.goto("/products/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator('#main [data-product-id="terran"]')).toBeVisible();
  await expect(page.locator('#misc a[data-product-id="yakguk"]')).toBeVisible();
  // T-261019-026: 10/18 닫은 초소 카드는 없다.
  await expect(page.locator('a[href*="choso.kangdaejong.com"]')).toHaveCount(0);
  await page.locator('#main [data-main="bridge"] a').click();
  await expect(page).toHaveURL(/\/bridge\/$/);
  const bridgeRows = page.locator('.p-row');
  await expect(bridgeRows).toHaveCount(bridges.length);
  expect(await idsOf(bridgeRows)).toEqual(bridges);
  for (const name of ['codex', 'claude', 'cursor', 'grok']) {
    const row = page.locator(`.p-row[data-product-id="bridge-${name}"]`);
    await expect(row.locator(`a[href="/product/${name}-telegram-bridge/"]`)).toBeVisible();
    await expect(row.locator(`a[href="https://github.com/ssamssae/${name}-telegram-bridge/releases"]`)).toBeVisible();
  }
  // T-261024-056(#188): Grok Bot 은 웹 설명서가 아직 없어 설치 안내가 README 로 간다.
  const grokbot = page.locator('.p-row[data-product-id="bridge-grokbot"]');
  await expect(grokbot.locator('a[href="https://github.com/ssamssae/grokbot-telegram-bridge/blob/main/README.ko.md"]')).toBeVisible();
  await expect(grokbot.locator('a[href="https://github.com/ssamssae/grokbot-telegram-bridge/releases"]')).toBeVisible();
  await expect(page.locator('a[href*="choso.kangdaejong.com"]')).toHaveCount(0);
  // T-261226-180: 무료 책은 전자책 목록에 있다.
  await page.goto("/books/");
  const bookLinks = page.locator('#free a[data-product-id][href$=".pdf"]');
  await expect(bookLinks).toHaveCount(books.length);
  expect(await idsOf(bookLinks)).toEqual(books);
});

test("organization explains public responsibility without publishing the internal roster", async ({ page }) => {
  await page.goto("/organization/");
  await expect(page.locator('h1')).toContainText('강대종이에요.');
  await expect(page.locator('dl')).toContainText('2026년 5월 4일');
  await expect(page.locator('mb-footer')).toHaveAttribute('tone', 'studio');
  await expect(page.locator('mb-footer .biz')).toContainText('사업자등록번호 878-21-02478');
  await expect(page.locator('mb-footer .sitemap > section')).toHaveCount(4);
  await expect(page.locator('main')).not.toContainText('법적 대표');
});

test("system remains local and offers an explicit deep-document link", async ({ page }) => {
  const response = await page.goto("/system/");
  expect(response?.status()).toBe(200);
  await page.waitForTimeout(250);
  expect(new URL(page.url()).pathname).toBe("/system/");
  await expect(page.getByRole("heading", { level: 1, name: "대표는 목표만 말하고, AI 사장이 정해서 돌려요." })).toBeVisible();
  await expect(page.locator('main a[href*="choso.kangdaejong.com"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "운영 시스템 자세히 보기" })).toHaveAttribute("href", "https://kangdaejong.com/work/system/");
  await expect(page.locator('meta[http-equiv="refresh"]')).toHaveCount(0);
});

test("retired templates stay unpublished and retain the existing edge redirects", async ({ page, request }) => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  for (const prefix of ['/ebook-automation-workshop/vol1/templates/', '/ai-team-ebook/vol2/templates/']) {
    // T-261208-062: 접은 것 안내는 회사 홈 /products/#retired 한 곳.
    expect(redirects).toContain(`${prefix}* /products/#retired 301`);
  }
  // Astro preview does not apply Cloudflare's _redirects; retired files stay absent locally.
  for (const route of retiredTemplateRoutes) {
    expect((await request.get(route)).status(), route).toBe(404);
    expect((await request.get(route.replace(/\/$/, '.md'))).status(), route).toBe(404);
  }
  await page.goto(retiredTemplateRoutes[0]);
  await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요.' })).toBeVisible();
  await expect(page.locator('#template-source, [data-copy-template], a[download]')).toHaveCount(0);
  await page.getByRole('link', { name: '홈으로 돌아가기' }).click();
  await expect(page.locator('#projects [data-product-id="cheotireum"]')).toBeVisible(); // T-261208-062: 첫이름은 홈 대표 제품
});

test("shared components use the homepage palette for every consumer", async ({ page }) => {
  await page.goto("/system/");
  const palettes = await page.evaluate(() => {
    const readBackground = (element) => getComputedStyle(element).getPropertyValue("--mb-bg").trim().toLowerCase();
    const defaultHeader = document.createElement("mb-header");
    const dataToneFooter = document.createElement("mb-footer");
    dataToneFooter.setAttribute("data-tone", "studio");
    document.body.append(defaultHeader, dataToneFooter);
    return {
      pageStudio: readBackground(document.querySelector("mb-header")),
      defaultConsumer: readBackground(defaultHeader),
      dataToneStudio: readBackground(dataToneFooter),
    };
  });

  expect(palettes).toEqual({
    pageStudio: brand.light['--mb-host-bg'],
    defaultConsumer: brand.light['--mb-host-bg'],
    dataToneStudio: brand.light['--mb-host-bg'],
  });
});

test("static links, anchors, and images resolve on current home and service routes", async ({ page, request, baseURL }) => {
  const imageFailures = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "image" && response.status() >= 400) {
      imageFailures.push(`${response.status()} ${response.url()}`);
    }
  });

  const internalLinks = new Set();
  for (const route of routes) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.locator("body").press("End");
    const hrefs = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin === new URL(baseURL).origin) internalLinks.add(`${url.pathname}${url.search}`);
    }
    const brokenImages = await page.locator("img").evaluateAll((images) => images.filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src));
    expect(brokenImages, route).toEqual([]);
  }

  expect(internalLinks.size).toBeGreaterThan(0);
  for (const href of internalLinks) {
    // These exact guide routes are served by the Worker, covered by test:work-route.
    if (href === '/product/' || PRODUCT_PAGES.includes(new URL(href, 'https://kangdaejong.com').href)) continue;
    const response = await request.get(href);
    expect(response.status(), href).toBeLessThan(400);
  }
  expect(imageFailures).toEqual([]);
  for (const id of ["products", "books", "open-tools", "company", "projects"]) {
    await expect(page.locator(`body`)).not.toHaveCount(0);
    const response = await request.get(`/#${id}`);
    expect(response.status()).toBe(200);
  }
});

// 글자색은 그 글자가 실제로 놓인 바탕(색이 칠해진 가장 가까운 조상)과 비교한다. T-261222-102: 새 제품 칸·잡탕 모음·브릿지·접은 것 줄도 같이 본다.
for (const [route, selectors] of [
  ["/", ["body", ".intro-description", ".feat-launch", ".feat-go", ".mp-card .p-line", ".mp-card .p-meta", ".tb .p-line", ".tb-label", ".tb-store--soon span:not(.tb-tile)", ".tb-store--soon small", "a.tb-store", ".section-title > span", ".shelf-name"]],
  ["/products/", [".lead", ".feat-go", ".misc-list a", ".misc-list small", ".split-head p", ".quiet-line", ".quiet-line a"]],
  ["/bridge/", [".lead", ".p-go", ".p-row .p-line", ".p-row .p-meta", ".p-row .p-actions a", ".split-head p", ".pair-table th", ".pair-table td", ".soft-card .p-line", ".limits li"]],
  ["/now/", [".app-help", "#dropped .logo-item small", ".why", ".group-count"]],
]) test(`text colors meet WCAG AA contrast on ${route}`, async ({ page }) => {
  await page.goto(route);
  const colors = await page.evaluate((selectors) => selectors.flatMap((selector) => {
    const nodes = [...document.querySelectorAll(selector)];
    if (nodes.length === 0) return [{ selector, missing: true }];
    return nodes.map((node) => {
      let ground = node;
      while (ground.parentElement && getComputedStyle(ground).backgroundColor === "rgba(0, 0, 0, 0)") ground = ground.parentElement;
      let opacity = 1;
      for (let n = node; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
      return { selector, color: getComputedStyle(node).color, background: getComputedStyle(ground).backgroundColor, opacity };
    });
  }), selectors);
  const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number);
  const luminance = (value) => {
    const channels = rgb(value).map((channel) => channel / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const contrast = (foreground, background) => {
    const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  for (const item of colors) {
    expect(item.missing, `${item.selector} is on the page`).toBeUndefined();
    expect(item.opacity, `${item.selector} is not faded`).toBe(1);
    expect(contrast(item.color, item.background), `${item.selector} ${item.color} on ${item.background}`).toBeGreaterThanOrEqual(4.5);
  }
});

test("shared menu closes with Escape and keeps button state in sync", async ({ page }) => {
  await page.goto("/system/");
  const button = page.getByRole("button", { name: "둘러보기", exact: true });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("all public routes provide core SEO metadata and no console errors", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  for (const route of routes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.locator('meta[name="description"]'), route).toHaveAttribute("content", /.{20,}/);
    await expect(page.locator('link[rel="canonical"]'), route).toHaveAttribute("href", /^https:\/\/kangdaejong\.com\//);
    await expect(page.locator("main h1").first(), route).toBeVisible();
  }

  expect(errors).toEqual([]);
});

test("all public routes fit a 360px viewport without page-level overflow", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await context.newPage();

  for (const route of routes) {
    await page.goto(route);
    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.scrollWidth, route).toBeLessThanOrEqual(dimensions.clientWidth);
  }

  await context.close();
});
