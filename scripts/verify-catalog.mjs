// T-261208-062 U1: 회사 제품 정본(public/brand/products/catalog.json) 칸 검사 — 빌드 첫 단계.
// 막는 것: 필수 칸 누락 · id·이름·스토어 id·토스 주소·저장소 겹침 · 운영 중인데 대표 링크 없음 · 빈 링크·https 아닌 링크 ·
//          대표 순위(featured) 겹침 · 접은 것의 때(retiredAt)·까닭 누락 · 걷어낸 show.* 칸이 다시 생김(U3).
// 쓰는 법:
//   node scripts/verify-catalog.mjs                      정본 검사
//   node scripts/verify-catalog.mjs --catalog <json>     다른 파일(시험 픽스처) 검사
// 종료 0 = 통과 · 1 = 어긋남(한 줄씩) · 2 = 입력 오류.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hasValidProductException } from './site-release/contract.mjs';
import { counts as countsOf } from '../src/lib/catalog.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const DEFAULT_CATALOG = `${ROOT}public/brand/products/catalog.json`;

export const KINDS = ['toss', 'app', 'web', 'tool', 'content', 'book', 'service'];
export const STATUSES = ['live', 'review', 'retired'];
export const PLATFORMS = ['ios', 'android', 'toss', 'web', 'mac', 'windows', 'wsl', 'linux', 'chrome', 'line', 'youtube', 'blog', 'pdf', 'ebook'];
export const LINK_KEYS = ['toss', 'appStoreId', 'playPackage', 'web', 'page', 'support', 'privacy', 'iosPrivacy', 'release', 'guide', 'store', 'pdf', 'legacyWeb', 'pickle'];
const ID = /^[a-z0-9][a-z0-9-]*$/;
const APP_STORE_ID = /^\d{6,12}$/;
const PLAY_PACKAGE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i;
const TOSS = /^https:\/\/tossminiapp\.com\/d\/[a-z0-9-]+$/;
const PICKLE = /^https:\/\/pickle\.com\/s\/[A-Za-z0-9_-]+$/;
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
  const featuredRanks = new Map();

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
    // featured = 홈 첫 화면 대표 순위(1·2·3 …). 순위는 겹치지 않는다.
    if (p.featured !== undefined) {
      if (!Number.isInteger(p.featured) || p.featured < 1) errors.push(`${id}: featured must be a rank 1, 2, 3 …`);
      else if (featuredRanks.has(p.featured)) errors.push(`${id}: featured rank ${p.featured} also used by ${featuredRanks.get(p.featured)}`);
      else featuredRanks.set(p.featured, id);
      // T-261221-110: 준비 중(review)도 홈 대표가 될 수 있다. 접은 것(retired)은 그대로 막는다.
      if (p.status !== 'live' && p.status !== 'review') errors.push(`${id}: only a live or review product can be featured`);
    }
    if (p.status === 'retired') {
      need('retiredReason (retired)', text(p.retiredReason));
      need('retiredAt (retired, YYYY-MM)', /^\d{4}-(0[1-9]|1[0-2])$/.test(p.retiredAt || ''));
    } else if (p.retiredAt !== undefined) errors.push(`${id}: retiredAt is only for retired products`);
    for (const field of ['statusNote', 'price', 'account']) if (p[field] !== undefined && !text(p[field])) errors.push(`${id}: empty ${field}`);
    if (p.platforms !== undefined && (!Array.isArray(p.platforms) || !p.platforms.length || p.platforms.some((x) => !PLATFORMS.includes(x)))) errors.push(`${id}: platforms must be a non-empty list of ${PLATFORMS.join('|')}`);
    if (!(p.icon || hasValidProductException(p))) errors.push(`${id}: needs an approved icon or an exception reason`);
    if (p.repo !== undefined && !REPO.test(p.repo || '')) errors.push(`${id}: repo must be https://github.com/ssamssae/<name>`);

    const links = p.links && typeof p.links === 'object' ? p.links : {};
    for (const [key, value] of Object.entries(links)) {
      if (!LINK_KEYS.includes(key)) { errors.push(`${id}: unknown link ${key}`); continue; }
      if (!text(value)) { errors.push(`${id}: empty link ${key}`); continue; }
      if (key === 'appStoreId' ? !APP_STORE_ID.test(value) : key === 'playPackage' ? !PLAY_PACKAGE.test(value) : key === 'toss' ? !TOSS.test(value) : key === 'pickle' ? !PICKLE.test(value) : !link(value)) {
        errors.push(`${id}: link ${key} is not a valid ${key === 'appStoreId' ? 'App Store id' : key === 'playPackage' ? 'package name' : key === 'toss' ? 'tossminiapp.com/d/ address' : key === 'pickle' ? 'pickle.com/s/ address' : 'https:// or /path link'}: ${value}`);
      }
    }
    for (const [i, guide] of (p.guides || []).entries()) if (!text(guide?.name) || !link(guide?.href)) errors.push(`${id}: guide #${i + 1} needs name and an https:// or /path href`);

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

    // T-261208-062 U3: 옛 화면 글 보존 칸 show.* 는 걷어냈다 — 쪽은 kind·status·order·featured·links 를 읽는다.
    if (p.show !== undefined) errors.push(`${id}: show.* is retired — pages read kind, status, order, featured and links (T-261208-062 U3)`);
  }
  return errors;
}

// 홈·/now/ 숫자 산식 = src/lib/catalog.mjs counts(운영 중 = status live 이고 숨김 아님 · 토스 미니앱 · 스토어 앱 · 접은 것).
export const counts = (catalog) => countsOf(catalog.products);

export function summary(catalog) {
  const count = (f) => catalog.products.filter(f).length;
  const c = counts(catalog);
  return `${catalog.products.length} products (live ${count((p) => p.status === 'live')} · review ${count((p) => p.status === 'review')} · retired ${count((p) => p.status === 'retired')} · hidden ${count((p) => p.hidden)}) · shown live ${c.live} (toss ${c.toss} · store apps ${c.store})`;
}

function main(argv) {
  const args = [...argv];
  const take = (flag) => { const i = args.indexOf(flag); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const catalogArg = take('--catalog');
  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(catalogArg || DEFAULT_CATALOG, 'utf8'));
  } catch (error) {
    console.error(`verify-catalog: ${error.message}`);
    return 2;
  }
  const errors = validateCatalog(catalog);
  if (errors.length) {
    console.error('catalog check failed:');
    for (const error of errors) console.error(`  ${error}`);
    return 1;
  }
  console.log(`Catalog checks passed: ${summary(catalog)}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
