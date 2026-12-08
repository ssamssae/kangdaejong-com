// T-261208-062 U1: 회사 제품 정본(public/brand/products/catalog.json)을 읽는 한 곳.
// 홈(src/data/home.ts)·/now/(src/data/now.ts)·앱 지원(src/data/app-support.mjs)이 같은 줄을 읽는다.
// show.<자리> = 지금 화면 글을 그대로 옮긴 칸이다. 새 홈·/products/(U2·U3)가 oneLine·links 로 바꾸면 그 자리 칸을 지운다.
import catalog from '../../public/brand/products/catalog.json' with { type: 'json' };

export { catalog };
export const products = catalog.products;

// /now/ 「하는 중」 묶음 — 순서와 제목은 지금 화면 그대로.
export const NOW_GROUPS = [
  { key: 'toss', title: '토스 미니앱' },
  { key: 'store', title: '스토어 앱' },
  { key: 'web', title: '무료 웹 도구' },
  { key: 'tools', title: '공개 도구' },
  { key: 'content', title: '콘텐츠' },
];

export function product(id, list = products) {
  const item = list.find((p) => p.id === id);
  if (!item) throw Error(`Unregistered product: ${id}`);
  return item;
}

// 한 자리(show 키)에 보이는 제품을 그 자리 순서대로. 묶음 줄의 딸린 항목({row})은 빼고 대표 줄만 낸다.
export function shownOn(surface, list = products) {
  return list
    .filter((p) => p.show?.[surface] && !p.show[surface].row)
    .sort((a, b) => a.show[surface].order - b.show[surface].order);
}

export const lineFor = (p, surface) => p.show?.[surface]?.line ?? p.oneLine;
export const nameFor = (p, surface) => p.show?.[surface]?.name ?? p.name;

// 유입을 세는 src 꼬리표를 붙인다(정본 주소에는 붙이지 않는다).
export function withSrc(url, src) {
  const u = new URL(url);
  u.searchParams.set('src', src);
  return u.href;
}

export function nowActiveFromCatalog(list = products) {
  return NOW_GROUPS.map(({ key, title }) => ({
    title,
    items: shownOn('now', list)
      .filter((p) => p.show.now.group === key)
      .map((p) => ({ name: nameFor(p, 'now'), line: lineFor(p, 'now'), status: p.show.now.status, href: p.show.now.href })),
  }));
}

// /now/ 「하는 중」 칸을 한 줄씩 편 목록(공개 저장소 검사 scripts/check-catalog-public-repos.mjs --json 이 읽는다).
export function nowItems(list = products) {
  const items = nowActiveFromCatalog(list).flatMap((group) => group.items);
  if (items.length === 0) throw Error('catalog: no show.now items');
  for (const item of items) {
    if (![item.name, item.line, item.status, item.href].every((v) => typeof v === 'string')) throw Error(`catalog: cannot read status and href from show.now item: ${item.name}`);
  }
  return items;
}
