import {test,expect} from '@playwright/test';
test('retired free templates have no current download entry',async({page})=>{
 for(const path of ['/','/products/']){
  await page.goto(path);
  await expect(page.locator('a[href*="/templates/"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await expect(page.locator('#content .p-row[data-product-id^="book-"]')).toHaveCount(3);
});
