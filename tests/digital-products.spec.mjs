import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {freeBooks} from '../src/lib/catalog.mjs';
// T-261224-040: 무료 책 = 책 묶음에서 PDF 가 있는 책. 수·이름표·주소는 정본에서 센다.
const books=freeBooks();
const expectBooks=async links=>{
 expect(books.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
 await expect(links).toHaveCount(books.length);
 expect(await links.evaluateAll(nodes=>nodes.map(node=>node.dataset.productId))).toEqual(books.map(p=>p.id));
};
// T-261226-180: 무료 책은 /books/#free 에 있다(접은 판매 기록은 /now/#dropped 에 남는다).
test('products offers every free ebook as a PDF and no purchase links',async({page})=>{
 await page.goto('/products/');
 await expect(page.locator('a[href="/ai-setup/"]')).toHaveCount(0);
 await expect(page.locator('main')).not.toContainText('99,000');
 await expect(page.locator('#misc')).not.toContainText('판매 종료');
 await expect(page.locator('a[href*="kmong.com/gig"]')).toHaveCount(0);
 await expect(page.locator('main')).not.toContainText('10,000');
 await expect(page.locator('main [data-own-list="books"] a.own-main')).toHaveAttribute('href','/books/');
 await page.goto('/books/');
 await expectBooks(page.locator('#free a[href^="/books/"][href$=".pdf"]'));
 for(const href of books.map(p=>p.links.pdf)){
  const res=await page.request.get(href);expect(res.status()).toBe(200);expect(res.headers()['content-type']).toContain('pdf');
 }
});
test('old installation URL closes intake and leads to replacement',async({page})=>{
 await page.goto('/ai-setup/');
 await expect(page.locator('h1')).toContainText('종료했어요');
 await expect(page.locator('main').locator('form, select, textarea, a[href^="mailto:"]')).toHaveCount(0);
 await expect(page.locator('main')).not.toContainText('99,000');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
 await expect(page.locator('main').getByRole('link',{name:'제공 종료 안내 보기'})).toHaveAttribute('href','https://kangdaejong.com/work/products/#retired-products');
 await expect(page.locator('main').getByRole('link',{name:'전체 제품 보기'})).toHaveAttribute('href','https://kangdaejong.com/work/products/');
});
test('retired digital products page is not built and moves to the retired list',async({page})=>{
 // T-261004-002(#134): 디지털 상품 쪽과 무료 양식은 제공 종료 칸으로 옮겼다 — T-261208-062 부터 회사 홈 /products/#retired.
 expect((await page.request.get('/digital-products/')).status()).toBe(404);
 expect(readFileSync(new URL('../public/_redirects',import.meta.url),'utf8')).toContain('/digital-products/ /products/#retired 301');
});
for(const width of [390,1440])test(`digital and closed pages render at ${width}`,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 for(const route of ['digital-products','ai-setup']){
  await page.goto('/'+route+'/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath(`${route}-${width}.png`),fullPage:true});
 }
});

test('products keeps books and the optional bridge video reachable on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/books/');
 await expect(page.locator('main h1')).toBeVisible();
 await expectBooks(page.locator('#free a[data-product-id][href$=".pdf"]'));
 await page.goto('/products/');
 await expect(page.locator('main [data-own-list="books"] a.own-main')).toBeVisible();
 // T-261208-062: 꼬리말 「전체 제품」은 회사 홈 /products/ 를 가리킨다.
 await expect(page.locator('mb-footer a[href$="/products/"]').first()).toBeAttached();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 // T-261222-102: 시연 영상은 브릿지 쪽에 있다. 누르기 전에는 영상을 내려받지 않는다(preload none).
 await page.locator('.mp-card[data-main="bridge"] a').click();
 await expect(page).toHaveURL(/\/bridge\/$/);
 const video=page.locator('main video');
 await video.scrollIntoViewIfNeeded();
 await expect(video).toBeVisible();
 await expect(video).toHaveAttribute('preload','none');
 await expect(video).not.toHaveAttribute('autoplay',/.*/);
 await expect(video.locator('source')).toHaveAttribute('src',/bridge-iphone-20260923.mp4/);
 const captions=await video.locator('track').getAttribute('src');
 expect((await page.request.get(captions)).status()).toBe(200);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
