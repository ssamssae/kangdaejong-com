// T-261208-062 U1: 홈 칸 데이터는 공용 제품 정본(public/brand/products/catalog.json)의 show.home.* 에서 만든다.
// 여기에 제품·문장·링크를 손으로 늘리지 않는다 — catalog 를 고치면 홈·/now/·앱 지원이 같이 바뀐다(검사 = scripts/verify-catalog.mjs).
// 옛 손글 목록의 근거 메모(T-261011-068·T-261024-056·T-261129-019·T-261129-041·T-261129-055·T-261130-005·T-261201-069)는 git 기록과 catalog 의 sourceNote 에 있다.
import { productIcon } from '../lib/product-icons.mjs';
import { lineFor, shownOn, withSrc } from '../lib/catalog.mjs';

// 홈 「만들며 배운 것」 무료 전자책 3권.
export const books = shownOn('home.books').map((p, index) => ({
  number: String(index + 1).padStart(2, '0'),
  name: p.name,
  price: p.price,
  file: p.links.pdf,
  pages: p.pages,
  description: lineFor(p, 'home.books'),
}));

// 홈 「텔레그램 브릿지 설치·시연」 줄. guide 가 없으면 홈이 /product/<이름>/ 설명서로 보낸다.
export const tools = shownOn('home.bridges').map((p) => ({
  name: p.name,
  ...productIcon(p.id),
  description: lineFor(p, 'home.bridges'),
  repo: p.repo,
  release: p.links.release,
  ...(p.links.guide ? { guide: p.links.guide } : {}),
}));

// 홈 「생활에 가까운 앱」. 스토어가 한쪽뿐이면 그 이름(iPhone·Android)을 작은 글로 붙인다.
export const apps = shownOn('home.apps').map((p) => {
  const { appStoreId, playPackage, support } = p.links;
  const storeNote = appStoreId && !playPackage ? 'iPhone' : playPackage && !appStoreId ? 'Android' : undefined;
  return {
    name: p.name,
    ...productIcon(p.id),
    description: lineFor(p, 'home.apps'),
    ...(appStoreId ? { appId: appStoreId } : {}),
    ...(playPackage ? { package: playPackage } : {}),
    ...(support ? { support } : {}),
    ...(storeNote ? { storeNote } : {}),
  };
});

// 홈 「토스 미니앱」.
export const miniApps = shownOn('home.miniapps').map((p) => ({
  ...productIcon(p.id),
  name: p.name,
  description: lineFor(p, 'home.miniapps'),
  href: p.links.toss,
}));

// 홈 「무료 웹 도구」. 주소 끝 src=kdj-tools(도구)·src=kdj-guides(안내 쪽)로 유입을 센다.
export const webTools = shownOn('home.webTools').map((p) => ({
  id: p.id,
  name: p.name,
  description: lineFor(p, 'home.webTools'),
  href: withSrc(p.links.web, 'kdj-tools'),
  ...(p.guides ? { guides: p.guides.map((guide) => ({ name: guide.name, href: withSrc(guide.href, 'kdj-guides') })) } : {}),
}));
