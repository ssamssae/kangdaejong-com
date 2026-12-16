// T-261217-015: 토스에 200 으로 나온 우리 이름인데 제품 목록에 없으면 실패한다. 네트워크는 쓰지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/check-catalog-toss-live.mjs', import.meta.url));
const catalog = { schema: 1, products: [{ id: 'nalja-toss', name: '날짜 계산기', aliases: ['날짜'] }] };

function run(probes) {
  const dir = mkdtempSync(join(tmpdir(), 'toss-live-'));
  const probesPath = join(dir, 'probes.json');
  const catalogPath = join(dir, 'catalog.json');
  writeFileSync(probesPath, JSON.stringify(probes));
  writeFileSync(catalogPath, JSON.stringify(catalog));
  return spawnSync(process.execPath, [SCRIPT, probesPath, '--catalog', catalogPath], { encoding: 'utf8' });
}

test('a 200 response whose name is already in the catalog passes, and a 404 stays quiet', () => {
  const result = run([
    { url: 'https://tossminiapp.com/d/nalja', status: 200, name: '날짜 계산기' },
    { url: 'https://tossminiapp.com/d/bugase-calc', status: 404, name: '부가세 계산기' },
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
});

test('a 200 response whose name is missing from the catalog fails with that line', () => {
  const result = run([
    { url: 'https://tossminiapp.com/d/nalja', status: 200, name: '날짜 계산기' },
    { url: 'https://tossminiapp.com/d/dallyeok', status: 200, name: '2027 달력' },
  ]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout.trim(), '2027 달력 https://tossminiapp.com/d/dallyeok');
});
