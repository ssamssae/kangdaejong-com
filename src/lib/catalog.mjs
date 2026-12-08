// T-261208-062 U1: 회사 제품 정본(public/brand/products/catalog.json)을 읽는 한 곳.
// 홈(src/data/home.ts)·/now/(src/data/now.ts 생성)·앱 지원(src/data/app-support.mjs)이 같은 줄을 읽는다.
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

// src/data/now.ts 안의 nowActive 블록 글. 한 항목 = 한 줄(name·line·status·href 순서) — 다른 검사가 이 꼴을 글자로 읽는다.
export const NOW_BLOCK_START = '// <catalog:nowActive>';
export const NOW_BLOCK_END = '// </catalog:nowActive>';
export function renderNowActive(list = products) {
  const q = (s) => JSON.stringify(s);
  const groups = nowActiveFromCatalog(list).map((group) => [
    '  {',
    `    title: ${q(group.title)},`,
    '    items: [',
    ...group.items.map((i) => `      { name: ${q(i.name)}, line: ${q(i.line)}, status: ${q(i.status)}, href: ${q(i.href)} },`),
    '    ],',
    '  },',
  ].join('\n'));
  return [
    `${NOW_BLOCK_START} 아래 목록은 public/brand/products/catalog.json 의 show.now 에서 만든다(T-261208-062). 손으로 고치지 말고 catalog 를 고친 뒤 \`node scripts/verify-catalog.mjs --write\`.`,
    'export const nowActive: NowGroup[] = [',
    ...groups,
    '];',
    NOW_BLOCK_END,
  ].join('\n');
}

// now.ts 글에서 nowActive 블록(표시가 있으면 표시까지)을 새 블록으로 바꾼다.
export function replaceNowBlock(source, block) {
  const marker = source.indexOf(NOW_BLOCK_START);
  const decl = source.indexOf('export const nowActive');
  if (decl < 0) throw Error('now.ts: export const nowActive not found');
  const start = marker >= 0 && marker < decl ? source.lastIndexOf('\n', marker) + 1 : decl;
  const close = source.indexOf('\n];', decl);
  if (close < 0) throw Error('now.ts: nowActive block does not end');
  let end = close + 3;
  if (source.startsWith(`\n${NOW_BLOCK_END}`, end)) end += NOW_BLOCK_END.length + 1;
  return source.slice(0, start) + block + source.slice(end);
}
