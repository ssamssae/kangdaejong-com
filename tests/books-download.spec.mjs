import {test,expect} from '@playwright/test';
import {groupItems,shelf} from '../src/lib/catalog.mjs';
// T-261019-023: 무료 전자책의 PDF 가 진짜로 열린다.
// T-261222-102: 책은 잡탕 모음(/products/#misc·홈 #shelf)의 로고 하나다. 로고를 누르면 PDF 가 열린다(따로 있던 내려받기 단추는 뺐다).
// T-261224-040: 무료 책 = 그 칸의 제품 가운데 PDF 가 있는 책. 수·이름표·주소는 정본에서 온다.
const free=list=>list.filter(p=>p.links?.pdf).map(p=>({id:p.id,href:p.links.pdf}));
const places=[['/products/','#misc',free(groupItems('misc'))],['/','#shelf',free(shelf())]];
const books=(page,section)=>page.locator(`${section} a[data-product-id][href$=".pdf"]`);

for(const [path,section,files] of places)test(`free e-books on ${path} open the PDF files`,async({page})=>{
 expect(files.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
 await page.goto(path);
 expect(await books(page,section).evaluateAll(links=>links.map(link=>({id:link.dataset.productId,href:link.getAttribute('href')})))).toEqual(files);
 for(const {href} of files){
  const res=await page.request.get(href);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
  expect((await res.body()).subarray(0,5).toString()).toBe('%PDF-');
 }
});

test('free e-book links stay named and tappable on phones',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const [path,section,files] of places){
  expect(files.length,'정본에 무료 책이 있다').toBeGreaterThan(0);
  await page.goto(path);
  await expect(books(page,section)).toHaveCount(files.length);
  for(const book of await books(page,section).all()){
   await expect(book).toBeVisible();
   await expect(book).toHaveAccessibleName(/\S/);
   const box=await book.boundingBox();
   expect(box.height).toBeGreaterThanOrEqual(44);
   expect(box.width).toBeGreaterThanOrEqual(44);
  }
 }
});
