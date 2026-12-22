// T-261208-062 U1·U3: 회사 제품 정본 검사(scripts/verify-catalog.mjs) — 진짜 정본 통과 · 픽스처로 빈 링크·겹친 id·필수 칸 누락·걷어낸 show 칸 실패 ·
// /products/ 묶음·/now/ 목록·홈 대표 3개·숫자가 정본에서 자동으로 나온다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateCatalog, counts } from '../../scripts/verify-catalog.mjs';
import { featured, groups, nowDropped, nowGroups, nowItems } from '../../src/lib/catalog.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/verify-catalog.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL(`./fixtures/catalog/${name}.json`, import.meta.url));
const real = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('the real catalog passes and keeps the schema number the workshop accepts', () => {
  assert.deepEqual(validateCatalog(real), []);
  assert.equal(real.schema, 1);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Catalog checks passed: 81 products \(live 32 · review 2 · retired 47/);
});

test('a valid fixture passes', () => {
  const result = run('--catalog', fixture('valid'));
  assert.equal(result.status, 0, result.stderr);
});

for (const [name, message] of [
  ['empty-link', /sample-web: empty link web/],
  ['show-field', /sample-app: show\.\* is retired/],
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

test('the /products/ groups, /now/ list and home picks come from the catalog', () => {
  // T-261220-142: 숫자는 scripts/verify-catalog.mjs · groups/nowItems 실제 출력. 12/20 메모요·노래찾기 판매 중지 → 토스 미니앱 1 · 휴대폰 앱 0 · 웹 서비스 2 · 무료 웹 도구 6 · 공개 도구 14 · 책·콘텐츠 9 · 접은 것 47.
  // T-261222-102: 웹 서비스가 맨 앞이고 테란이 첫 칸이다.
  assert.deepEqual(groups(real.products).map((g) => [g.key, g.items.length]), [['services', 3], ['miniapps', 1], ['apps', 0], ['web-tools', 0], ['open-tools', 14], ['content', 9], ['retired', 47]]);
  assert.deepEqual(groups(real.products)[0].items.map((p) => p.id), ['terran', 'cheotireum', 'tojeong']);
  // /now/ 「하는 중」은 빈 묶음(휴대폰 앱 0)을 빼고 그린다.
  assert.deepEqual(nowGroups(real.products).map((g) => [g.key, g.items.length]), [['services', 3], ['miniapps', 1], ['open-tools', 14], ['content', 9]]);
  const items = nowItems(real.products);
  assert.equal(items.length, 27); // 운영 중 25 + 준비 중 책 2, 같은 제품은 한 번. T-261221-100: 무료 웹 도구 6개 숨김.
  for (const item of items) assert.match(item.href, /^https:\/\//);
  assert.deepEqual(items.find((i) => i.name === '2027 신년 토정비결'), { id: 'tojeong', name: '2027 신년 토정비결', line: '띠별 한 줄은 무료, 생일을 넣은 1년 풀이는 1,000원이에요.', status: '운영 중', href: 'https://tojeong.kangdaejong.com/' });
  // 공개 저장소 검사(#315)가 「/now/ 에 없음」으로 잡던 브릿지 5·LED 스위치·실시간 자막이 이제 목록에 있다.
  for (const id of ['bridge-grok', 'bridge-codex', 'bridge-claude', 'bridge-cursor', 'bridge-local', 'bridge-grokbot', 'led-switch', 'live-subtitle', 'voice-mask']) assert.ok(items.some((i) => i.id === id), id);
  assert.deepEqual(featured(real.products).map((p) => p.id), ['terran', 'tojeong', 'cheotireum']); // T-261221-110: 테란이 대표 1번
  const dropped = nowDropped(real.products);
  assert.equal(dropped.length, 47);
  assert.deepEqual(dropped[0], { id: 'retired-small-apps', name: '한컵 · 행운번호 생성기 · 포모도로 · 단어요', what: '작은 무료 앱 4개', when: '2026년 10월', why: '10월 3일에 한 번에 정리했어요.' });
});

test('featured ranks and retired dates are checked', () => {
  const base = { id: 'a', name: '가', kind: 'web', status: 'live', order: 1, primary: 'web', oneLine: '한 줄', links: { web: 'https://a.example.com/' }, exception: '시험' };
  const two = (extraA, extraB) => validateCatalog({ schema: 1, products: [{ ...base, ...extraA }, { ...base, id: 'b', name: '나', links: { web: 'https://b.example.com/' }, ...extraB }] });
  assert.match(two({ featured: 1 }, { featured: 1 }).join('\n'), /b: featured rank 1 also used by a/);
  assert.match(two({ featured: true }, {}).join('\n'), /a: featured must be a rank/);
  assert.match(two({ status: 'retired', retiredReason: '접음' }, {}).join('\n'), /a: missing or invalid retiredAt/);
  assert.match(two({ retiredAt: '2026-10' }, {}).join('\n'), /a: retiredAt is only for retired products/);
  assert.deepEqual(two({ featured: 1 }, { status: 'retired', retiredReason: '접음', retiredAt: '2026-11', primary: undefined }), []);
});

test('counts for the home and /now/ numbers follow the catalog', () => {
  const c = counts(real);
  assert.deepEqual(c, { live: 25, toss: 1, store: 0, retired: 47 }); // T-261222-098: 테란 웹이 열려 24 → 25. T-261221-100: 무료 웹 도구 6개 숨김(사이트는 그대로).
});

test('paired desktop programs say every system they were released for', () => {
  // T-261216-141: 짝 판을 실제로 공개한 것만. 커서·그록봇 브릿지는 윈도판이 없다.
  // T-261217-093: 실시간 자막 v1.0.0 릴리스 파일은 Windows zip 하나다. 맥 받을 파일은 없다.
  const on = (id) => real.products.find((p) => p.id === id).platforms;
  for (const id of ['ipta', 'voice-mask', 'led-switch']) assert.deepEqual(on(id), ['mac', 'windows'], id);
  assert.deepEqual(on('live-subtitle'), ['windows']);
  assert.deepEqual(on('bridge-local'), ['mac', 'linux', 'windows']);
  for (const id of ['bridge-cursor', 'bridge-grokbot']) assert.deepEqual(on(id), ['mac'], id);
});
