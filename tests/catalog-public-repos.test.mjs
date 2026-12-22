// T-261130-005: 공개 저장소 ↔ 공용 제품 목록 대조 검사(scripts/check-catalog-public-repos.mjs) — 가짜 목록으로 빠짐 감지·무시 목록 통과·정상 통과.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPublicRepos } from '../scripts/check-catalog-public-repos.mjs';

const SCRIPT = fileURLToPath(new URL('../scripts/check-catalog-public-repos.mjs', import.meta.url));
const catalog = { schema: 1, products: [
  { id: 'led-switch', name: 'LED 스위치', repo: 'https://github.com/ssamssae/led-switch' },
  { id: 'hanjul', name: '한줄일기' },
] };
const ignore = { ignore: [{ name: 'site-source', reason: '사이트 소스' }] };

function run(repos, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-repos-'));
  const files = { repos: join(dir, 'repos.json'), catalog: join(dir, 'catalog.json'), ignore: join(dir, 'ignore.json') };
  writeFileSync(files.catalog, JSON.stringify(extra.catalog || catalog));
  writeFileSync(files.ignore, JSON.stringify(extra.ignore || ignore));
  writeFileSync(files.repos, JSON.stringify(repos));
  return spawnSync(process.execPath, [SCRIPT, '--catalog', files.catalog, '--ignore', files.ignore, ...(extra.stdin ? [] : [files.repos])], { encoding: 'utf8', input: extra.stdin ? JSON.stringify(repos) : undefined });
}

test('a public repo in neither the catalog nor the ignore list fails with its name', () => {
  const result = run([{ name: 'led-switch' }, { name: 'site-source' }, { name: 'mac-hands' }]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout.trim(), 'mac-hands');
  assert.deepEqual(checkPublicRepos({ repos: [{ name: 'mac-hands' }], catalog, ignore }).missing, ['mac-hands']);
});

test('repos listed in the ignore file with a reason pass', () => {
  const result = run([{ name: 'site-source' }]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 in catalog, 1 ignored with a reason, 0 missing/);
});

test('repos covered by a catalog repo field pass, read from stdin too', () => {
  const result = run([{ name: 'LED-Switch' }], { stdin: true });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 in catalog, 0 ignored with a reason, 0 missing/);
});

test('an ignore entry without a reason or a bad repo URL is an input error', () => {
  assert.equal(run([{ name: 'x' }], { ignore: { ignore: [{ name: 'x', reason: ' ' }] } }).status, 2);
  assert.equal(run([{ name: 'x' }], { catalog: { products: [{ id: 'x', repo: 'https://example.com/x' }] } }).status, 2);
  assert.equal(run({ name: 'x' }).status, 2);
});

// T-261208-062 U3: /now/ 「하는 중」 목록은 catalog 의 운영 중·준비 중 제품에서 자동으로 나온다 — 시험 줄도 catalog 제품(공개 도구)으로 넣는다.
//   href 가 GitHub 주소면 repo(대표 링크), 다른 https 주소면 links.web, 빈 글이면 대표 링크 없음. 「심사 중」 = status review.
function nowRows(items) {
  return items.map((item, index) => {
    const repo = /^https:\/\/github\.com\//.test(item.href) ? item.href : undefined;
    const web = item.href && !repo ? item.href : undefined;
    return { id: `now-row-${index}`, name: item.name, kind: 'tool', status: item.status === '심사 중' ? 'review' : 'live', order: index + 1, oneLine: '설명',
      ...(repo ? { repo, primary: 'repo' } : web ? { primary: 'web' } : {}), links: web ? { web } : {} };
  });
}

function runJson({ repos, catalog: catalogFile, ignore: ignoreFile, now, args = [] }) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-repos-json-'));
  const files = {
    repos: join(dir, 'repos.json'),
    catalog: join(dir, 'catalog.json'),
    ignore: join(dir, 'ignore.json'),
  };
  writeFileSync(files.catalog, JSON.stringify({ ...catalogFile, products: [...catalogFile.products, ...now] }));
  writeFileSync(files.ignore, JSON.stringify(ignoreFile));
  writeFileSync(files.repos, JSON.stringify(repos));
  const result = spawnSync(process.execPath, [SCRIPT, '--json', '--catalog', files.catalog, '--ignore', files.ignore, ...args, files.repos], { encoding: 'utf8' });
  let json;
  if (result.status !== 2) json = JSON.parse(result.stdout);
  return { ...result, json };
}

const quietNow = nowRows([{ name: '심사만', status: '심사 중', href: '' }]);

test('a public repo is covered on the now page by its href', () => {
  // 가짜 제품 id 는 큰 제품(catalog.mjs MAIN)과 겹치지 않게 둔다 — 겹치면 덜 채운 가짜 줄이 /now/ 에 올라간다(T-261222-102).
  const result = runJson({
    repos: [{ name: 'sample-tool' }],
    catalog: { products: [{ id: 'sample-tool', name: '다른 이름', repo: 'https://github.com/ssamssae/sample-tool' }] },
    ignore: { ignore: [] },
    now: nowRows([{ name: '보기 도구', status: '공개', href: 'https://github.com/ssamssae/sample-tool' }]),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.json.missingNow, []);
  assert.equal(result.json.ok, true);
});

test('a public repo is covered on the now page by the catalog product name, including a grouped name', () => {
  const result = runJson({
    repos: [{ name: 'mac-hands' }, { name: 'halilyo' }],
    catalog: { products: [
      { id: 'mac-hands', name: '맥 손', repo: 'https://github.com/ssamssae/mac-hands' },
      { id: 'halilyo', name: '할일요', repo: 'https://github.com/ssamssae/halilyo' },
    ] },
    ignore: { ignore: [] },
    now: nowRows([
      { name: '맥 손', status: '공개', href: 'https://example.com/mac' },
      { name: '할일요 · 모여요', status: '심사 중', href: '' },
    ]),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.json.missingNow, []);
  assert.deepEqual(result.json.missingCatalog, []);
  assert.deepEqual(result.json.emptyHref, []);
});

test('nowIgnore covers a public repo, and an ignore-list repo is skipped while a missing repo is named', () => {
  const result = runJson({
    repos: [{ name: 'held-repo' }, { name: 'site-source' }, { name: 'lost-repo' }],
    catalog: { products: [{ id: 'held', name: '안 맞음', repo: 'https://github.com/ssamssae/held-repo' }] },
    ignore: {
      ignore: [{ name: 'site-source', reason: '사이트 소스' }],
      nowIgnore: [{ name: 'held-repo', reason: '아직 올리지 않음' }],
    },
    now: quietNow,
  });
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(result.json.missingNow, ['lost-repo']);
  assert.deepEqual(result.json.missingCatalog, ['lost-repo']);
  assert.deepEqual(Object.keys(result.json), ['missingCatalog', 'missingNow', 'emptyHref', 'staleNowEmptyHref', 'ok']);
  assert.equal(result.json.ok, false);
});

test('--json exits 0 when catalog, now coverage, and links are all clear', () => {
  const result = runJson({
    repos: [{ name: 'covered' }],
    catalog: { products: [{ id: 'covered', name: '보임', repo: 'https://github.com/ssamssae/covered' }] },
    ignore: { ignore: [] },
    now: nowRows([{ name: '보임', status: '심사 중', href: 'https://example.com/covered' }]),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.json, {
    missingCatalog: [],
    missingNow: [],
    emptyHref: [],
    staleNowEmptyHref: [],
    ok: true,
  });
});

test('--json exits 2 when the catalog has no now rows, a new exemption has no reason, or the old --now flag is given', () => {
  const empty = runJson({
    repos: [{ name: 'covered' }],
    catalog: { products: [] },
    ignore: { ignore: [] },
    now: [],
  });
  assert.equal(empty.status, 2, empty.stderr);
  const blank = runJson({
    repos: [{ name: 'covered' }],
    catalog: { products: [] },
    ignore: { ignore: [], nowIgnore: [{ name: 'covered', reason: ' ' }] },
    now: quietNow,
  });
  assert.equal(blank.status, 2, blank.stderr);
  const old = runJson({ repos: [{ name: 'covered' }], catalog: { products: [] }, ignore: { ignore: [] }, now: quietNow, args: ['--now', 'src/data/now.ts'] });
  assert.equal(old.status, 2, old.stderr);
  assert.match(old.stderr, /--now is gone/);
});

test('without --json a repo covered by the catalog still passes even if it is absent from the now page', () => {
  const result = run([{ name: 'not-on-now-page' }], {
    catalog: { products: [{ id: 'x', name: '없음', repo: 'https://github.com/ssamssae/not-on-now-page' }] },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 in catalog, 0 ignored with a reason, 0 missing/);
});

// T-261211-068: /now/ 「접은 것」 표(status retired)에 있는 공개 저장소는 빠짐이 아니다. 어느 표에도 없는 저장소는 그대로 빠짐이다.
test('a retired product with a repo is on the dropped table, so its public repo is not missingNow', () => {
  const result = runJson({
    repos: [{ name: 'dutch_pay_calculator' }],
    catalog: { products: [{
      id: 'dutchpay',
      name: '나눠요',
      kind: 'app',
      status: 'retired',
      retiredAt: '2026-12',
      retiredReason: '스토어 판매를 멈춤',
      order: 30,
      oneLine: '모임 비용을 나눠요.',
      repo: 'https://github.com/ssamssae/dutch_pay_calculator',
    }] },
    ignore: { ignore: [] },
    now: quietNow,
  });
  assert.deepEqual(result.json.missingNow, []);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.json.ok, true);
});

// T-261222-102: 접지 않은 제품은 모두 잡탕 모음에 들어가므로, 어느 표에도 없는 것은 숨긴 제품(hidden)뿐이다.
test('a public repo whose product is on neither the active nor the dropped table is still missingNow', () => {
  const result = runJson({
    repos: [{ name: 'side-shelf' }],
    catalog: { products: [{
      id: 'side-shelf',
      name: '선반',
      kind: 'app',
      status: 'live',
      hidden: true,
      order: 1,
      oneLine: '어느 표에도 없는 제품.',
      repo: 'https://github.com/ssamssae/side-shelf',
    }] },
    ignore: { ignore: [] },
    now: quietNow,
  });
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(result.json.missingNow, ['side-shelf']);
  assert.equal(result.json.ok, false);
});
