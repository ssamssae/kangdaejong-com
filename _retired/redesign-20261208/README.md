# T-261208-062 회사 홈 새 판 — 안 쓰게 된 부품 보관

2026-12-08 새 판(홈·/products/·/now/·앱 지원 한 틀)이 제품 정본 `public/brand/products/catalog.json` 한 곳을 읽게 되면서 아무 쪽도 읽지 않게 된 파일이에요. 지우지 않고 옮겨 둬요(되돌리려면 같은 경로로 `git mv`).

- components/ProductFacts.astro · ProductExamples.astro · ProjectVersions.astro — 옛 홈 부품(코드에서 0곳).
- data/home.ts — 옛 홈 목록(새 홈은 catalog.mjs 를 읽어요).
- data/product-facts.json · product-icon-sources.json · product-screen-sources.json · project-versions.ts — 옛 부품만 읽던 자료(값은 catalog.json 에 흡수).
- styles/home-tone.css — 9/28 옛 톤 CSS(어느 쪽도 안 읽음).
- tests/product-screen-zoom.cua.mjs — ProductExamples 수동 점검 스크립트.
- tests/home-sections · home-tone · home-corrections · home-ui-interactions · one-page (.spec.mjs) — 옛 홈 한 쪽(앱 줄 13·미니앱 8·브릿지 접기·책 줄)에 묶인 시험. 새 판은 `tests/redesign.spec.mjs` 가 정본(catalog.json)에서 센 값으로 홈·/products/·/now/·앱 지원·메뉴를 본다.
- 옮긴 것: home-corrections 는 같은 파일 이름(`tests/home-corrections.spec.mjs`)으로 새 판 자리를 보게 다시 썼어요 — CI 「Homepage icon consumer regression」 단계가 이 파일을 불러요. home-ui-interactions 의 누르는 카드(→ 홈 갈림길 4칸)·메일 주소 복사 토스트는 `tests/home-interactions.spec.mjs` 로 옮겼어요. 스크롤 리빌은 새 판이 안 써서 옮기지 않았어요.
