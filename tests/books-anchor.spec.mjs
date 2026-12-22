import {test,expect} from '@playwright/test';
// T-261222-102: 옛 홈 #books 는 /products/#misc(잡탕 모음)로 이어진다. 무료 책 3권이 거기 있다.
test('old home book links arrive at the books on /products/',async({page})=>{
 await page.goto('/#books');
 await expect(page).toHaveURL(/\/products\/#misc$/);
 await expect(page.locator('#misc a[data-product-id^="book-"]')).toHaveCount(3);
 await expect(page.locator('#misc')).toBeInViewport();
 await page.goto('/');
 await page.evaluate(()=>location.hash='books');
 await expect(page).toHaveURL(/\/products\/#misc$/);
});
