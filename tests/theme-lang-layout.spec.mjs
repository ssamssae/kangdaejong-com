// T-261011-068: 기기 설정을 따르는 다크 모드, PC 넓은 레이아웃, 한국어/EN 즉시 전환, 가벼운 아이콘.
// 공용 헤더는 라이브(kangdaejong.com/mb-components.js)가 아니라 이 저장소의 사본으로 검사한다.
import {test, expect} from '@playwright/test';
import {brand, rgb} from './brand-colors.mjs';
import {fileURLToPath} from 'node:url';
import catalog from '../public/brand/products/catalog.json' with {type:'json'};
const components=fileURLToPath(new URL('../public/mb-components.js',import.meta.url));
test.beforeEach(async({page})=>{
  // T-261213-065: 첫 화면 공지 팝업(NoticePopup)이 화면을 덮어 카드·단추 시험을 가린다(main 에서도 실패하던 원인) — 시험에서는 뜨자마자 닫는다.
  await page.addInitScript(() => {
    new MutationObserver(() => { const d = document.getElementById('mb-notice'); if (d && d.open) d.close(); })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
 await page.route('https://kangdaejong.com/mb-components.js',route=>route.fulfill({path:components,contentType:'application/javascript'}));
 await page.route('https://kangdaejong.com/brand/products/*.webp',route=>route.fulfill({path:fileURLToPath(new URL('../public'+new URL(route.request().url()).pathname,import.meta.url))}));
});
const header=page=>page.locator('mb-header');

// T-261024-050: 회사 홈은 다크를 풀었다(대종님 「다크도 풀자」) — 기기 설정이 다크여도 첫이름과 같은 라이트 값 하나. 다크 블록은 작업장·대표소개·단백질 몫이다.
// T-261222-102: 카드 = 갈림길 칸(.crossroads li)·큰 제품 카드(.tb·.mp-card), 카드의 단추 = 로고(.feat-launch).
test('company home stays light even when the device prefers dark',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.emulateMedia({colorScheme:'light'}); await page.goto('/');
 await expect(page.locator('body')).toHaveCSS('background-color',rgb('light','--bg'));
 expect(await header(page).evaluate(e=>getComputedStyle(e).getPropertyValue('--mb-bg').trim())).toBe(brand.light['--mb-host-bg']);
 await page.emulateMedia({colorScheme:'dark'}); await page.goto('/');
 await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await expect(page.locator('body')).toHaveCSS('background-color',rgb('light','--bg'));
 await expect(page.locator('body')).toHaveCSS('color',rgb('light','--fg'));
 await expect(page.locator('h1 span')).toHaveCSS('color',rgb('light','--accent'));
 await expect(page.locator('.crossroads li').first()).toHaveCSS('background-color',rgb('light','--bg-elev'));
 for(const card of ['.tb','.mp-card']) await expect(page.locator(card).first()).toHaveCSS('background-color',rgb('light','--bg-elev'));
 expect(await header(page).evaluate(e=>getComputedStyle(e.shadowRoot.querySelector('.header')).backgroundColor)).toBe(rgb('light','--bg'));
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme)).toBe('light');
 expect(await page.locator('meta[name="color-scheme"]').getAttribute('content')).toBe('light');
 for(const path of ['/products/','/bridge/','/now/','/organization/','/system/','/ipta/','/404-missing/']) { await page.goto(path); await expect(page.locator('html')).toHaveAttribute('data-theme','light'); await expect(page.locator('body')).toHaveCSS('background-color',rgb('light','--bg')); }
 await page.goto('/'); await page.screenshot({path:test.info().outputPath('home-device-dark-stays-light.png'),fullPage:true});
});

// T-261024-050: 첫이름과 같은 부품 값 — 버튼 56px·모서리 14px·글자 17/26, 카드 20px·안쪽 24px(900px 이상), 글 링크 15px 굵게.
test('home parts share the 첫이름 tone values from the shared tone file',async({page})=>{
 await page.setViewportSize({width:1440,height:900}); await page.goto('/'); await page.evaluate(()=>document.fonts.ready);
 const read=(selector,props)=>page.locator(selector).first().evaluate((e,props)=>Object.fromEntries(props.map(p=>[p,getComputedStyle(e)[p]])),props);
 // T-261222-098: 큰 제품 카드의 단추는 로고다.
 expect(await read('.feat-launch .p-mark',['width','height','borderTopLeftRadius'])).toEqual({width:'88px',height:'88px',borderTopLeftRadius:brand.light['--tone-radius-card']});
 for(const card of ['.tb','.mp-card']) expect(await read(card,['borderTopLeftRadius','paddingTop','borderTopWidth','backgroundColor'])).toEqual({borderTopLeftRadius:brand.light['--tone-radius-card'],paddingTop:'24px',borderTopWidth:'0px',backgroundColor:rgb('light','--bg-elev')});
 expect(await read('h1',['fontSize','lineHeight','fontWeight'])).toEqual({fontSize:'44px',lineHeight:'56px',fontWeight:brand.light['--tone-weight-bold']});
 expect(await read('body',['fontSize','lineHeight'])).toEqual({fontSize:brand.light['--tone-body-size'],lineHeight:brand.light['--tone-body-line']});
 expect(await header(page).evaluate(e=>{const s=getComputedStyle(e.shadowRoot.querySelector('.links a'));return {fontSize:s.fontSize,fontWeight:s.fontWeight,minHeight:s.minHeight};})).toEqual({fontSize:brand.light['--tone-label-size'],fontWeight:brand.light['--tone-weight-bold'],minHeight:brand.light['--tone-tap-height']});
 // T-261222-102: 홈에는 큰 단추·글 링크 줄이 없다. 공용 단추는 서비스 안내 쪽, 글 링크 줄은 브릿지 쪽에서 본다.
 await page.goto('/cheotireum/');
 expect(await read('.mb-btn',['height','borderTopLeftRadius','fontSize','lineHeight','fontWeight','paddingLeft'])).toEqual({height:brand.light['--tone-control-height'],borderTopLeftRadius:brand.light['--tone-radius-control'],fontSize:brand.light['--tone-body-size'],lineHeight:brand.light['--tone-body-line'],fontWeight:brand.light['--tone-weight-bold'],paddingLeft:brand.light['--tone-control-padding']});
 await page.goto('/bridge/');
 expect(await read('.p-row .p-actions a',['fontSize','fontWeight','minHeight'])).toEqual({fontSize:brand.light['--tone-label-size'],fontWeight:brand.light['--tone-weight-bold'],minHeight:brand.light['--tone-tap-height']});
 await page.setViewportSize({width:390,height:844}); await page.goto('/');
 expect(await read('h1',['fontSize','lineHeight'])).toEqual({fontSize:brand.light['--tone-display-size'],lineHeight:brand.light['--tone-display-line']});
 for(const card of ['.tb','.mp-card']) expect(await read(card,['paddingTop'])).toEqual({paddingTop:brand.light['--tone-card-padding']});
});

// T-261024-050: PC 폭은 첫이름과 같은 공용 톤 값(--tone-page-max 1080px). 공용 원본의 --page-max(1440px)는 작업장 몫으로 남는다.
test('desktop uses the 첫이름 page width and mobile keeps its gutters',async({page})=>{
 await page.setViewportSize({width:1600,height:900}); await page.goto('/');
 const widths=await page.evaluate(()=>({main:document.querySelector('main').getBoundingClientRect().width,header:document.querySelector('mb-header').shadowRoot.querySelector('.inner').getBoundingClientRect().width,footer:document.querySelector('mb-footer').shadowRoot.querySelector('footer').getBoundingClientRect().width,terran:getComputedStyle(document.querySelector('.tb')).gridTemplateColumns.split(' ').length,cards:getComputedStyle(document.querySelector('.mp-cards')).gridTemplateColumns.split(' ').length,roads:getComputedStyle(document.querySelector('.crossroads')).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth<=innerWidth}));
 const pageMax=parseInt(brand.light['--tone-page-max']);
 expect(widths).toEqual({main:pageMax,header:pageMax,footer:pageMax,terran:3,cards:4,roads:4,overflow:true});
 await expect(page.locator('.section-title > span').first()).toHaveCSS('letter-spacing','normal');
 await page.setViewportSize({width:390,height:844}); await page.goto('/');
 expect(await page.evaluate(()=>({main:document.querySelector('main').getBoundingClientRect().width,cards:getComputedStyle(document.querySelector('.mp-cards')).gridTemplateColumns.split(' ').length,roads:getComputedStyle(document.querySelector('.crossroads')).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth<=innerWidth}))).toEqual({main:350,cards:1,roads:2,overflow:true});
});

test('the header toggle switches the whole page to English and back without reloading',async({page})=>{
 await page.setViewportSize({width:1440,height:900}); await page.goto('/');
 const toggle=lang=>header(page).locator(`.lang-button[data-lang="${lang}"]`);
 await expect(toggle('ko')).toHaveAttribute('aria-pressed','true');
 await toggle('en').click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('.hero .intro-label')).toContainText('Daejong Kang');
 await expect(page.locator('h1')).toHaveText('Build it, use it, polish it.');
 await expect(page.locator('#projects-title')).toHaveText('Featured');
 await expect(page.locator('[data-product-id="cheotireum"] h3')).toHaveText('Cheotireum (First Name)');
 await expect(page.locator('[data-main="bridge"] h3')).toHaveText('Bridge');
 await expect(page.locator('.tb [data-store="apple"] small')).toHaveText('Coming soon');
 await expect(page.locator('.tb a.tb-web')).toHaveAttribute('aria-label',/^[^가-힣]+$/);
 await expect(page.locator('.tb [data-store="toss"] a')).toHaveAttribute('aria-label','Open Deumppuk in Toss');
 await expect(page.locator('#projects')).not.toContainText(/[가-힣]/);
 await expect(page.locator('[data-road="organization"] a')).toContainText('Company');
 await expect(page.locator('#shelf-title')).toHaveText('Odds and ends');
 expect(await header(page).evaluate(e=>[...e.shadowRoot.querySelectorAll('.links a .link-title')].map(a=>a.textContent.trim()))).toEqual(['Products','So far','Company','Notes','Notices','Revenue']); // T-261213-061 「공지」 탭 · T-261221-107 「매출」 탭
 const footerCopy=await page.locator('mb-footer').evaluate(el=>({blurb:el.shadowRoot.querySelector('.blurb').textContent,titles:[...el.shadowRoot.querySelectorAll('.sitemap h2')].map(node=>node.textContent),github:el.shadowRoot.querySelector('.sns a').getAttribute('aria-label'),columns:getComputedStyle(el.shadowRoot.querySelector('.sitemap')).gridTemplateColumns.split(' ').filter(Boolean).length}));
 expect(footerCopy).toEqual({blurb:"Here's what I build and use myself, all in one place.",titles:['Products','Company','Notes','Systems and experiments'],github:'GitHub (opens in a new tab)',columns:4});
 await expect(page).toHaveTitle(/Daejong Kang/);
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('h1')).toHaveText('Build it, use it, polish it.');
 await expect(toggle('en')).toHaveAttribute('aria-pressed','true');
 await toggle('ko').click();
 await expect(page.locator('html')).toHaveAttribute('lang','ko');
 await expect(page.locator('h1')).toHaveText('만들고, 써 보고, 다듬어요.');
 await expect(page.locator('[data-product-id="cheotireum"] h3')).toHaveText('첫이름');
 expect(await page.evaluate(()=>localStorage.getItem('mb-lang'))).toBe('ko');
});

// T-261208-062: 제품 그림은 정본(catalog.json)의 WebP 별칭(1x·2x). 그림이 없는 제품은 이름 첫 글자 표식(<img> 없음). T-261222-102: /products/(큰 제품·잡탕 모음)와 /bridge/ 를 본다.
test('product icons use catalog WebP aliases with 2x sources and valid JSON-LD is present',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 const withIcon=new Set(catalog.products.filter(p=>p.icon).map(p=>p.id));
 for(const path of ['/products/','/bridge/']) {
 await page.goto(path);
 const rows=await page.locator('main [data-product-id]').evaluateAll(rows=>rows.map(r=>({id:r.dataset.productId,img:Boolean(r.querySelector('img.p-mark')),letter:Boolean(r.querySelector('.p-letter'))})));
 expect(rows.length).toBeGreaterThan(0);
 for(const row of rows) { expect(row.img,row.id).toBe(withIcon.has(row.id)); expect(row.letter,row.id).toBe(!withIcon.has(row.id)); }
 const images=page.locator('main [data-product-id] img.p-mark');
 for(const image of await images.all()) {
  const id=await image.evaluate(el=>el.closest('[data-product-id]').dataset.productId);
  const entry=catalog.products.find(product=>product.id===id);
  expect(entry,`catalog entry for ${id}`).toBeDefined();
  await expect(image).toHaveAttribute('src',entry.icon);
  if(entry.icon2x) await expect(image).toHaveAttribute('srcset',`${entry.icon}, ${entry.icon2x} 2x`); else await expect(image).not.toHaveAttribute('srcset',/./);
  await image.scrollIntoViewIfNeeded(); await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
 }
 }
 for(const entry of catalog.products.filter(i=>i.icon2x)) {
  expect(entry.files.icon.source).toMatch(/-96\.webp$/);
  expect(entry.files.icon2x.source).toMatch(/-192\.webp$/);
 }
 await page.goto('/');
 const ld=await page.locator('script[type="application/ld+json"]').textContent(); const graph=JSON.parse(ld)['@graph'];
 expect(graph.map(n=>n['@type'])).toEqual(['Organization','Person','WebSite']);
 expect(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3')][0].tagName)).toBe('H1');
});
