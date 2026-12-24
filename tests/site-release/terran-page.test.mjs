import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// T-261221-033: 테란 안내 쪽(/terran/). 검색에는 안 나온다(noindex).
// T-261221-023: 안드로이드는 2026-12-24 에 나왔다. 아이폰이 나오면 정본에 appStoreId 를 넣고 아래 시험을 고친다.
// T-261222-102: 토스는 열렸다 — 주소는 정본(catalog.json)에서 온다.
const source = readFileSync(new URL('../../src/pages/terran.astro', import.meta.url), 'utf8');
const terran = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8')).products.find((p) => p.id === 'terran');

test('terran page file exists', () => {
  assert.ok(source.includes('data-terran'), 'src/pages/terran.astro must be the /terran/ page');
});

test('store links come from the catalog: Android is out, iPhone is still in review', () => {
  assert.match(source, /const \[IOS_URL, ANDROID_URL, TOSS_URL\] = appStores\(product\("terran"\)\)/);
  assert.equal(terran.links.appStoreId, undefined);
  assert.equal(terran.links.playPackage, 'com.daejongkang.appinminusbeta');
  assert.match(terran.links.toss, /^https:\/\/tossminiapp\.com\/d\/[a-z-]+$/);
});

test('a null store renders the soon state with no link', () => {
  assert.match(source, /store\.url/);
  assert.match(source, /href=\{store\.url\}/);
  assert.match(source, /aria-disabled="true"/);
  assert.match(source, /곧 나와요/);
  assert.match(
    source,
    /store\.url[\s\S]*?<a[\s\S]*?href=\{store\.url\}[\s\S]*?:\s*<button\b[\s\S]*?aria-disabled="true"[\s\S]*?곧 나와요/,
  );
});

test('?app table points at the three approved web apps', () => {
  assert.match(source, /tojeong:\s*'https:\/\/tojeong\.kangdaejong\.com\/'/);
  assert.match(source, /cheotireum:\s*'https:\/\/cheotireum\.kangdaejong\.com\/'/);
  assert.match(source, /calendar:\s*'https:\/\/calendar\.kangdaejong\.com\/'/);
  assert.match(source, /지금은 웹에서 쓰기/);
});

test('terran page is noindex like the tojeong bridge', () => {
  assert.match(source, /robots="noindex"/);
});

test('privacy link uses the existing app-in-minusbeta page', () => {
  assert.match(source, /href="\/privacy-app-in-minusbeta\/"/);
});
