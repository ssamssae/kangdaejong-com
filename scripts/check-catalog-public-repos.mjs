// T-261130-005: 공개 저장소가 공용 제품 목록(catalog.json)에서 빠지지 않게 하는 검사.
// 대종님 11/30 「LED 끄는 거 그 프로그램은 왜 안 보이던데」 — 공개해 둔 완성품(led-switch·mac-hands·windows-hands·live-subtitle)이
// 홈 「만든 것」에 없었다. 공개 저장소마다 catalog 항목의 repo 칸에 있거나, 무시 목록에 이유와 함께 있어야 한다.
//
// 쓰는 법(이 스크립트는 네트워크를 부르지 않는다 — 목록은 gh 로 따로 받아 넘긴다):
//   gh repo list ssamssae --visibility public --limit 200 --json name | npm run --silent verify:catalog-public-repos
//   node scripts/check-catalog-public-repos.mjs repos.json [--catalog <catalog.json>] [--ignore <ignore.json>]
// 종료 0 = 모두 덮임 · 1 = 빠진 저장소 있음(이름을 한 줄씩) · 2 = 입력 오류.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const DEFAULT_CATALOG = `${ROOT}public/brand/products/catalog.json`;
export const DEFAULT_IGNORE = `${ROOT}scripts/catalog-public-repos-ignore.json`;
const REPO_URL = /^https:\/\/github\.com\/ssamssae\/([A-Za-z0-9_.-]+)\/?$/;

export function catalogRepos(catalog) {
  const names = new Map();
  for (const product of catalog.products || []) {
    if (!product.repo) continue;
    const match = REPO_URL.exec(product.repo);
    if (!match) throw Error(`catalog ${product.id}: repo must be https://github.com/ssamssae/<name> (got ${product.repo})`);
    names.set(match[1].toLowerCase(), product.id);
  }
  return names;
}

export function checkPublicRepos({ repos, catalog, ignore }) {
  if (!Array.isArray(repos) || repos.some(r => typeof r?.name !== 'string')) throw Error('repo list must be a JSON array of {"name": ...}');
  const covered = catalogRepos(catalog);
  const ignored = new Map();
  for (const entry of ignore.ignore || []) {
    if (typeof entry?.name !== 'string' || !entry.reason?.trim()) throw Error(`ignore entry needs name and reason: ${JSON.stringify(entry)}`);
    ignored.set(entry.name.toLowerCase(), entry.reason);
  }
  const names = repos.map(r => r.name);
  const lower = new Set(names.map(n => n.toLowerCase()));
  return {
    missing: names.filter(n => !covered.has(n.toLowerCase()) && !ignored.has(n.toLowerCase())).sort(),
    both: names.filter(n => covered.has(n.toLowerCase()) && ignored.has(n.toLowerCase())).sort(),
    staleIgnore: [...ignored.keys()].filter(n => !lower.has(n)).sort(),
    covered: names.filter(n => covered.has(n.toLowerCase())).length,
    ignored: names.filter(n => !covered.has(n.toLowerCase()) && ignored.has(n.toLowerCase())).length,
  };
}

function main(argv) {
  const args = [...argv];
  const take = flag => { const i = args.indexOf(flag); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const catalogPath = take('--catalog') || DEFAULT_CATALOG;
  const ignorePath = take('--ignore') || DEFAULT_IGNORE;
  const input = args[0] && args[0] !== '-' ? args[0] : 0; // 0 = stdin
  let result;
  try {
    const repos = JSON.parse(fs.readFileSync(input, 'utf8'));
    result = checkPublicRepos({
      repos,
      catalog: JSON.parse(fs.readFileSync(catalogPath, 'utf8')),
      ignore: JSON.parse(fs.readFileSync(ignorePath, 'utf8')),
    });
  } catch (error) {
    console.error(`check-catalog-public-repos: ${error.message}`);
    return 2;
  }
  for (const name of result.both) console.error(`note: ${name} is in the catalog and the ignore list — remove it from the ignore list`);
  for (const name of result.staleIgnore) console.error(`note: ignore entry ${name} is not a public repo any more`);
  if (result.missing.length) {
    console.error(`public repos missing from catalog.json (add a product with "repo", or list it with a reason in scripts/catalog-public-repos-ignore.json):`);
    for (const name of result.missing) console.log(name);
    return 1;
  }
  console.log(`Public repos covered: ${result.covered} in catalog, ${result.ignored} ignored with a reason, 0 missing`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
