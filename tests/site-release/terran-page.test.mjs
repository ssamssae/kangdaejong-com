import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appStores } from '../../src/lib/catalog.mjs';

// T-261221-033: 테란 안내 쪽(/terran/). 검색에는 안 나온다(noindex).
// T-261221-023: 안드로이드는 2026-12-24 에 나왔다. 아이폰이 나오면 정본에 appStoreId 를 넣고 아래 시험을 고친다.
// T-261222-102: 토스는 열렸다 — 주소는 정본(catalog.json)에서 온다.
const source = readFileSync(new URL('../../src/pages/terran.astro', import.meta.url), 'utf8');
const terran = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8')).products.find((p) => p.id === 'terran');

test('terran page file exists', () => {
  assert.ok(source.includes('data-terran'), 'src/pages/terran.astro must be the /terran/ page');
});

test('store links come from the catalog: Android is out, iPhone is still in review', () => {
  assert.match(source, /appStores\(product\("terran"\)\)\.map\(\(store\) => \[store\.key, store\.href \?\? null\]\)/);
  assert.match(source, /apple: IOS_URL, google: ANDROID_URL, toss: TOSS_URL, pickle: PICKLE_URL = null/);
  assert.equal(terran.links.appStoreId, undefined);
  assert.equal(terran.links.playPackage, 'com.daejongkang.appinminusbeta');
  assert.match(terran.links.toss, /^https:\/\/tossminiapp\.com\/d\/[a-z-]+$/);
});

test('피클 단추는 정본에 주소가 있을 때만 붙는다 (T-270101-041)', () => {
  assert.match(source, /\.\.\.\(PICKLE_URL \? \[\{ id: "pickle", label: "피클에서 열기", url: PICKLE_URL \}\] : \[\]\)/);
  // T-270102-079: 피클 듬뿍은 스토어에서 내렸다. 정본에는 주소가 없고 가게는 애플·구글·토스 셋이다.
  assert.equal(terran.links.pickle, undefined);
  assert.deepEqual(appStores(terran).map(({ key }) => key), ['apple', 'google', 'toss']);
  const example = 'https://pickle.com/s/example';
  const withPickle = appStores({ ...terran, links: { ...terran.links, pickle: example } });
  assert.deepEqual(withPickle.map(({ key }) => key), ['apple', 'google', 'toss', 'pickle']);
  assert.equal(withPickle.find((store) => store.key === 'pickle').href, example);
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

test('?app table points at the web apps that are still open', () => {
  assert.match(source, /tojeong:\s*'https:\/\/tojeong\.kangdaejong\.com\/'/);
  assert.match(source, /cheotireum:\s*'https:\/\/cheotireum\.kangdaejong\.com\/'/);
  assert.doesNotMatch(source, /calendar\.kangdaejong\.com/);
  assert.match(source, /지금은 웹에서 쓰기/);
});

test('terran page is noindex like the tojeong bridge', () => {
  assert.match(source, /robots="noindex"/);
});

test('privacy link uses the existing app-in-minusbeta page', () => {
  assert.match(source, /href="\/privacy-app-in-minusbeta\/"/);
});
