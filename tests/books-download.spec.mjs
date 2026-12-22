import {test,expect} from '@playwright/test';
// T-261019-023: 무료 전자책 3권의 PDF 가 진짜로 열린다.
// T-261222-102: 책은 잡탕 모음(/products/#misc·홈 #shelf)의 로고 하나다. 로고를 누르면 PDF 가 열린다(따로 있던 내려받기 단추는 뺐다).
const files=['/books/solo-company-ai-automation.pdf','/books/solo-ai-team.pdf','/books/phone-controls-my-computer-ai.pdf'];
const places=[['/products/','#misc'],['/','#shelf']];
const books=(page,section)=>page.locator(`${section} a[data-product-id^="book-"]`);

for(const [path,section] of places)test(`free e-books on ${path} open the PDF files`,async({page})=>{
 await page.goto(path);
 const hrefs=await books(page,section).evaluateAll(links=>links.map(link=>link.getAttribute('href')));
 expect(hrefs).toEqual(files);
 for(const href of hrefs){
  const res=await page.request.get(href);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
  expect((await res.body()).subarray(0,5).toString()).toBe('%PDF-');
 }
});

test('free e-book links stay named and tappable on phones',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const [path,section] of places){
  await page.goto(path);
  await expect(books(page,section)).toHaveCount(3);
  for(const book of await books(page,section).all()){
   await expect(book).toBeVisible();
   await expect(book).toHaveAccessibleName(/\S/);
   const box=await book.boundingBox();
   expect(box.height).toBeGreaterThanOrEqual(44);
   expect(box.width).toBeGreaterThanOrEqual(44);
  }
 }
});
