// T-261208-062: 회사 제품 정본(public/brand/products/catalog.json)을 읽는 한 곳.
// 홈(대표 3개·숫자 3개)·/products/(묶음 6개)·/now/(하는 중·접은 것·숫자)·앱 지원 쪽(/apps/·/support-*)이 같은 줄을 읽는다.
// U3 에서 옛 show.* 칸(옛 화면 글 보존용)을 걷어냈다 — 이제 묶음·순서·링크는 kind·status·order·featured·links 에서 나온다.
import catalog from '../../public/brand/products/catalog.json' with { type: 'json' };

export { catalog };
export const products = catalog.products;
export const ORIGIN = 'https://kangdaejong.com';

const isStore = (p) => Boolean(p.links?.appStoreId || p.links?.playPackage);
const shown = (p) => p.status !== 'retired' && !p.hidden;
// T-261222-098: 휴대폰 앱이면서 웹에서도 열리는 제품(테란).
const webApp = (p) => p.kind === 'app' && Boolean(p.links?.web);

// T-261222-102: 대종님 「제품쪽이 좀 깔끔해졌으면 … 내가 테란을 만든거야 슬롭 정리하려고」·「나머지는 … 잡탕 모음으로 몰아서」.
//   크게 보이는 것은 MAIN 넷 + 브릿지 한 묶음뿐이다. 나머지 운영 중 제품은 모두 「잡탕 모음」 한 칸에 작은 로고로 모은다.
//   새 제품은 저절로 잡탕 모음에 들어간다. 크게 올리려면 MAIN 에 id 를 적는다. 한 제품은 한 묶음에만 나온다.
export const MAIN = ['terran', 'ipta', 'tojeong', 'cheotireum'];
// T-261226-166: 대종님 12/26 「라인 이모티콘도 따로 목록으로 빼서 …」·「쉼표클럽도 따로 목록으로 빼줘」 — 잡탕 모음에서 빼고 자기 쪽(/shimpyo/·/line/)을 둔다.
export const OWN_LISTS = ['shimpyo', 'shimi-sticker'];
// T-261226-180: 전자책도 자기 목록(/books/)을 둔다 — 대종님 12/26 「전자책 누르면 전체목록 나오게 구성해줘」. 새 책은 저절로 거기에 들어간다.
export const isBook = (p) => p.kind === 'book';
export const isBridge = (p) => p.id.startsWith('bridge-');
export const BRIDGE = { name: '브릿지', line: '폰의 텔레그램·슬랙·디스코드에서 내 컴퓨터의 AI와 이야기해요.', href: '/bridge/', icon: '/product-3d/icon-bridge.webp', icon2x: '/product-3d/icon-bridge@2x.webp' };
export const GROUPS = [
  { key: 'main', title: '대표 제품', lead: '로고를 누르면 바로 열려요.', match: (p) => shown(p) && MAIN.includes(p.id) },
  { key: 'bridges', title: '브릿지', lead: BRIDGE.line, match: (p) => shown(p) && isBridge(p) },
  { key: 'books', title: '전자책', lead: '서점에서 파는 책과 무료 책이에요.', match: (p) => shown(p) && isBook(p) },
  { key: 'lists', title: '노래와 이모티콘', lead: '전체 목록을 따로 모아 두었어요.', match: (p) => shown(p) && OWN_LISTS.includes(p.id) },
  { key: 'misc', title: '잡탕 모음', lead: '작게 만들어 본 것들을 한데 모았어요.', match: (p) => shown(p) && p.kind in KIND_RANK && !MAIN.includes(p.id) && !OWN_LISTS.includes(p.id) && !isBridge(p) && !isBook(p) },
  { key: 'retired', title: '접은 것', lead: '반응이 없거나 정책에 걸려 접은 것들이에요.', match: (p) => p.status === 'retired' },
];

const KIND_RANK = { toss: 0, service: 1, app: 2, web: 3, tool: 4, book: 5, content: 6 };
const STATUS_RANK = { live: 0, review: 1, retired: 2 };
export const byOrder = (a, b) => (STATUS_RANK[a.status] - STATUS_RANK[b.status]) || (KIND_RANK[a.kind] - KIND_RANK[b.kind]) || (a.order - b.order) || a.name.localeCompare(b.name, 'ko');
const byRetired = (a, b) => a.retiredAt.localeCompare(b.retiredAt) || (a.order - b.order);

export function product(id, list = products) {
  const item = list.find((p) => p.id === id);
  if (!item) throw Error(`Unregistered product: ${id}`);
  return item;
}

export function groupItems(key, list = products) {
  const group = GROUPS.find((g) => g.key === key);
  if (!group) throw Error(`Unknown product group: ${key}`);
  const items = list.filter(group.match);
  const fixed = { main: MAIN, lists: OWN_LISTS }[key];
  return items.sort(key === 'retired' ? byRetired : fixed ? (a, b) => fixed.indexOf(a.id) - fixed.indexOf(b.id) : byOrder);
}

export const groups = (list = products) => GROUPS.map((g) => ({ ...g, items: groupItems(g.key, list) }));

// 무료 책 = PDF 로 바로 읽는 책. 파는 책의 표지·값·서점은 src/data/new-books.mjs.
export const freeBooks = (list = products) => groupItems('books', list).filter((p) => p.links?.pdf);

// 홈 로고 선반 = 잡탕 모음 가운데 운영 중인 것(T-261222-098·102). 로고 하나가 대표 주소(primary)로 가는 단추다.
export const shelf = (list = products) => groupItems('misc', list).filter((p) => p.status === 'live');
// 선반의 짧은 이름: 브릿지는 폰 폭에서 「… Bridge」가 잘려 뗀다(전체 이름은 aria-label).
export const shelfName = (p) => p.name.replace(/ Bridge$/, '');
export const shelfHref = (p) => (p.primary === 'web' && /^https:\/\/[a-z0-9-]+\.kangdaejong\.com\//.test(p.links.web) ? withSrc(p.links.web, 'kdj-shelf') : hrefOf(p, p.primary));

// /now/ 「하는 중」 로고 — 우리 웹이면 선반(kdj-shelf)처럼 어디서 왔는지 센다. 목록(nowItems)의 주소는 정본 그대로 둔다. (T-261223-077)
export const nowHref = (item) => (/^https:\/\/[a-z0-9-]+\.kangdaejong\.com\//.test(item.href) ? withSrc(item.href, 'kdj-now') : item.href);

// 숫자 산식(홈·/now/): 운영 중 = status live 이고 숨김 아님 · 토스 미니앱 = 그중 links.toss · 스토어 앱 = 그중 스토어 id 나 패키지 · 접은 것 = status retired.
export function counts(list = products) {
  const live = list.filter((p) => p.status === 'live' && !p.hidden);
  return {
    live: live.length,
    toss: live.filter((p) => p.links?.toss).length,
    store: live.filter(isStore).length,
    retired: list.filter((p) => p.status === 'retired').length,
  };
}

// 유입을 세는 src 꼬리표를 붙인다(정본 주소에는 붙이지 않는다).
export function withSrc(url, src) {
  const u = new URL(url, ORIGIN);
  u.searchParams.set('src', src);
  return u.href;
}

// T-261117-097: 홈페이지에서 들어온 설치를 App Store Connect 에서 세는 캠페인 표식(pt·ct·mt) — src/lib/app-store-link.mjs 와 같은 값.
export const appStoreHref = (id) => `https://apps.apple.com/kr/app/id${id}?pt=128771490&ct=homepage&mt=8`;
export const playHref = (pkg) => `https://play.google.com/store/apps/details?id=${pkg}`;
const absolute = (href) => (href.startsWith('/') ? ORIGIN + href : href);

// 한 링크 칸을 사람이 누르는 주소로 바꾼다(스토어 id·패키지 → 스토어 주소, /경로 → 같은 사이트 경로).
export function hrefOf(p, key) {
  if (key === 'repo') return p.repo;
  const value = p.links?.[key];
  if (!value) return undefined;
  if (key === 'appStoreId') return appStoreHref(value);
  if (key === 'playPackage') return playHref(value);
  return value;
}

// /now/ 「하는 중」 줄과 공개 저장소 검사(scripts/check-catalog-public-repos.mjs)가 쓰는 대표 주소 — 늘 https:// 로 낸다. 없으면 빈 글.
export const publicHref = (p) => (p.primary && hrefOf(p, p.primary) ? absolute(hrefOf(p, p.primary)) : '');

// 운영 상태 글: 공개 도구·무료 콘텐츠는 「공개」, 심사·출간 준비는 「준비 중」, 나머지 운영 중은 「운영 중」.
export function statusLabel(p) {
  if (p.status === 'retired') return '접음';
  if (p.status === 'review') return '준비 중';
  return p.kind === 'tool' || p.kind === 'content' || p.kind === 'book' ? '공개' : '운영 중';
}

const PLATFORM = { ios: 'iPhone', android: 'Android', toss: '토스', web: '웹', mac: 'Mac', windows: 'Windows', wsl: 'Windows(WSL)', linux: 'Linux', chrome: '크롬 확장', line: '라인', youtube: '유튜브', blog: '블로그', pdf: 'PDF', ebook: '전자책' };
// 스토어 한쪽만 나온 앱(듬뿍)은 나온 쪽 기기만 적는다. 다른 쪽은 정본에 주소가 생기면 저절로 붙는다.
const isOut = (p, x) => !(webApp(p) && isStore(p)) || !((x === 'ios' && !p.links.appStoreId) || (x === 'android' && !p.links.playPackage));
export const platformLabel = (p) => (p.platforms || []).filter((x) => isOut(p, x)).map((x) => PLATFORM[x]).join(' · ');

// 제품 하나의 단추. 첫 단추가 로고에 걸린다. web 주소에는 src 꼬리표를 붙여 유입을 센다.
const withSrcOnce = (href) => (href.startsWith('https://') && !new URL(href).searchParams.has('src') ? withSrc(href, 'kdj-guides') : href);
export function actionsFor(p, { src = 'kdj-products' } = {}) {
  const out = [];
  const add = (key, label, extra = {}) => { const href = hrefOf(p, key); if (href && !out.some((a) => a.href === href)) out.push({ key, label, href, label2: `${p.name} ${label}`, ...extra }); };
  if (p.kind === 'toss') add('toss', '토스에서 열기');
  if (p.links?.web && (p.kind === 'service' || p.kind === 'web' || p.kind === 'content' || webApp(p))) {
    const label = p.kind === 'content' ? '보러 가기' : '웹에서 열기';
    out.push({ key: 'web', label, label2: `${p.name} ${label}`, href: p.links.web.startsWith('/') ? p.links.web : withSrc(p.links.web, src) });
  }
  if (p.kind === 'tool') {
    if (p.links?.store) add('store', '크롬 웹스토어에서 받기');
    if (p.links?.page) add('page', '알아보기');
    if (p.links?.guide) add('guide', '설치 안내');
    else if (BRIDGE_GUIDES.has(p.id)) out.push({ key: 'guide', label: '설치 안내', label2: `${p.name} 설치 안내`, href: `/product/${p.repo.split('/').pop()}/` });
    add('release', '받기');
    if (!p.links?.release && !p.links?.store) add('repo', 'GitHub에서 보기');
  }
  if (p.kind === 'book') { add('pdf', '무료로 읽기', { pdf: true }); add('page', '소개 보기'); }
  if (p.kind === 'content' && p.links?.store) add('store', '스토어에서 보기');
  if (p.kind !== 'tool') add('page', '안내');
  add('appStoreId', 'App Store');
  add('playPackage', 'Google Play');
  add('toss', '토스에서 열기');
  if (p.links?.support && p.links.support !== p.links.page) add('support', '앱 안내·지원');
  for (const guide of p.guides || []) out.push({ key: 'guide', label: guide.name, href: withSrcOnce(guide.href), label2: `${p.name} ${guide.name}`, small: true });
  return out;
}

// 웹과 앱이 다 있는 제품(테란)의 앱 세 자리(애플·구글·토스). 주소가 정본에 생기면 저절로 눌리는 단추가 된다.
// 피클(T-261224-106)은 정본에 주소가 있을 때만 넷째 자리로 붙는다. 「곧 나와요」로는 안 나온다.
// 피클 그림은 사이트 표식이 아니라 피클 앱 아이콘이다(T-261226-087). 칸을 꽉 채워 보인다(pages.css).
export const appStores = (p) => [
  { key: 'apple', label: '애플', icon: '/store-icons/apple.svg', href: p.links?.appStoreId && appStoreHref(p.links.appStoreId) },
  { key: 'google', label: '구글', icon: '/store-icons/google-play.svg', href: p.links?.playPackage && playHref(p.links.playPackage) },
  { key: 'toss', label: '토스', icon: '/store-icons/toss.webp', href: p.links?.toss },
  ...(p.links?.pickle ? [{ key: 'pickle', label: '피클', icon: '/store-icons/pickle-app.webp', href: p.links.pickle }] : []),
];

const KIND_LABEL = { toss: '토스 미니앱', service: '웹 서비스', app: '휴대폰 앱', web: '무료 웹 도구', tool: '공개 도구', book: '책', content: '콘텐츠' };
export const kindLabel = (p) => KIND_LABEL[p.kind];
// 웹은 열렸고 아이폰·안드로이드 앱은 아직인 제품.
export const appSoon = (p) => webApp(p) && !isStore(p);

// /product/<이름>/ 설치 안내가 있는 브릿지(workshop-router/product-guides.mjs GUIDE_NAMES 와 같은 넷).
const BRIDGE_GUIDES = new Set(['bridge-claude', 'bridge-codex', 'bridge-cursor', 'bridge-grok']);

// /now/ 「하는 중」 묶음 = 제품 묶음에서 접은 것을 뺀 것. 줄 = {id, name, line, status, href}.
// T-261220-142: 빈 묶음(12/20 스토어 앱 전부 내림 → 휴대폰 앱 0)은 빼서 빈 칸을 그리지 않는다.
export function nowGroups(list = products) {
  return groups(list).filter((g) => g.key !== 'retired' && g.items.length > 0).map((g) => ({
    key: g.key,
    title: g.title,
    items: g.items.map((p) => ({ id: p.id, name: p.name, line: p.oneLine, status: statusLabel(p), href: publicHref(p) })),
  }));
}

// /now/ 「하는 중」 칸을 한 줄씩 편 목록(같은 제품이 두 묶음이면 한 번만) — 공개 저장소 검사 --json 이 읽는다.
export function nowItems(list = products) {
  const seen = new Set();
  const items = nowGroups(list).flatMap((g) => g.items).filter((item) => !seen.has(item.id) && seen.add(item.id));
  if (items.length === 0) throw Error('catalog: no live products for /now/');
  for (const item of items) {
    if (![item.name, item.line, item.status, item.href].every((v) => typeof v === 'string') || !item.name || !item.line) throw Error(`catalog: product without name or oneLine: ${item.id}`);
  }
  return items;
}

// /now/ 「접은 것」 표 = 접은 제품(status retired). 언제 = retiredAt(YYYY-MM) → 「2026년 10월」.
export const monthLabel = (ym) => `${ym.slice(0, 4)}년 ${Number(ym.slice(5, 7))}월`;
export const nowDropped = (list = products) => groupItems('retired', list).map((p) => ({ id: p.id, name: p.name, what: p.oneLine, when: monthLabel(p.retiredAt), why: p.retiredReason }));

// 이름 첫 글자 표식(그림 없는 제품). 영문 이름은 대문자 한 글자.
export const letterOf = (p) => (p.name.match(/[가-힣A-Za-z0-9]/)?.[0] || p.name[0]).toUpperCase();
