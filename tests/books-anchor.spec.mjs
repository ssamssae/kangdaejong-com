import {test,expect} from '@playwright/test';
import {groupItems} from '../src/lib/catalog.mjs';
// T-261222-102: 옛 홈 #books 는 /products/#misc(잡탕 모음)로 이어진다. 무료 책이 거기 있다.
// T-261224-040: 무료 책 = 잡탕 모음에서 PDF 가 있는 책. 수와 이름표는 정본에서 센다.
const books=groupItems('misc').filter(p=>p.links?.pdf).map(p=>p.id);
test('old home book links arrive at the books on /products/',async({page})=>{
 await page.goto('/#books');
 await expect(page).toHaveURL(/\/products\/#misc$/);
 expect(books.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
 const links=page.locator('#misc a[data-product-id][href$=".pdf"]');
 await expect(links).toHaveCount(books.length);
 expect(await links.evaluateAll(nodes=>nodes.map(node=>node.dataset.productId))).toEqual(books);
 await expect(page.locator('#misc')).toBeInViewport();
 await page.goto('/');
 await page.evaluate(()=>location.hash='books');
 await expect(page).toHaveURL(/\/products\/#misc$/);
});
