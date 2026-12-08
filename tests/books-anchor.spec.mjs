import {test,expect} from '@playwright/test';
// T-261208-062: 옛 홈 #books 는 /products/#content(책·콘텐츠)로 이어진다.
test('old home book links arrive at the books on /products/',async({page})=>{
 await page.goto('/#books');
 await expect(page).toHaveURL(/\/products\/#content$/);
 await expect(page.locator('#content .p-row[data-product-id^="book-"]')).toHaveCount(3);
 await expect(page.locator('#content')).toBeInViewport();
 await page.goto('/');
 await page.evaluate(()=>location.hash='books');
 await expect(page).toHaveURL(/\/products\/#content$/);
});
