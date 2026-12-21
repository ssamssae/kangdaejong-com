import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// T-261221-033: 테란 안내 쪽(/terran/). 출시 전 스토어 주소는 null 이고, 검색에는 안 나온다(noindex).
const source = readFileSync(new URL('../../src/pages/terran.astro', import.meta.url), 'utf8');

test('terran page file exists', () => {
  assert.ok(source.includes('data-terran'), 'src/pages/terran.astro must be the /terran/ page');
});

test('store constants stay null until a real launch URL is filled in', () => {
  assert.match(source, /const IOS_URL = null;/);
  assert.match(source, /const ANDROID_URL = null;/);
  assert.match(source, /const TOSS_URL = null;/);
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
