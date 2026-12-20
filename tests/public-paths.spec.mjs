import {test,expect} from '@playwright/test';
import {appSupport} from '../src/data/app-support.mjs';
import {products} from '../src/lib/catalog.mjs';
import {paidServices} from '../src/data/paid-services.mjs';
import {handleProductRequest,GUIDE_NAMES} from '../workshop-router/product-guides.mjs';

// T-261208-062: 앱 줄은 홈에서 /products/ 로 옮겼다. 지원 쪽이 새로 생긴 다섯 앱(한줄일기·모여요·할일요·통역요·말해줘)은 옛 웹 버전이 없다.
// T-261210-144: 한줄일기·메모요는 #miniapps, 판매를 멈춘 나눠요·약먹자·말해줘는 #retired(접힌 묶음은 #retired 로 연다). 나머지 /apps/ 지원 쪽은 #apps.
// T-261220-142: 12/20 스토어 앱을 전부 내렸다(휴대폰 앱 칸 0). 손으로 적은 목록 대신 정본(catalog.json)에서 칸을 정한다 — 접은 것 #retired · 토스 링크 #miniapps · 나머지 #apps.
const productsSection=id=>{const p=products.find(x=>x.id===id);return p?.status==='retired'?'#retired':p?.links?.toss?'#miniapps':'#apps';};
for(const [id,support] of Object.entries(appSupport))test(`${id}: products entry, privacy and saved web-app origin survive language changes`,async({page,context})=>{
  const section=productsSection(id);
  await page.goto(section==='#retired'?'/products/#retired':'/products/');
  const row=page.locator(`${section} [data-product-id="${id}"]`);
  await row.getByRole('link',{name:/앱 안내·지원/}).click();
  await expect(page).toHaveURL(new RegExp(`/apps/${support.slug}/$`));
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://kangdaejong.com/apps/${support.slug}/`);
  if(support.web)await expect(page.locator('[data-app-web]')).toHaveAttribute('href',support.web);
  else await expect(page.locator('[data-app-web]')).toHaveCount(0);
  if(support.privacy)await expect(page.locator('[data-app-privacy]')).toHaveAttribute('href',support.privacy);
  if(support.iosPrivacy)await expect(page.getByRole('link',{name:'아이폰 앱 개인정보처리방침 ↗'})).toHaveAttribute('href',support.iosPrivacy);
  const koreanTitle=await page.title();
  await page.getByRole('button',{name:'EN',exact:true}).click();
  await expect(page).toHaveTitle(/App guide and support/);
  await expect(page).not.toHaveTitle(/Small tools I build myself/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page).toHaveTitle(/App guide and support/);
  await page.getByRole('button',{name:'한국어',exact:true}).click();
  await expect(page).toHaveTitle(koreanTitle);
  // Navigation is intercepted before loading the real app; no saved data is touched.
  if(!support.web)return;
  await context.route(support.web,route=>route.fulfill({body:'Existing web app'}));
  await page.locator('[data-app-web]').click();
  await expect(page).toHaveURL(support.web);
});

for(const [id,choice,saved,storageBlocked] of [
  ['dutchpay','en','ko',false],
  ['memoyo','ko','en',false],
  ['yakmeokja','en',null,true],
])test(`${id}: first language choice survives a delayed translation module`,async({page})=>{
  const support=appSupport[id];
  const section=productsSection(id);
  await page.goto(section==='#retired'?'/products/#retired':'/products/');
  if(saved)await page.evaluate(value=>localStorage.setItem('mb-lang',value),saved);
  if(storageBlocked)await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage unavailable','SecurityError');}}));
  let release;
  let moduleRequested=false;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route('**/lang-toggle-core.*.js',async route=>{
    moduleRequested=true;
    await held;
    await route.continue();
  });
  try{
    await page.locator(`${section} [data-product-id="${id}"] a[href="/apps/${support.slug}/"]`).click({noWaitAfter:true});
    await expect(page).toHaveURL(new RegExp(`/apps/${support.slug}/$`));
    await expect.poll(()=>moduleRequested).toBe(true);
    if(choice==='ko')await page.getByRole('button',{name:'EN',exact:true}).click();
    await page.getByRole('button',{name:choice==='en'?'EN':'한국어',exact:true}).click();
    await expect(page.locator('mb-header')).toHaveAttribute('lang',choice);
  }finally{release();}
  await page.waitForLoadState('load');
  await expect(page.locator('html')).toHaveAttribute('lang',choice);
  if(choice==='en')await expect(page).toHaveTitle(/App guide and support/);
  else await expect(page).toHaveTitle(/앱 안내와 지원/);
  if(!storageBlocked){
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('mb-lang'))).toBe(choice);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang',choice);
  }
});

for(const service of paidServices.filter(service=>!service.retired))test(`${service.slug}: public introduction keeps transactions and history on the original origin`,async({page,context,request})=>{
  const apiRequests=[];
  page.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).pathname.startsWith('/api/'))apiRequests.push(r.url());});
  await page.goto(`/${service.slug}/`);
  await expect(page.getByRole('heading',{level:1})).toHaveText(service.name);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://kangdaejong.com/${service.slug}/`);
  await expect(page.locator('[data-service-start]')).toHaveAttribute('href',service.start);
  if(service.sample)await expect(page.locator('[data-service-sample]')).toHaveAttribute('href',service.sample);
  if(service.history)await expect(page.locator('[data-service-history]')).toHaveAttribute('href',service.history);
  if(service.slug==='tojeong')await expect(page.locator('main')).toContainText('1년 풀이는 1,000원이에요. 입력 화면에서 바로 결제할 수 있어요.');
  if(service.slug==='tojeong'){await expect(page.locator('main')).not.toContainText('테스트 결제');await expect(page.locator('main')).not.toContainText('준비 중');}
  expect(await page.locator('form,input,iframe').count()).toBe(0);
  expect(apiRequests).toEqual([]);
  expect(await (await request.get('/sitemap.xml')).text()).toContain(`https://kangdaejong.com/${service.slug}/`);
  const target=new URL(service.start);target.hash='';
  await context.route(target.href,route=>route.fulfill({body:'Existing transaction app'}));
  await page.locator('[data-service-start]').click();
  await expect(page).toHaveURL(service.start);
});

// T-261129-035: 한장상호는 종료 — /sangho/ 는 200 종료 안내만, 결제로 가는 단추·sitemap 없음.
test('sangho: retired introduction keeps the address with a closure notice and no checkout link',async({page,request})=>{
  const service=paidServices.find(service=>service.slug==='sangho');
  expect(service.retired?.date).toBe('2026-11-29');
  expect(service.start).toBeUndefined();
  const apiRequests=[];
  page.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).pathname.startsWith('/api/'))apiRequests.push(r.url());});
  const response=await page.goto('/sangho/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading',{level:1})).toHaveText('한장상호');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kangdaejong.com/sangho/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
  await expect(page.getByRole('heading',{level:2,name:'서비스 종료'})).toBeVisible();
  await expect(page.locator('[data-service-retired]')).toContainText('2026년 11월 29일에 신규 이용과 결제를 종료했어요. 기존 주문 결과는 받으신 결과 링크에서 계속 볼 수 있어요.');
  await expect(page.locator('main').getByRole('link',{name:'제공 종료 안내 보기'})).toHaveAttribute('href','https://kangdaejong.com/work/products/#retired-products');
  await expect(page.locator('[data-service-start]')).toHaveCount(0);
  await expect(page.locator('main a[href*="sangho.kangdaejong.com"]')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('상호 한 장 받기');
  await expect(page.locator('main')).not.toContainText('19,900');
  expect(await page.locator('form,input,iframe').count()).toBe(0);
  expect(apiRequests).toEqual([]);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('https://kangdaejong.com/sangho/');
});

for(const guide of GUIDE_NAMES)test(`${guide}: both languages, reload and guide links work under /product`,async({page,context})=>{
  test.setTimeout(60000);
  await context.route('**/product/**',async route=>{
    const incoming=new URL(route.request().url());
    const response=await handleProductRequest(new Request('https://kangdaejong.com'+incoming.pathname+incoming.search),async(source,init)=>{
      const result=await fetch(source,init);
      const location=result.headers.get('location');
      if(location&&new URL(location,source).href==='https://kangdaejong.com/product'+new URL(source).pathname+new URL(source).search)return fetch(location);
      return result;
    });
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`/product/${guide}/?lang=ko`);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://kangdaejong.com/product/${guide}/`);
  await expect(page.locator('html')).toHaveAttribute('lang','ko');
  await page.getByRole('combobox',{name:'언어 선택'}).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.getByRole('combobox',{name:'Language'}).selectOption('ko');
  await expect(page.locator('html')).toHaveAttribute('lang','ko');
  const other=GUIDE_NAMES.find(name=>name!==guide);
  const link=page.locator(`a[href^="https://kangdaejong.com/product/${other}/"]:visible`).first();
  await expect(link).toBeVisible();await link.click();
  await expect(page).toHaveURL(new RegExp(`/product/${other}/`));
  await expect(page.locator('main')).not.toBeEmpty();
  expect(errors).toEqual([]);
});
