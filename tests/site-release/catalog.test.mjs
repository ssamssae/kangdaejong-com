// T-261208-062 U1·U3: 회사 제품 정본 검사(scripts/verify-catalog.mjs) — 진짜 정본 통과 · 픽스처로 빈 링크·겹친 id·필수 칸 누락·걷어낸 show 칸 실패 ·
// 제품 묶음(큰 제품·브릿지·잡탕 모음·접은 것)·/now/ 목록·숫자가 정본에서 자동으로 나오고, 한 제품은 한 묶음에만 나온다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateCatalog, counts } from '../../scripts/verify-catalog.mjs';
import { GROUPS, groups, nowDropped, nowGroups, nowItems } from '../../src/lib/catalog.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/verify-catalog.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL(`./fixtures/catalog/${name}.json`, import.meta.url));
const real = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('the real catalog passes and keeps the schema number the workshop accepts', () => {
  assert.deepEqual(validateCatalog(real), []);
  assert.equal(real.schema, 1);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Catalog checks passed: 82 products \(live 34 · review 0 · retired 48/);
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

test('the /products/ groups, /now/ list and main products come from the catalog', () => {
  // T-261222-102: 큰 제품 넷 · 브릿지 7 · 전자책 5(T-261226-180) · 따로 뺀 목록 2(T-261226-166 쉼표클럽·라인 이모티콘) · 잡탕 모음 9 · 접은 것 48(T-270102-066 달력). 숫자는 정본의 실제 출력이다.
  assert.deepEqual(groups(real.products).map((g) => [g.key, g.items.length]), [['main', 4], ['bridges', 8], ['books', 5], ['lists', 2], ['misc', 9], ['retired', 48]]);
  assert.deepEqual(groups(real.products)[0].items.map((p) => p.id), ['terran', 'ipta', 'tojeong', 'cheotireum']);
  assert.deepEqual(nowGroups(real.products).map((g) => [g.key, g.items.length]), [['main', 4], ['bridges', 8], ['books', 5], ['lists', 2], ['misc', 9]]);
  assert.deepEqual(groups(real.products)[3].items.map((p) => [p.id, p.primary, p.links.page]), [['shimpyo', 'page', '/shimpyo/'], ['shimi-sticker', 'page', '/line/']]);
  // /now/ 「하는 중」은 빈 묶음을 빼고 그린다.
  assert.deepEqual(nowGroups(real.products.filter((p) => !p.id.startsWith('bridge-'))).map((g) => g.key), ['main', 'books', 'lists', 'misc']);
  const items = nowItems(real.products);
  assert.equal(items.length, 28); // 운영 중 26 + 준비 중 책 2, 같은 제품은 한 번. T-261221-100: 무료 웹 도구 6개 숨김.
  for (const item of items) assert.match(item.href, /^https:\/\//);
  assert.deepEqual(items.find((i) => i.name === '2027 신년 토정비결'), { id: 'tojeong', name: '2027 신년 토정비결', line: '생일을 넣은 1년 풀이는 2,000원이에요.', status: '운영 중', href: 'https://tojeong.kangdaejong.com/' });
  // 공개 저장소 검사(#315)가 「/now/ 에 없음」으로 잡던 브릿지 5·LED 스위치·실시간 자막이 이제 목록에 있다.
  for (const id of ['bridge-unified', 'bridge-grok', 'bridge-codex', 'bridge-claude', 'bridge-cursor', 'bridge-local', 'bridge-grokbot', 'led-switch', 'live-subtitle', 'voice-mask']) assert.ok(items.some((i) => i.id === id), id);
  const dropped = nowDropped(real.products);
  assert.equal(dropped.length, 48);
  const calendar = real.products.find((p) => p.id === 'calendar');
  assert.equal(calendar.status, 'retired');
  assert.equal(calendar.retiredAt, '2027-01');
  assert.equal(JSON.stringify(calendar).includes('calendar.kangdaejong.com'), false);
  assert.equal(items.some((item) => item.id === 'calendar'), false);
  assert.deepEqual(dropped.find((row) => row.id === 'calendar'), { id: 'calendar', name: '2027 달력 만들기', what: calendar.oneLine, when: '2027년 1월', why: calendar.retiredReason });
  assert.deepEqual(dropped[0], { id: 'retired-small-apps', name: '한컵 · 행운번호 생성기 · 포모도로 · 단어요', what: '작은 무료 앱 4개', when: '2026년 10월', why: '10월 3일에 한 번에 정리했어요.' });
});

test('every product belongs to exactly one group, and only hidden ones belong to none', () => {
  // T-261222-102: 한 제품은 한 묶음에만 나온다. 새 제품은 저절로 잡탕 모음에, 새 책은 전자책 목록에 들어간다.
  for (const p of real.products) assert.equal(GROUPS.filter((g) => g.match(p)).length, p.hidden && p.status !== 'retired' ? 0 : 1, p.id);
  for (const kind of new Set(real.products.map((p) => p.kind))) assert.deepEqual(GROUPS.filter((g) => g.match({ id: 'brand-new', kind, status: 'live' })).map((g) => g.key), [kind === 'book' ? 'books' : 'misc'], kind);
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
  assert.deepEqual(c, { live: 28, toss: 1, store: 1, retired: 48 }); // T-261221-023: 듬뿍 안드로이드가 나와 스토어 0 → 1. T-261222-039: 문 연 약국이 테란 웹 칸으로 옮겨 토스 2 → 1(테란만). T-261223-016: 전자책 2권이 서점에서 팔려 25 → 27. T-261222-102: 테란 토스가 열려 토스 1 → 2. T-261222-098: 테란 웹이 열려 24 → 25. T-261221-100: 무료 웹 도구 6개 숨김(사이트는 그대로). T-270102-066: 달력을 접어 47 → 48. 숨겨 둔 운영 중 수는 그대로다.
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
