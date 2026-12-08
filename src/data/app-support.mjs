// The legacy web apps keep their origin so browser-saved data remains available.
// T-261208-062 U1: 값은 공용 제품 정본(public/brand/products/catalog.json)의 links 에서 읽는다 —
//   support 가 /apps/<slug>/ 인 앱만 이 지원 쪽을 갖는다(web = legacyWeb, privacy, iosPrivacy).
import { products } from '../lib/catalog.mjs';

export const appSupport = Object.fromEntries(products
  .filter((p) => p.links?.support?.startsWith('/apps/'))
  .map((p) => [p.id, {
    slug: p.links.support.split('/')[2],
    web: p.links.legacyWeb,
    privacy: p.links.privacy,
    ...(p.links.iosPrivacy ? { iosPrivacy: p.links.iosPrivacy } : {}),
  }]));
