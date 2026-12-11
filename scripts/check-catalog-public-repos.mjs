// T-261130-005: 공개 저장소가 공용 제품 목록(catalog.json)에서 빠지지 않게 하는 검사.
// 대종님 11/30 「LED 끄는 거 그 프로그램은 왜 안 보이던데」 — 공개해 둔 완성품(led-switch·mac-hands·windows-hands·live-subtitle)이
// 홈 「만든 것」에 없었다. 공개 저장소마다 catalog 항목의 repo 칸에 있거나, 무시 목록에 이유와 함께 있어야 한다.
//
// 쓰는 법(이 스크립트는 네트워크를 부르지 않는다 — 목록은 gh 로 따로 받아 넘긴다):
//   gh repo list ssamssae --visibility public --limit 200 --json name | npm run --silent verify:catalog-public-repos
//   node scripts/check-catalog-public-repos.mjs repos.json [--catalog <catalog.json>] [--ignore <ignore.json>]
//   node scripts/check-catalog-public-repos.mjs --json repos.json [--catalog <catalog.json>]
// 플래그 없음: 종료 0 = 모두 덮임 · 1 = 빠진 저장소 있음(이름을 한 줄씩) · 2 = 입력 오류.
// --json: catalog 대조에 더해 /now/ 빠짐과 빈 링크를 stdout JSON 한 개로 낸다.
//   /now/ 「하는 중」 + 「접은 것」 줄 = 같은 catalog 에서 src/lib/catalog.mjs nowItems()·nowDropped() 가 고른 줄(T-261208-062 — 전에는 src/data/now.ts 글을 읽었다).
//   키 = missingCatalog, missingNow, emptyHref, staleNowEmptyHref, ok.
//   종료 0 = 네 배열이 모두 빔 · 1 = 하나라도 있음 · 2 = 입력 오류.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nowDropped as catalogNowDropped, nowItems as catalogNowItems } from '../src/lib/catalog.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const DEFAULT_CATALOG = `${ROOT}public/brand/products/catalog.json`;
export const DEFAULT_IGNORE = `${ROOT}scripts/catalog-public-repos-ignore.json`;
const REPO_URL = /^https:\/\/github\.com\/ssamssae\/([A-Za-z0-9_.-]+)\/?$/;
const LIVE_STATUS = ['운영 중', '공개', '판매 중'];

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

function reasonEntries(entries, label) {
  const out = [];
  for (const entry of entries || []) {
    if (typeof entry?.name !== 'string' || typeof entry.reason !== 'string' || !entry.reason.trim()) {
      throw Error(`${label} entry needs name and reason: ${JSON.stringify(entry)}`);
    }
    out.push(entry);
  }
  return out;
}

function repoNameFromHref(href) {
  const match = REPO_URL.exec(href || '');
  return match ? match[1].toLowerCase() : '';
}

function catalogNamesByRepo(catalog) {
  const names = new Map();
  for (const product of catalog.products || []) {
    if (!product.repo) continue;
    const match = REPO_URL.exec(product.repo);
    if (!match) throw Error(`catalog ${product.id}: repo must be https://github.com/ssamssae/<name> (got ${product.repo})`);
    const key = match[1].toLowerCase();
    const list = names.get(key) || [];
    if (typeof product.name === 'string' && product.name) list.push(product.name);
    if (typeof product.id === 'string' && product.id) list.push(product.id);
    names.set(key, list);
  }
  return names;
}

// /now/ 「하는 중」 칸 = catalog 에서 nowItems() 가 고른 줄을 편 목록({name, line, status, href}). 줄이 없으면 입력 오류다.
export function nowItems(catalog) {
  return catalogNowItems(catalog?.products || []);
}

function nowNameParts(name) {
  return name.split(' · ').map(part => part.trim()).filter(Boolean);
}

export function checkNowRepos({ repos, catalog, ignore, items, dropped }) {
  if (!Array.isArray(repos) || repos.some(repo => typeof repo?.name !== 'string')) throw Error('repo list must be a JSON array of {"name": ...}');
  const skipped = new Set(reasonEntries(ignore.ignore, 'ignore').map(entry => entry.name.toLowerCase()));
  const waived = new Set(reasonEntries(ignore.nowIgnore, 'nowIgnore').map(entry => entry.name.toLowerCase()));
  const folded = Array.isArray(dropped) ? dropped : catalogNowDropped(catalog?.products || []);
  const byHref = new Set(items.map(item => repoNameFromHref(item.href)).filter(Boolean));
  const byName = new Set(items.flatMap(item => nowNameParts(item.name)));
  for (const row of folded) {
    if (typeof row?.name === 'string') for (const part of nowNameParts(row.name)) byName.add(part);
    if (typeof row?.id === 'string' && row.id) byName.add(row.id);
  }
  const catalogNames = catalogNamesByRepo(catalog);
  const missingNow = repos.filter(repo => {
    const key = repo.name.toLowerCase();
    if (skipped.has(key) || byHref.has(key) || waived.has(key)) return false;
    return !(catalogNames.get(key) || []).some(name => byName.has(name));
  }).map(repo => repo.name);
  missingNow.sort();
  return { missingNow };
}

export function checkNowEmptyHref({ items, ignore }) {
  const exempt = reasonEntries(ignore.nowEmptyHref, 'nowEmptyHref');
  const exemptNames = new Set(exempt.map(entry => entry.name));
  const emptyHref = items
    .filter(item => LIVE_STATUS.some(token => item.status.includes(token)) && item.href.trim() === '')
    .filter(item => !exemptNames.has(item.name))
    .map(item => item.name);
  const staleNowEmptyHref = exempt.filter(entry => {
    const matches = items.filter(item => item.name === entry.name);
    return matches.length === 0 || matches.some(item => item.href.trim() !== '');
  }).map(entry => entry.name);
  return { emptyHref, staleNowEmptyHref };
}

function main(argv) {
  const args = [...argv];
  const take = flag => { const i = args.indexOf(flag); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const has = flag => { const i = args.indexOf(flag); if (i < 0) return false; args.splice(i, 1); return true; };
  const catalogPath = take('--catalog') || DEFAULT_CATALOG;
  const ignorePath = take('--ignore') || DEFAULT_IGNORE;
  if (args.includes('--now')) { console.error('check-catalog-public-repos: --now is gone — the /now/ list is read from the catalog live rows (T-261208-062)'); return 2; }
  const json = has('--json');
  const input = args[0] && args[0] !== '-' ? args[0] : 0; // 0 = stdin
  let result;
  let report;
  try {
    const repos = JSON.parse(fs.readFileSync(input, 'utf8'));
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    const ignore = JSON.parse(fs.readFileSync(ignorePath, 'utf8'));
    result = checkPublicRepos({ repos, catalog, ignore });
    if (json) {
      const items = nowItems(catalog);
      const dropped = catalogNowDropped(catalog.products || []);
      const nowRepos = checkNowRepos({ repos, catalog, ignore, items, dropped });
      const empty = checkNowEmptyHref({ items, ignore });
      report = {
        missingCatalog: result.missing,
        missingNow: nowRepos.missingNow,
        emptyHref: empty.emptyHref,
        staleNowEmptyHref: empty.staleNowEmptyHref,
        ok: result.missing.length === 0 && nowRepos.missingNow.length === 0 && empty.emptyHref.length === 0 && empty.staleNowEmptyHref.length === 0,
      };
    }
  } catch (error) {
    console.error(`check-catalog-public-repos: ${error.message}`);
    return 2;
  }
  for (const name of result.both) console.error(`note: ${name} is in the catalog and the ignore list — remove it from the ignore list`);
  for (const name of result.staleIgnore) console.error(`note: ignore entry ${name} is not a public repo any more`);
  if (json) {
    console.log(JSON.stringify(report));
    return report.ok ? 0 : 1;
  }
  if (result.missing.length) {
    console.error(`public repos missing from catalog.json (add a product with "repo", or list it with a reason in scripts/catalog-public-repos-ignore.json):`);
    for (const name of result.missing) console.log(name);
    return 1;
  }
  console.log(`Public repos covered: ${result.covered} in catalog, ${result.ignored} ignored with a reason, 0 missing`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
