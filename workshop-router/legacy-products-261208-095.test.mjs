import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from './index.mjs';

const list='https://kangdaejong.com/products/';
const never=()=>{throw Error('Unexpected origin fetch');};

test('company /work/products/ keeps the query on the way to /products/',async()=>{
  for(const method of ['GET','HEAD']){
    const r=await handle(new Request('https://kangdaejong.com/work/products/?x=1',{method}),never);
    assert.equal(r.status,301,method);assert.equal(r.headers.get('Location'),list+'?x=1',method);
  }
  const post=await handle(new Request('https://kangdaejong.com/work/products/?x=1',{method:'POST',body:'x'}),never);
  assert.equal(post.status,308);assert.equal(post.headers.get('Location'),list+'?x=1');
});

test('company /work/products without a slash redirects to /products/',async()=>{
  for(const [path,location] of [['/work/products',list],['/work/products/index.html',list],['/work/products/index.html?x=1',list+'?x=1']]){
    const r=await handle(new Request('https://kangdaejong.com'+path),never);
    assert.equal(r.status,301,path);assert.equal(r.headers.get('Location'),location,path);
  }
});

test('other /work/ pages still come from the workshop origin',async()=>{
  for(const path of ['/work/newsletter/ep154/','/work/products/memo/']){
    const r=await handle(new Request('https://kangdaejong.com'+path),async url=>{
      assert.equal(url,'https://work.kangdaejong.com'+path);
      return new Response('page',{status:200,headers:{'Content-Type':'text/html'}});
    });
    assert.equal(r.status,200,path);assert.equal(await r.text(),'page',path);
  }
});

test('legacy /product index addresses redirect to /products/ and keep the query',async()=>{
  for(const [path,location] of [['/product',list],['/product/',list],['/product/index.html?lang=ko',list+'?lang=ko']]){
    const r=await handle(new Request('https://kangdaejong.com'+path),never);
    assert.equal(r.status,301,path);assert.equal(r.headers.get('Location'),location,path);
  }
});

test('product sitemap and robots stay on the company files',async()=>{
  const map=await handle(new Request('https://kangdaejong.com/product/sitemap.xml'),never);
  assert.equal(map.status,301);assert.equal(map.headers.get('Location'),'https://kangdaejong.com/sitemap.xml');
  const robots=await handle(new Request('https://kangdaejong.com/product/robots.txt'),never);
  assert.equal(robots.status,301);assert.equal(robots.headers.get('Location'),'https://kangdaejong.com/robots.txt');
});

test('a bridge guide stays on its guide page',async()=>{
  const r=await handle(new Request('https://kangdaejong.com/product/grok-telegram-bridge/'),async url=>{
    assert.equal(url,'https://founder.kangdaejong.com/grok-telegram-bridge/');
    return new Response('<p>guide</p>',{status:200,headers:{'Content-Type':'text/html'}});
  });
  assert.equal(r.status,200);assert.match(await r.text(),/guide/);
});

test('/products/ stays on the company origin',async()=>{
  const request=new Request('https://kangdaejong.com/products/');
  const r=await handle(request,async actual=>{assert.equal(actual,request);return new Response('company origin');});
  assert.equal(r.status,200);assert.equal(await r.text(),'company origin');
});

test('POST /product/ is still method not allowed',async()=>{
  const r=await handle(new Request('https://kangdaejong.com/product/',{method:'POST',body:'x'}),never);
  assert.equal(r.status,405);assert.equal(r.headers.get('Allow'),'GET, HEAD');
});

test('the shared sitemap never lists an address that only redirects',async()=>{
  const xml=urls=>'<urlset>'+urls.map(u=>`<url><loc>${u}</loc></url>`).join('')+'</urlset>';
  const r=await handle(new Request('https://kangdaejong.com/sitemap.xml'),async url=>new Response(xml(url.includes('pages.dev')?['https://kangdaejong.com/',list]:url.includes('founder.kangdaejong')?['https://kangdaejong.com/founder/']:['https://kangdaejong.com/work/','https://kangdaejong.com/work/products/','https://kangdaejong.com/work/products/memo/'])));
  assert.equal(r.status,200);
  const urls=[...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.ok(!urls.includes('https://kangdaejong.com/work/products/'));
  for(const url of [list,'https://kangdaejong.com/work/','https://kangdaejong.com/work/products/memo/'])assert.ok(urls.includes(url),url);
});
