// The legacy web apps keep their origin so browser-saved data remains available.
// T-261208-062: 값은 공용 제품 정본(public/brand/products/catalog.json)의 links 에서 읽는다 —
//   support 가 /apps/<slug>/ 인 앱은 이 틀(src/pages/apps/[app]/index.astro)로 지원 쪽을 갖는다(web = legacyWeb, privacy, iosPrivacy — 없으면 그 줄을 안 그린다).
import { products } from '../lib/catalog.mjs';

export const appSupport = Object.fromEntries(products
  .filter((p) => p.links?.support?.startsWith('/apps/'))
  .map((p) => [p.id, {
    slug: p.links.support.split('/')[2],
    ...(p.links.legacyWeb ? { web: p.links.legacyWeb } : {}),
    ...(p.links.privacy ? { privacy: p.links.privacy } : {}),
    ...(p.links.iosPrivacy ? { iosPrivacy: p.links.iosPrivacy } : {}),
  }]));
