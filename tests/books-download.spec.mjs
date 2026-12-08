import {test,expect} from '@playwright/test';
// T-261019-023: 무료 전자책 3권 — 읽기 링크 옆에 같은 파일을 내려받는 단추.
// T-261208-062: 책은 홈에서 /products/#content(책·콘텐츠)로 옮겼다. 줄 = catalog 의 book-* 세 권.
const files=['/books/solo-company-ai-automation.pdf','/books/solo-ai-team.pdf','/books/phone-controls-my-computer-ai.pdf'];
const rows=page=>page.locator('#content .p-row[data-product-id^="book-"]');

test('each free e-book row keeps its read link and adds a same-file download button',async({page})=>{
 await page.goto('/products/#content');
 await expect(rows(page)).toHaveCount(3);
 for(let i=0;i<3;i++){
  const row=rows(page).nth(i);
  await expect(row.locator('a[type="application/pdf"]:not([download])')).toHaveAttribute('href',files[i]);
  const download=row.locator('a[download]');
  await expect(download).toHaveCount(1);
  await expect(download).toHaveAttribute('href',files[i]);
  await expect(download).toHaveAttribute('download',/\.pdf$/);
  await expect(download).toBeVisible();
  await expect(download).toContainText('내려받기');
  await expect(download).toHaveAttribute('aria-label',/내려받기/);
 }
});

test('download buttons stay tappable on phones',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/products/#content');
 const buttons=await rows(page).locator('a[download]').all();
 expect(buttons.length).toBe(3);
 for(const button of buttons){
  await expect(button).toBeVisible();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
});

test('download links resolve to the PDF files',async({page})=>{
 await page.goto('/products/');
 const hrefs=await rows(page).locator('a[download]').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
 expect(hrefs).toEqual(files);
 for(const href of hrefs){
  const res=await page.request.get(href);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
 }
});
