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
