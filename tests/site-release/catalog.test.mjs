// T-261208-062 U1: 회사 제품 정본 검사(scripts/verify-catalog.mjs) — 진짜 정본 통과 · 픽스처로 빈 링크·겹친 id·필수 칸 누락 실패 ·
// 홈·/now/ 자리 수가 2026-12-08 화면 그대로.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateCatalog, counts } from '../../scripts/verify-catalog.mjs';
import { nowActiveFromCatalog, nowItems, shownOn } from '../../src/lib/catalog.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/verify-catalog.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL(`./fixtures/catalog/${name}.json`, import.meta.url));
const real = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('the real catalog passes and keeps the schema number the workshop accepts', () => {
  assert.deepEqual(validateCatalog(real), []);
  assert.equal(real.schema, 1);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Catalog checks passed: 49 products/);
});

test('a valid fixture passes', () => {
  const result = run('--catalog', fixture('valid'));
  assert.equal(result.status, 0, result.stderr);
});

for (const [name, message] of [
  ['empty-link', /sample-web: empty link web/],
  ['empty-now-link', /sample-app: empty link show\.now\.href/],
  ['duplicate-id', /duplicate id sample-app/],
  ['duplicate-store-id', /duplicate appStoreId 1234567890/],
  ['missing-field', /sample-app: missing or invalid oneLine[\s\S]*sample-web: missing or invalid kind/],
  ['retired-without-reason', /sample-old: missing or invalid retiredReason/],
  ['not-https', /sample-web: link web is not a valid https:\/\/ or \/path link/],
]) {
  test(`fixture ${name} fails with the reason`, () => {
    const result = run('--catalog', fixture(name));
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, message);
  });
}

test('a broken catalog file is an input error', () => {
  assert.equal(run('--catalog', fileURLToPath(new URL('./missing.json', import.meta.url))).status, 2);
});

test('the /now/ list comes from catalog show.now with the 2026-12-08 rows', () => {
  // 하는 중 30칸 = 토스 8 · 스토어 8 · 웹 5 · 공개 도구 5 · 콘텐츠 4 (2026-12-08 화면 그대로).
  assert.deepEqual(nowActiveFromCatalog(real.products).map((g) => g.items.length), [8, 8, 5, 5, 4]);
  const items = nowItems(real.products);
  assert.equal(items.length, 30);
  for (const item of items) assert.match(item.href, /^https:\/\//);
  assert.deepEqual(items.find((i) => i.name === '2027 신년 토정비결'), { name: '2027 신년 토정비결', line: '띠별 한 줄은 무료, 생일을 넣은 1년 풀이는 990원이에요.', status: '운영 중 · 누적 결제 9건', href: 'https://tossminiapp.com/d/cheonwon-tojeong' });
});

test('home surfaces keep their 2026-12-08 counts', () => {
  assert.deepEqual(['home.miniapps', 'home.apps', 'home.webTools', 'home.bridges', 'home.books'].map((s) => shownOn(s, real.products).length), [8, 13, 6, 5, 3]);
});

test('counts for the /now/ numbers follow the catalog', () => {
  const c = counts(real);
  assert.equal(c.toss, 9);
  assert.equal(c.store, 14);
  assert.ok(c.live >= c.store);
});
