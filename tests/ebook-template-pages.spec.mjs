import {test,expect} from '@playwright/test';
import {groupItems} from '../src/lib/catalog.mjs';
// T-261224-040: 무료 책 = 잡탕 모음에서 PDF 가 있는 책. 수와 이름표는 정본에서 센다.
const books=groupItems('misc').filter(p=>p.links?.pdf).map(p=>p.id);
test('retired free templates have no current download entry',async({page})=>{
 for(const path of ['/','/products/']){
  await page.goto(path);
  await expect(page.locator('a[href*="/templates/"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(books.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
 const links=page.locator('#misc a[data-product-id][href$=".pdf"]');
 await expect(links).toHaveCount(books.length);
 expect(await links.evaluateAll(nodes=>nodes.map(node=>node.dataset.productId))).toEqual(books);
});
