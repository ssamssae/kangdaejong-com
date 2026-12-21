import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { products } from '../src/lib/catalog.mjs';
import { collectCanonicalUrls, sitemapLocs } from '../scripts/generate-sitemap.mjs';

test('sitemap advertises current canonical pages only', async () => {
  const xml=await readFile('dist/sitemap.xml','utf8');
  const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort();
  // 기대 목록은 사이트맵을 만드는 정본(dist 의 현재 canonical, noindex·다른 canonical 제외)이다.
  const expected=sitemapLocs(await collectCanonicalUrls());
  expect(urls).toEqual(expected);
  // 종료·이전된 옛 주소가 다시 들어가면 실패한다. 정본과 사이트맵이 같이 담아도 실패다.
  const retired=[
    'https://kangdaejong.com/sangho/',
    'https://kangdaejong.com/ai-setup/',
    'https://kangdaejong.com/digital-products/',
    'https://kangdaejong.com/tools/text/',
  ];
  for(const old of retired){
    expect(urls).not.toContain(old);
    expect(expected).not.toContain(old);
  }
});
test('unknown addresses have a usable custom 404 artifact', async ({page}) => {
  expect(await readFile('dist/404.html','utf8')).toContain('페이지를 찾을 수 없어요');
  const response=await page.goto('/missing-audit-route/');expect(response.status()).toBe(404);
  await expect(page.getByRole('heading',{name:'페이지를 찾을 수 없어요.'})).toBeVisible();
  await expect(page.getByRole('link',{name:'홈으로 돌아가기'})).toHaveAttribute('href','/');
});
test('download buttons keep readable contrast including hover', async ({page}) => {
  await page.goto('/ipta/');
  for(const button of await page.locator('.r-button').all()){
    for(const hover of [false,true]){
      if(hover)await button.hover();
      const ratio=await button.evaluate(e=>{
        const s=getComputedStyle(e);const lum=c=>c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
        const a=lum(s.color),b=lum(s.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      });expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  }
});
test('mobile books show retirement status without false links', async ({page}) => {
  // T-261208-062: 책·접은 것은 /products/ 로 옮겼다.
  // T-261210-144: 접은 줄의 스토어 링크는 없다. links.support 가 있는 줄만 「앱 안내·지원」 하나다. 지원 링크가 없는 옛 접은 줄은 링크 0개다.
  await page.setViewportSize({width:320,height:850});await page.goto('/products/#retired');
  await expect(page.locator('#retired .p-row').first()).toBeVisible();
  const retired = products.filter((p) => p.status === 'retired');
  const withSupport = retired.filter((p) => p.links?.support);
  await expect(page.locator('#retired .p-row a')).toHaveCount(withSupport.length);
  for (const p of retired) {
    const links = page.locator(`#retired [data-product-id="${p.id}"] a`);
    if (p.links?.support) {
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute('href', p.links.support);
      await expect(links).toHaveAttribute('aria-label', `${p.name} 앱 안내·지원`);
    } else {
      await expect(links).toHaveCount(0);
    }
  }
  await expect(page.locator('#retired a[href*="apps.apple.com"], #retired a[href*="play.google.com"]')).toHaveCount(0);
  for(const why of await page.locator('#retired .p-why').all())await expect(why).not.toBeEmpty();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.locator('a[href*="callta.kangdaejong.com"]')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'인사이트 모아보기'})).toBeAttached();
});
