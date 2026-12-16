// T-261217-015: 토스에 이미 나온 우리 앱이 제품 목록에서 빠지지 않게 하는 검사.
// 네트워크는 부르지 않는다. 부르는 쪽이 주소·응답 번호·이름을 재서 JSON 으로 준다.
//
//   node scripts/check-catalog-toss-live.mjs probes.json [--catalog catalog.json]
//
// probes.json = [{ "url": "https://tossminiapp.com/d/…", "status": 200, "name": "이름" }, …]
// 응답이 200 이고 이름이 목록(name·aliases)에 없으면 그 줄을 한 줄씩 적고 종료 1.
// 200 이 아닌 응답(404 등)은 적지 않는다. 빌드에는 넣지 않는다.
// 종료 0 = 빠진 것 없음 · 1 = 빠진 것 있음 · 2 = 입력 오류.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const DEFAULT_CATALOG = `${ROOT}public/brand/products/catalog.json`;

export function catalogNames(catalog) {
  const names = new Set();
  for (const product of catalog?.products || []) {
    if (typeof product?.name === 'string' && product.name) names.add(product.name);
    for (const alias of product?.aliases || []) if (typeof alias === 'string' && alias) names.add(alias);
  }
  return names;
}

export function missingLive(probes, catalog) {
  if (!Array.isArray(probes)) throw Error('probe file must be a JSON array');
  const names = catalogNames(catalog);
  const missing = [];
  for (const [index, row] of probes.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error(`probe #${index + 1} must be an object`);
    if (typeof row.url !== 'string' || !row.url.trim()) throw Error(`probe #${index + 1} needs a url`);
    if (typeof row.name !== 'string') throw Error(`probe #${index + 1} needs a name`);
    const status = typeof row.status === 'number' ? row.status : (typeof row.status === 'string' && row.status.trim() !== '' ? Number(row.status) : NaN);
    if (!Number.isInteger(status)) throw Error(`probe #${index + 1} needs an integer status`);
    if (status === 200 && row.name.trim() && !names.has(row.name)) missing.push({ url: row.url.trim(), name: row.name, status });
  }
  return missing;
}

function main(argv) {
  const args = [...argv];
  const take = (flag) => { const i = args.indexOf(flag); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const catalogArg = take('--catalog');
  const file = args.find((arg) => !arg.startsWith('-'));
  if (!file) {
    console.error('usage: node scripts/check-catalog-toss-live.mjs probes.json [--catalog catalog.json]');
    return 2;
  }
  let probes;
  let catalog;
  try {
    probes = JSON.parse(fs.readFileSync(file, 'utf8'));
    catalog = JSON.parse(fs.readFileSync(catalogArg || DEFAULT_CATALOG, 'utf8'));
  } catch (error) {
    console.error(`check-catalog-toss-live: ${error.message}`);
    return 2;
  }
  let missing;
  try {
    missing = missingLive(probes, catalog);
  } catch (error) {
    console.error(`check-catalog-toss-live: ${error.message}`);
    return 2;
  }
  for (const row of missing) console.log(`${row.name} ${row.url}`);
  return missing.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
