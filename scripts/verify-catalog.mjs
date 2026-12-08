// T-261208-062 U1: 회사 제품 정본(public/brand/products/catalog.json) 칸 검사 — 빌드 첫 단계.
// 막는 것: 필수 칸 누락 · id·이름·스토어 id·토스 주소·저장소 겹침 · 운영 중인데 대표 링크 없음 · 빈 링크·https 아닌 링크 ·
//          show 자리 순서 겹침 · /now/ 목록(src/data/now.ts nowActive)이 catalog 와 어긋남.
// 쓰는 법:
//   node scripts/verify-catalog.mjs                      정본 + now.ts 검사
//   node scripts/verify-catalog.mjs --write              now.ts 의 nowActive 블록을 catalog 에서 다시 쓴다
//   node scripts/verify-catalog.mjs --catalog <json>     다른 파일(시험 픽스처)만 검사(now.ts 는 --now 를 줄 때만)
// 종료 0 = 통과 · 1 = 어긋남(한 줄씩) · 2 = 입력 오류.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hasValidProductException } from './site-release/contract.mjs';
import { NOW_GROUPS, renderNowActive, replaceNowBlock } from '../src/lib/catalog.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const DEFAULT_CATALOG = `${ROOT}public/brand/products/catalog.json`;
export const DEFAULT_NOW = `${ROOT}src/data/now.ts`;

export const KINDS = ['toss', 'app', 'web', 'tool', 'content', 'book', 'service'];
export const STATUSES = ['live', 'review', 'retired'];
export const PLATFORMS = ['ios', 'android', 'toss', 'web', 'mac', 'windows', 'linux', 'chrome', 'line', 'youtube', 'blog', 'pdf', 'ebook'];
export const LINK_KEYS = ['toss', 'appStoreId', 'playPackage', 'web', 'page', 'support', 'privacy', 'iosPrivacy', 'release', 'guide', 'store', 'pdf', 'legacyWeb'];
export const SURFACES = ['home.miniapps', 'home.apps', 'home.webTools', 'home.bridges', 'home.books', 'now'];
const ID = /^[a-z0-9][a-z0-9-]*$/;
const APP_STORE_ID = /^\d{6,12}$/;
const PLAY_PACKAGE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i;
const TOSS = /^https:\/\/tossminiapp\.com\/d\/[a-z0-9-]+$/;
const REPO = /^https:\/\/github\.com\/ssamssae\/[A-Za-z0-9_.-]+$/;
const HTTPS = /^https:\/\/[^\s/]+\.[^\s]+$/;
const ROOTED = /^\/(?!\/)\S*$/;
const text = (v) => typeof v === 'string' && v.trim() !== '' && v === v.trim();
const link = (v) => text(v) && (HTTPS.test(v) || ROOTED.test(v));

export function linkOf(p, key) {
  return key === 'repo' ? p.repo : p.links?.[key];
}

export function validateCatalog(catalog) {
  const errors = [];
  if (catalog?.schema !== 1) errors.push('schema must stay 1 (the workshop rejects other values)');
  if (!Array.isArray(catalog?.products) || catalog.products.length === 0) return [...errors, 'products must be a non-empty array'];
  const seen = { id: new Map(), name: new Map(), appStoreId: new Map(), playPackage: new Map(), toss: new Map(), repo: new Map(), web: new Map() };
  const claim = (kind, value, id) => {
    if (value === undefined) return;
    const key = typeof value === 'string' ? value.toLowerCase() : value;
    if (seen[kind].has(key)) errors.push(`${id}: duplicate ${kind} ${value} (also ${seen[kind].get(key)})`);
    else seen[kind].set(key, id);
  };
  const ids = new Set(catalog.products.map((p) => p?.id));
  const surfaceOrders = new Map();

  for (const [index, p] of catalog.products.entries()) {
    const id = text(p?.id) ? p.id : `#${index}`;
    const need = (field, ok) => { if (!ok) errors.push(`${id}: missing or invalid ${field}`); };
    need('id', text(p?.id) && ID.test(p.id));
    need('name', text(p?.name));
    need('kind', KINDS.includes(p?.kind));
    need('status', STATUSES.includes(p?.status));
    need('order', Number.isInteger(p?.order) && p.order >= 0);
    need('oneLine', text(p?.oneLine));
    need('links', p?.links && typeof p.links === 'object' && !Array.isArray(p.links));
    if (!p || typeof p !== 'object') continue;
    if (p.hidden !== undefined && typeof p.hidden !== 'boolean') errors.push(`${id}: hidden must be true or false`);
    if (p.featured !== undefined && typeof p.featured !== 'boolean') errors.push(`${id}: featured must be true or false`);
    if (p.status === 'retired') need('retiredReason (retired)', text(p.retiredReason));
    for (const field of ['statusNote', 'price', 'account']) if (p[field] !== undefined && !text(p[field])) errors.push(`${id}: empty ${field}`);
    if (p.platforms !== undefined && (!Array.isArray(p.platforms) || !p.platforms.length || p.platforms.some((x) => !PLATFORMS.includes(x)))) errors.push(`${id}: platforms must be a non-empty list of ${PLATFORMS.join('|')}`);
    if (!(p.icon || hasValidProductException(p))) errors.push(`${id}: needs an approved icon or an exception reason`);
    if (p.repo !== undefined && !REPO.test(p.repo || '')) errors.push(`${id}: repo must be https://github.com/ssamssae/<name>`);

    const links = p.links && typeof p.links === 'object' ? p.links : {};
    for (const [key, value] of Object.entries(links)) {
      if (!LINK_KEYS.includes(key)) { errors.push(`${id}: unknown link ${key}`); continue; }
      if (!text(value)) { errors.push(`${id}: empty link ${key}`); continue; }
      if (key === 'appStoreId' ? !APP_STORE_ID.test(value) : key === 'playPackage' ? !PLAY_PACKAGE.test(value) : key === 'toss' ? !TOSS.test(value) : !link(value)) {
        errors.push(`${id}: link ${key} is not a valid ${key === 'appStoreId' ? 'App Store id' : key === 'playPackage' ? 'package name' : key === 'toss' ? 'tossminiapp.com/d/ address' : 'https:// or /path link'}: ${value}`);
      }
    }
    for (const [i, guide] of (p.guides || []).entries()) if (!text(guide?.name) || !HTTPS.test(guide?.href || '')) errors.push(`${id}: guide #${i + 1} needs name and https href`);

    if (p.status === 'live' || p.status === 'review') {
      if (!text(p.primary)) errors.push(`${id}: ${p.status} product needs a primary link`);
      else if (p.primary !== 'repo' && !LINK_KEYS.includes(p.primary)) errors.push(`${id}: unknown primary link ${p.primary}`);
      else if (!text(linkOf(p, p.primary))) errors.push(`${id}: ${p.status} product has an empty primary link (${p.primary})`);
    }

    claim('id', p.id, id);
    for (const name of [p.name, ...(p.aliases || [])]) claim('name', name, id);
    claim('appStoreId', links.appStoreId, id);
    claim('playPackage', links.playPackage, id);
    claim('toss', links.toss, id);
    claim('repo', p.repo, id);
    claim('web', links.web, id);

    if (p.show === undefined) continue;
    if (!p.show || typeof p.show !== 'object' || Array.isArray(p.show)) { errors.push(`${id}: show must be an object`); continue; }
    for (const [surface, place] of Object.entries(p.show)) {
      if (!SURFACES.includes(surface)) { errors.push(`${id}: unknown show surface ${surface}`); continue; }
      if (!place || typeof place !== 'object') { errors.push(`${id}: show.${surface} must be an object`); continue; }
      if (place.row !== undefined) {
        const lead = catalog.products.find((q) => q?.id === place.row);
        if (surface !== 'now' || !ids.has(place.row) || !lead?.show?.now?.group) errors.push(`${id}: show.${surface}.row must name a product with its own show.now row`);
        continue;
      }
      if (!Number.isInteger(place.order)) { errors.push(`${id}: show.${surface}.order missing`); continue; }
      const orderKey = surface === 'now' ? `now.${place.group}` : surface;
      const taken = surfaceOrders.get(orderKey) || new Map();
      if (taken.has(place.order)) errors.push(`${id}: show.${surface} order ${place.order} also used by ${taken.get(place.order)}`);
      taken.set(place.order, id); surfaceOrders.set(orderKey, taken);
      for (const field of ['name', 'line', 'status']) if (place[field] !== undefined && !text(place[field])) errors.push(`${id}: empty show.${surface}.${field}`);
      if (surface === 'now') {
        if (!NOW_GROUPS.some((g) => g.key === place.group)) errors.push(`${id}: show.now.group must be ${NOW_GROUPS.map((g) => g.key).join('|')}`);
        if (!text(place.status)) errors.push(`${id}: show.now.status missing`);
        if (!text(place.href)) errors.push(`${id}: empty link show.now.href`);
        else if (!HTTPS.test(place.href)) errors.push(`${id}: show.now.href must be https: ${place.href}`);
      }
      if (surface === 'home.miniapps' && !links.toss) errors.push(`${id}: home.miniapps needs links.toss`);
      if (surface === 'home.apps' && !links.appStoreId && !links.playPackage) errors.push(`${id}: home.apps needs a store link`);
      if (surface === 'home.webTools' && !links.web) errors.push(`${id}: home.webTools needs links.web`);
      if (surface === 'home.bridges' && (!p.repo || !links.release)) errors.push(`${id}: home.bridges needs repo and links.release`);
      if (surface === 'home.books' && (!links.pdf || !Number.isInteger(p.pages))) errors.push(`${id}: home.books needs links.pdf and pages`);
    }
  }
  return errors;
}

// /now/ 숫자 산식(U3 가 화면에 쓴다): 운영 중 = status live 이고 숨김 아님 · 토스 미니앱 = 그중 links.toss · 스토어 앱 = 그중 스토어 id 나 패키지.
export function counts(catalog) {
  const live = catalog.products.filter((p) => p.status === 'live' && !p.hidden);
  return {
    live: live.length,
    toss: live.filter((p) => p.links?.toss).length,
    store: live.filter((p) => p.links?.appStoreId || p.links?.playPackage).length,
  };
}

export function summary(catalog) {
  const count = (f) => catalog.products.filter(f).length;
  const c = counts(catalog);
  return `${catalog.products.length} products (live ${count((p) => p.status === 'live')} · review ${count((p) => p.status === 'review')} · retired ${count((p) => p.status === 'retired')} · hidden ${count((p) => p.hidden)}) · shown live ${c.live} (toss ${c.toss} · store apps ${c.store})`;
}

function main(argv) {
  const args = [...argv];
  const take = (flag) => { const i = args.indexOf(flag); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const write = args.includes('--write');
  const catalogArg = take('--catalog');
  const nowPath = take('--now') ?? (catalogArg ? undefined : DEFAULT_NOW);
  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(catalogArg || DEFAULT_CATALOG, 'utf8'));
  } catch (error) {
    console.error(`verify-catalog: ${error.message}`);
    return 2;
  }
  const errors = validateCatalog(catalog);
  if (!errors.length && nowPath) {
    const source = fs.readFileSync(nowPath, 'utf8');
    const expected = replaceNowBlock(source, renderNowActive(catalog.products));
    if (write && expected !== source) { fs.writeFileSync(nowPath, expected); console.log(`wrote ${nowPath}`); }
    else if (expected !== source) errors.push(`${nowPath}: nowActive differs from catalog show.now — run node scripts/verify-catalog.mjs --write`);
  }
  if (errors.length) {
    console.error('catalog check failed:');
    for (const error of errors) console.error(`  ${error}`);
    return 1;
  }
  console.log(`Catalog checks passed: ${summary(catalog)}${nowPath ? ' · now.ts in sync' : ''}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
