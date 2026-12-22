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

// /products/ 묶음(앵커 = 옛 홈 앵커 이름). 바로 써 볼 수 있는 웹 서비스가 맨 앞이다(T-261222-102). 한 제품이 토스 미니앱이면서 휴대폰 앱이면 두 묶음에 다 나온다 — 숫자와 칸 수를 맞춘다.
export const GROUPS = [
  { key: 'services', title: '웹 서비스', lead: '브라우저에서 바로 써요.', match: (p) => shown(p) && (p.kind === 'service' || webApp(p)) },
  { key: 'miniapps', title: '토스 미니앱', lead: '토스 앱에서 설치 없이 바로 써요.', match: (p) => shown(p) && Boolean(p.links?.toss) },
  { key: 'apps', title: '휴대폰 앱', lead: 'App Store·Google Play에서 받아요.', match: (p) => shown(p) && isStore(p) },
  { key: 'web-tools', title: '무료 웹 도구', lead: '설치 없이 브라우저에서 바로 써요.', match: (p) => shown(p) && p.kind === 'web' },
  { key: 'open-tools', title: '공개 도구', lead: '내 컴퓨터에 받아 쓰는 도구예요. 대부분 소스를 공개했어요.', match: (p) => shown(p) && p.kind === 'tool' },
  { key: 'content', title: '책·콘텐츠', lead: '만들며 배운 것을 책·글·노래로 남겨요.', match: (p) => shown(p) && (p.kind === 'book' || p.kind === 'content') },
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
  // 웹 서비스는 종류를 섞어 정본 order 순서로 둔다 — 테란(app)이 맨 앞(T-261222-102).
  return items.sort(key === 'retired' ? byRetired : key === 'services' ? (a, b) => a.order - b.order : byOrder);
}

export const groups = (list = products) => GROUPS.map((g) => ({ ...g, items: groupItems(g.key, list) }));

// 홈 첫 화면 대표 제품 = featured 순위(1·2·3).
export const featured = (list = products) => list.filter((p) => Number.isInteger(p.featured) && shown(p)).sort((a, b) => a.featured - b.featured);

// 홈 로고 선반 = 대표를 뺀 운영 중 제품 전부(T-261222-098). 로고 하나가 대표 주소(primary)로 가는 단추다.
export const shelf = (list = products) => list.filter((p) => p.status === 'live' && shown(p) && !Number.isInteger(p.featured)).sort(byOrder);
// 선반의 짧은 이름: 브릿지는 폰 폭에서 「… Bridge」가 잘려 뗀다(전체 이름은 aria-label).
export const shelfName = (p) => p.name.replace(/ Bridge$/, '');
export const shelfHref = (p) => (p.primary === 'web' && /^https:\/\/[a-z0-9-]+\.kangdaejong\.com\//.test(p.links.web) ? withSrc(p.links.web, 'kdj-shelf') : hrefOf(p, p.primary));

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

const PLATFORM = { ios: 'iPhone', android: 'Android', toss: '토스', web: '웹', mac: 'Mac', windows: 'Windows', linux: 'Linux', chrome: '크롬 확장', line: '라인', youtube: '유튜브', blog: '블로그', pdf: 'PDF', ebook: '전자책' };
export const platformLabel = (p) => (p.platforms || []).map((x) => PLATFORM[x]).join(' · ');

// /products/ 한 줄의 단추. 묶음마다 그 묶음에 맞는 단추를 먼저 둔다. web 주소에는 src 꼬리표를 붙여 유입을 센다.
export function actionsFor(p, groupKey, { src = 'kdj-products' } = {}) {
  const out = [];
  const add = (key, label, extra = {}) => { const href = hrefOf(p, key); if (href && !out.some((a) => a.href === href)) out.push({ key, label, href, label2: `${p.name} ${label}`, ...extra }); };
  const web = () => { if (p.links?.web) out.push({ key: 'web', label: p.kind === 'content' ? '보러 가기' : '웹에서 열기', label2: `${p.name} ${p.kind === 'content' ? '보러 가기' : '웹에서 열기'}`, href: p.links.web.startsWith('/') ? p.links.web : withSrc(p.links.web, groupKey === 'web-tools' ? 'kdj-tools' : src) }); };
  if (groupKey === 'miniapps') add('toss', '토스에서 열기');
  if (groupKey === 'apps') { add('appStoreId', 'App Store', { label2: `${p.name} App Store` }); add('playPackage', 'Google Play', { label2: `${p.name} Google Play` }); }
  if (groupKey === 'web-tools' || p.kind === 'service' || p.kind === 'content' || webApp(p)) web();
  if (p.kind === 'tool') {
    if (p.links?.store) add('store', '크롬 웹스토어에서 받기');
    if (p.links?.page) add('page', '알아보기');
    if (p.links?.guide) add('guide', '설치 안내');
    else if (p.id.startsWith('bridge-') && BRIDGE_GUIDES.has(p.id)) out.push({ key: 'guide', label: '설치 안내', label2: `${p.name} 설치 안내`, href: `/product/${p.repo.split('/').pop()}/` });
    add('release', '받기');
    if (!p.links?.release && !p.links?.store) add('repo', 'GitHub에서 보기');
  }
  if (p.kind === 'book') { add('pdf', '무료로 읽기', { pdf: true }); add('page', '소개 보기'); }
  if (p.kind === 'content' && p.links?.store) add('store', '스토어에서 보기');
  if (groupKey !== 'miniapps' && p.kind !== 'tool') add('page', '안내');
  if (groupKey !== 'miniapps' && groupKey !== 'apps' && p.links?.toss) add('toss', '토스에서 열기');
  if (p.links?.support && p.links.support !== p.links.page) add('support', '앱 안내·지원');
  if (groupKey === 'web-tools' && p.guides) for (const guide of p.guides) out.push({ key: 'guide', label: guide.name, href: withSrc(guide.href, 'kdj-guides'), small: true });
  return out;
}
// 홈 대표 카드의 단추: 큰 단추 하나(cta) + 작은 링크들. 유입 꼬리표 = 토스 없음 · 웹 서비스 kdj-card · 웹 도구 kdj-tools · 안내 글 kdj-guides(이미 붙은 꼬리표는 그대로).
// T-261221-110: 준비 중(review)인데 열 주소(web·toss·스토어)가 없으면 cta 를 만들지 않는다. web 이 없는 제품에 withSrc 를 쓰면 주소가 깨진다.
export function featuredActions(p) {
  const guideHref = (href) => (href.startsWith('https://') && !new URL(href).searchParams.has('src') ? withSrc(href, 'kdj-guides') : href);
  const hasLaunch = Boolean(p.links?.web || p.links?.toss || p.links?.appStoreId || p.links?.playPackage);
  const cta = p.status === 'review' && !hasLaunch ? null
    : p.links.toss && p.kind === 'toss' ? { label: '토스에서 열기', href: p.links.toss }
    : p.kind === 'service' || webApp(p) ? { label: '웹에서 시작하기', href: withSrc(p.links.web, 'kdj-card') }
      : { label: '바로 써 보기', href: withSrc(p.links.web, 'kdj-tools') };
  const links = [
    ...(p.guides || []).map((g) => ({ label: g.name, href: guideHref(g.href) })),
    ...(p.links.page ? [{ label: p.kind === 'service' ? '서비스 안내' : '안내', href: p.links.page }] : []),
    ...(p.links.toss && cta?.href !== p.links.toss ? [{ label: '토스에서 열기', href: p.links.toss }] : []),
    ...(p.links.appStoreId ? [{ label: 'App Store', href: appStoreHref(p.links.appStoreId) }] : []),
    ...(p.links.playPackage ? [{ label: 'Google Play', href: playHref(p.links.playPackage) }] : []),
  ].map((l) => ({ ...l, aria: `${p.name} ${l.label}` }));
  // 홈 카드는 짧게: 작은 링크는 앞에서 3개까지(나머지 스토어·안내 링크는 /products/ 한 줄에 다 있다).
  return { cta: cta ? { ...cta, aria: `${p.name} ${cta.label}` } : null, links: links.slice(0, 3) };
}

const KIND_LABEL = { toss: '토스 미니앱', service: '웹 서비스', app: '휴대폰 앱', web: '무료 웹 도구', tool: '공개 도구', book: '책', content: '콘텐츠' };
export const kindLabel = (p) => KIND_LABEL[p.kind];
// 홈 대표 카드의 칩. 웹에서도 열리는 앱은 「웹 서비스」·「휴대폰 앱」 둘 다 붙인다(T-261222-098).
export const kindLabels = (p) => (webApp(p) ? [KIND_LABEL.service, KIND_LABEL.app] : [KIND_LABEL[p.kind]]);
// 웹은 열렸고 앱은 아직인 제품의 한 줄.
export const appSoon = (p) => webApp(p) && !isStore(p);

// /product/<이름>/ 설치 안내가 있는 브릿지(workshop-router/product-guides.mjs GUIDE_NAMES 와 같은 넷).
const BRIDGE_GUIDES = new Set(['bridge-claude', 'bridge-codex', 'bridge-cursor', 'bridge-grok']);

// /now/ 「하는 중」 묶음 = /products/ 묶음에서 접은 것을 뺀 것. 줄 = {id, name, line, status, href}.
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
