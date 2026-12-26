import {test,expect} from '@playwright/test';
import {freeBooks} from '../src/lib/catalog.mjs';
// T-261226-180: 옛 홈 #books·#new-books 는 전자책 목록 /books/ 로 이어진다. 무료 책이 거기 있다.
// T-261224-040: 무료 책 = 책 묶음에서 PDF 가 있는 책. 수와 이름표는 정본에서 센다.
const books=freeBooks().map(p=>p.id);
test('old home book links arrive at the book list',async({page})=>{
 await page.goto('/#books');
 await expect(page).toHaveURL(/\/books\/$/);
 expect(books.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
 const links=page.locator('#free a[data-product-id][href$=".pdf"]');
 await expect(links).toHaveCount(books.length);
 expect(await links.evaluateAll(nodes=>nodes.map(node=>node.dataset.productId))).toEqual(books);
 await page.goto('/');
 await page.evaluate(()=>location.hash='new-books');
 await expect(page).toHaveURL(/\/books\/$/);
});
