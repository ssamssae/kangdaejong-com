# 기능 확인 경로

## 살아있음 1.1.0 개인정보·지원 안내 — T-261102-002

- 진입: `/privacy-stillhere/`·`/support-stillhere/`(두 페이지 하단에서 서로 연결, 초대 착지 페이지 `/stillhere/join/` 하단 링크).
- 기대: 최대 5명·연결마다 따로 암호화, 초대 링크와 「연결하기」 한 번(양쪽 1.0.8 이상이면 코드 비교 없음, 「보안 코드·확인」은 선택), 초대 링크 안의 내 이름, 이름·번호 교환과 이 폰에서만 보이는 이름, 상대 체크인 알림(사람마다 하루 한 번·설정에서 끔)과 여러 사람의 23시 알림, 연결마다 등록하는 푸시 토큰, 사람마다 해제·「모두 연결 해제」·이미 지워진 보관함, 1.0.5 Drive 안내(1.1.0 은 Drive 공유 권한을 바꾸지 않음)가 보인다. 영상통화 문구는 없다. 마크업과 `<style>` 은 그대로이고 글자만 바꿨다.
- 근거: StillHere main `117bb4b`(PR 4), 상대 체크인 알림 `65bdf56`(T-261102-019, 아직 main 아님), 1.0.5 의 Drive 해제 `4b7345a`. 보관 7일·미사용 30일은 `relay/src/index.ts`.
- 검증: `npm run build`, `npx playwright test tests/audit-fixes.spec.mjs --workers=1`.
- 공개 반영: 미실행. 상대 체크인 알림이 들어간 1.1.0 출시에 맞춰 승인 뒤 `npm run deploy:site` 로 공개한다.

## 살아있음 위치기반서비스 이용약관 — T-261115-014

- 진입: `/terms-location-stillhere/`. 개인정보 처리 안내·지원 안내·약관 세 페이지 하단에서 서로 연결한다. 앱 1.1.7 의 동의 화면과 설정 「위치기반서비스 이용약관」도 이 주소를 연다(T-261115-015).
- 기대: 제1조~제17조·부칙(시행 2026-11-15), 1.1.6 이하 안내 문단, 사업자 정보(주소는 도로명까지·호수 없음). 개인정보 처리 안내에 「개인위치정보의 처리」 7항목(위치정보법 제21조의2)과 1.1.7 동의 화면 문장이 있다.
- 근거: 위치기반서비스사업 신고 D280 접수번호 202617210000432828(T-261104-031), 리서치 `02-lbs-filing-package.md` B5·B6(c).
- 검증: `npm run build`, `npx playwright test tests/audit-fixes.spec.mjs tests/life-apps.spec.mjs` (사이트맵 고정 목록에 새 주소 추가).
- 공개 반영: 대종님 승인 카드 뒤 머지·`npm run deploy:site`.

## 살아있음 초대 링크 착지 페이지 — T-261102-002

- 진입점: 앱이 보내는 `https://kangdaejong.com/stillhere/join#STILLHERE2:…`. 초대는 주소의 `#` 뒤에만 있어 서버로 가지 않는다. 앱이 깔린 iPhone 은 유니버설 링크(`public/.well-known/apple-app-site-association`, `/stillhere/join`·`/stillhere/join/*`)로 이 페이지 대신 앱을 연다. 앱이 깔린 Android 는 앱 링크(`public/.well-known/assetlinks.json`, Play 앱 서명 키·업로드 키 지문)로 앱을 연다. 앱이 없거나, 메신저 안 브라우저가 앱 링크를 따르지 않거나, Android 가 아직 앱 링크를 확인하지 못했으면 이 페이지가 보인다.
- 주소: 빌드 결과는 `dist/stillhere/join/index.html` 이다. Cloudflare Pages 는 슬래시 없는 주소를 슬래시 주소로 308 이동한다(2026-11-02 `/support-stillhere` → `/support-stillhere/` 실측). 브라우저는 이동 뒤에도 `#` 뒤를 그대로 붙인다. 로컬 `astro preview` 는 두 주소 모두 바로 200 이다.
- 기대 결과: 올바른 초대(`STILLHERE2:` 로 시작·4096자 이하·공백 없음)면 「살아있음 앱에서 연결하기」가 iPhone 등에서 `stillhere://join?code=…` 를, Android 에서 `intent://join?code=…#Intent;scheme=stillhere;package=com.daejongkang.stillhere;S.browser_fallback_url=<Google Play>;end` 를 연다. 「앱이 없나요?」의 App Store·Google Play 링크와 「버튼이 안 되면」의 「초대 링크 복사」(`stillhere://join?code=…`, 「복사했어요」)가 함께 보인다. 초대가 없거나 틀리면 「초대 링크가 올바르지 않아요. 받은 링크를 다시 눌러 주세요.」와 스토어 링크만 보인다. 처음 열 때 앱으로 자동 이동하지 않는다(앱이 없으면 iOS Safari 가 오류 창을 띄운다).
- 초대 보호: 스크립트는 초대를 요청·분석·기록·쿼리로 보내지 않는다. `public/_headers` 가 이 페이지에 `Referrer-Policy: no-referrer`·`X-Robots-Tag: noindex`·`Cache-Control: public, max-age=0, must-revalidate` 를 붙인다. 애플 파일과 `assetlinks.json` 에는 `Content-Type: application/json` 을 붙인다.
- 사이트맵: `noindex` 라 빠진다. 그래서 `public/brand/sites.json` home `pages` 에 `/stillhere/join/` 을 적었다. 빌드 검사(`registered route missing from build`)와 배포 뒤 `live.mjs` 가 이 주소를 본다.
- 검증: `tests/stillhere-join.spec.mjs`(Android intent·iPhone 링크·복사·틀린 초대 7종·`#` 변경·요청과 콘솔에 초대 없음·빌드 안 애플 파일·빌드 안 `assetlinks.json` 패키지와 지문 2개).
- 지문 출처: Play 앱 서명 키 = 볼칸 `~/reports/T-261031-017/play_signing_cert.py com.daejongkang.stillhere 18`(versionCode 18 유니버설 APK), 업로드 키 = `keytool -printcert -jarfile <aab>`. 키를 바꾸면 이 파일과 테스트를 같이 고친다.
- 배포: 공개 배포(`npm run deploy:site`)는 승인 뒤에 한다. 배포 뒤 `curl -I` 로 두 파일의 200·`application/json`·리디렉션 없음과 착지 페이지 헤더를 확인한다.

## 말해줘 개인정보 처리 안내 — T-261021-018

- 진입점: `/privacy-malhaejwo/` (App Store·Google Play 제출용 개인정보처리방침 URL). 홈 앱 목록 반영은 심사 통과 뒤 별도 단계라 이번에는 페이지만 더한다.
- 기대 결과: h1 「말해줘 개인정보 처리 안내」, 수집 없음·기기 안 저장(읽기 설정·저장 문구·최근 20개·광고 제거 여부)·받아쓰기는 운영체제 음성 인식(Apple·Google)·AdMob 배너(Android 광고 ID, iPhone 추적 허용 요청 없음)·인앱 결제는 스토어 처리·마이크 권한은 첫 탭에서만·문의 메일, canonical `https://kangdaejong.com/privacy-malhaejwo/`. 내용은 `ssamssae/malhaejwo` main(Task 8~11)과 PR #12(Task 13 광고·광고 제거)의 선언과 같다.
- 검증: `tests/malhaejwo.spec.mjs`. 공개 배포(`npm run deploy:site`)는 대종님 승인 카드 뒤에 하고, 라이브 응답은 배포 뒤 여러 번 받아 200 을 확인한다.
- 사이트맵: canonical 이 경로와 같아 `dist/sitemap.xml` 에 자동으로 들어간다.

## 첫이름 루트 유입 카드 — T-261024-053, T-261026-031

- 사전 조건: 로그인 없이 회사홈 `/`에 접속한다. 로컬 검증은 `npm run build` 뒤 Playwright가 실행하는 preview를 사용한다.
- 진입점: `/#projects` → 「만드는 도구」 → 「자비스」 다음의 「첫이름」 카드. 파란 원·흰색 첫 아이콘과 「작명서 웹 2,000원」을 확인한다.
- 조작: 「웹에서 시작하기」의 기존 서비스 루트, 「무료 샘플」의 `/sample-report`, 「한자 확인」의 `/hanja-check` 링크를 확인한다. 「서비스 안내」를 눌러 회사 `/cheotireum/`의 무료 오행 미리보기·작명서 2,000원 안내로 이동한다.
- 기대 결과: 기존 앱 9개를 유지한다. 이미지 아이콘은 첫이름을 포함해 12개다. 390/1440px × 라이트/다크에서 카드 링크가 줄바꿈되고 가로 넘침이 없다. EN 전환 시 카드 문구를 번역한다. 아이콘은 같은 이미지를 유지한다. 한국어로 돌아오면 원문을 복원한다.
- 정본: 2026-11-07 사용자가 고른 앱인토스 ‘첫’ 로고. `ssamssae/cheotireum`의 `web/brand-mark.svg` SHA256 `9d3168c986594ab8d4faea451adddcd7c1dfd960a4c322603c8f29a5159da695`에서 96/192px WebP를 만든다. 공개 별칭 `brand/products/cheotireum{,@2x}.webp`는 카탈로그의 파일 해시를 검증한 `prepare.mjs`가 생성한다. 회사 홈 카드와 `/cheotireum/` 소개 화면은 같은 카탈로그를 쓴다.
- 검증 경로: `tests/home-corrections.spec.mjs`, `tests/home-tone.spec.mjs`, `tests/theme-lang-layout.spec.mjs`, `tests/site-release/candidate-products.test.mjs`. 홈 후보와 모든 프로덕션 검사는 새 아이콘을 요구한다. 후보 검사의 외부 작업장 HTML에 이미지만 없을 때, 현재 라이브 카탈로그의 유효한 letter-mark 승인만 적용한다. 미승인 예외·이미지 혼용은 실패한다.
- 이전 실측: 2026-10-24 KST, `codex/cheotireum-inflow-restore`의 글자 마크 상태에서 지정 Playwright 38개와 site-release·라우터 30개를 통과했다. 이 결과는 파란 아이콘 적용 전의 이력이다.
- 아이콘 실측: 2026-10-26 KST, `codex/cheotireum-blue-icon`에서 지정 Playwright 18개와 site-release·라우터 37개를 통과했다. 390/1440px × 라이트/다크 설정 × KO/EN 카드 화면을 저장했다. 화면은 기존 라이트 고정 계약을 유지한다. 두 빌드와 공통 헤더·푸터·다크 카드·팔레트·톤 검사도 통과했다.
- 효과·미확인: 서비스 안내까지 로컬 이동을 검사한다. 외부 서비스의 결제·주문 생성은 검사하지 않는다. T-261026-031 승인 범위는 `no-auto-merge` PR 생성과 CI 확인까지다. PR은 OPEN 상태로 유지한다. 머지·배포는 금지한다. 최신 실행 근거는 `/Users/user/reports/T-261026-031/checkpoint.json`에 남긴다.

## 작업장과 사이트맵 통합 — T-261017-004

- 진입점: 공통 메뉴 「작업장」 → `https://kangdaejong.com/work/`. 로그인 없이 확인한다.
- 조작: 작업장 검색 결과에서 글 열기. 「전체 제품」에서 Jarvis 검색. 회사 로고로 복귀. 옛 글 주소에 추적 query를 붙여 새 주소로 이동하는지 확인.
- 기대: 검색·이미지·내부 링크는 `/work/`에서 동작한다. 루트 `/sitemap.xml`에 회사와 작업장 canonical URL이 함께 나온다. 클릭 중계·리디렉션 페이지는 제외한다. 없는 글은 404다.
- 근거: `workshop-router/route.test.mjs`, `tests/site-release/work-sitemap.test.mjs`, 기존 메뉴 회귀 검사. 작업장 저장소의 전체 산출물 검사와 390/1440px 브라우저 검사는 2026-10-17 통과했다. 공개 배포·DNS·HTTP 검증은 T-261017-004 체크포인트에 남긴다. 검색엔진 재색인 완료는 미확인이다. [배포 순서](site-release.md).

## 입타·자비스 글자 아이콘 교체 — T-261014-035 (PR #160, T-261013-018 계승)

- 진입점: 홈 `/#projects`의 입타·자비스 카드와 `/ipta/` 머리 아이콘. 작업장(work.kangdaejong.com)의 같은 제품 ID 카드는 공용 카탈로그를 읽으므로 회사홈 배포 뒤 함께 바뀐다. 로그인 없이 확인한다.
- 기대 결과: 입타는 호박색 바탕에 「입타」 글자, 자비스는 보라색 바탕에 「자비스」 글자가 있는 아이콘을 표시한다. 홈의 「입타 알아보기」를 누르면 상세 페이지에서도 같은 아이콘을 표시한다.
- 정본: `public/brand/products/catalog.json`의 `ipta`·`jarvis` 항목(`sourceSha256` = 대종님 제공 1024px PNG, `files.*.sha256` = `public/product-icons/<id>-<원본 SHA256 앞 8자>-<96|192>.webp`). 공개 별칭 `public/brand/products/{ipta,jarvis}{,@2x}.webp`는 `scripts/site-release/prepare.mjs`가 정본 파일에서 다시 쓴다(손으로 고치지 않는다). `src/data/product-icon-sources.json`은 이력 기록만 남는다.
- 검증: `npm run build`(prepare·site-release check 포함), `npm run test:site-release`, `npx playwright test tests/home-corrections.spec.mjs --grep 'home corrections'`. 배포 뒤 `https://kangdaejong.com/brand/products/ipta.webp`·`jarvis.webp`의 SHA256 이 catalog `files.icon.sha256` 과 같은지 잰다.
- 배포: main 머지만으로는 반영되지 않는다. `npm run build` 뒤 `npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main`.

## 사이트 변경 누락 방지 — T-261013-046

- 진입: 회사홈과 작업장 제품 카드, 대표소개, 단백질, 제품 설명서, 종료 안내, 초소 방문객. 대상은 `public/brand/sites.json`, 독립 발견 기록은 `docs/site-discovery.json`.
- 조작: 아이콘 정본 변경 → 두 사이트의 같은 제품 ID 카드 확인. 새 제품/사이트 등록 없이 빌드하면 실패한다. `npm run deploy:site` 또는 작업장 기존 자동 배포 후 공개 검사가 실행된다.
- 기대: 390/1440px × light/dark에서 동일 아이콘, 가로 넘침 없음, 다크 흰 카드 없음. 제품 검색은 유지한다. 실패·미확인은 전체 완료로 계산하지 않는다.
- 근거: `tests/test_site_release.sh`, PR 필수 `site-release-contract`, `site-release-report/*/report.json` 및 PNG. 웹 배포와 Telegram 미리보기 상태는 분리한다. [실행 절차](site-release.md).

## 복붙 정리기 — T-261013-025 (종료)

- **종료(2026-11-18, T-261118-011):** 대종님 「kangdaejong.com 복붙정리기는 오프보딩하자 나도안쓰는거」. 홈 카드를 빼고 `/tools/text/`·`/tools/text/*` 는 `public/_redirects` 에서 작업장 종료 목록(`/work/products/#retired-products`)으로 301. 원본 HTML·CSS·글꼴과 시험은 지우지 않고 `_retired/tools-text/` 에 보관했다. 아래는 이력이다.
- 진입점: 홈페이지 `/#projects` → 「만드는 도구」의 「복붙 정리기」 카드 → 「글 정리하기」 → `https://kangdaejong.com/tools/text/`. PC·휴대전화 브라우저에서 로그인·설치 없이 사용한다. 도구 하단 「홈페이지」는 `/#projects`로 돌아간다.
- 헤더 보완(T-261013-031): 상단의 정식 스튜디오 로고(`/brand/current/logo.svg`)와 「홈페이지」 링크는 모두 `/`로 이동한다. 로고 아래에 도구 이름을 표시한다. 320/390/1440px에서 로고 실제 로드·상단 링크 가시성·클릭 이동을 `text-cleaner.spec.mjs`로 검사한다. 로고 이미지만 같은 출처에서 읽도록 CSP `img-src`에 self를 허용하며, 글 처리 API는 없고 `connect-src`는 none을 유지한다.
- 조작: 「원문」에 글 붙여넣기 → 「정리하기」 → 줄바꿈 유지·끊긴 줄 연결·한 줄로 중 선택 → 「결과 복사」. 원문은 보존한다. 원문을 수정하면 이전 결과와 복사 버튼을 무효화한다. 「비우기」는 한 번 되돌릴 수 있고, 예시는 기존 글을 덮지 않는다.
- 처리: `public/tools/text/index.html`의 독립 HTML에 정리·복사 스크립트가 들어 있다. 입력 글을 서버로 전송하거나 저장하지 않는다. CSP `connect-src 'none'`으로 연결을 차단한다. 복사가 거절되면 결과를 선택하고 수동 복사를 안내한다. canonical에서 사이트맵을 자동 생성한다. 홈페이지 카드의 EN 문구는 기존 사전에 포함한다.
- 공통 톤(T-261013-042): `/brand/current/tokens.css`의 색·폭과 `/studio-page.css`의 글꼴·제목 규칙을 직접 읽는다. 도구 배치는 `public/tools/text/style.css`에 있다. 시스템 라이트·다크 전환 때 입력·결과를 유지하며 홈페이지와 같은 색으로 바뀐다. Pretendard 1.3.9 전체 가변 글꼴은 같은 출처의 `tools/text/fonts/`에서 읽는다(SIL OFL 동봉). 입력 문자에 따른 외부 글꼴 요청은 없다. CSP는 스타일·글꼴에 self만 허용한다.
- 톤 검증: `text-cleaner.spec.mjs`에서 320/390/768/1440/1920px × 라이트·다크의 배경·글자색·글꼴·제목 크기·굵기·본문 폭을 홈페이지와 비교한다. 화면 넘침·글꼴 로드·테마 전환 후 결과 보존·콘솔 오류도 확인한다. 입력 비전송 검사는 정적 자산 로딩 후 글 입력으로 생긴 요청을 관측한다. 2026-10-13 로컬 결과와 화면 근거는 `/Users/user/reports/T-261013-042/`에 기록한다. 실제 휴대전화 기기 조작은 미확인이다.
- 자동 검증: `node --test tests/text-cleaner.unit.mjs`(배포 HTML의 실제 정리 함수 10개), `npm run build`, `npx playwright test tests/text-cleaner.spec.mjs tests/home-tone.spec.mjs tests/one-page.spec.mjs tests/theme-lang-layout.spec.mjs`(진입·복귀·옵션·복사 API 성공/거절·원문 보존·저장/전송 없음·320/390/768/1440px·홈 회귀). 복사 API 자동 검사는 성공/거절을 모의한다. 실제 클립보드는 별도 Aside 검사로 확인한다.
- 2026-10-13 로컬 화면 검토: 도구 390/1440px와 홈페이지 390/1440px의 스크린샷에서 새 카드·입력창·버튼·복귀 링크를 확인했다. 근거: `/Users/user/reports/T-261013-025/playwright/`. 실제 휴대전화 기기 조작은 미확인이다.
- 공개 검증: 머지한 커밋에서 `npm run build` → 기존 `npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main` → 홈페이지 카드와 `/tools/text/` HTTP·내용 확인 → Aside에서 카드 진입·예시 정리·실제 복사/붙여넣기. 배포 ID·머지 커밋·readback은 T-261013-025 체크포인트에 기록한다. GitHub Actions는 공유 소스 검사와 머지 게이트만 수행하며 자동 배포하지 않는다.

## 사다리요 개인정보 처리 안내 — T-261012-019

- 진입점: `/privacy-sadariyo/` (App Store·Google Play 제출용 개인정보처리방침 URL). 홈 앱 목록(`src/data/home.ts`) 반영은 심사 통과 뒤 별도 단계(T-261012-018)라 이번에는 페이지만 더한다.
- 기대 결과: h1 「사다리요 개인정보 처리 안내」, 수집 없음·기기 안 저장(앱이 밖으로 보내지 않음)·네트워크/광고/분석 없음·권한 없음·문의 메일, canonical `https://kangdaejong.com/privacy-sadariyo/`. 앱 안 안내(`ssamssae/sadariyo` `lib/about/about_sheet.dart`)와 같은 내용이다.
- 검증: `tests/sadariyo.spec.mjs`. 라이브 응답은 배포 뒤 여러 번 받아 200 을 확인한다.
- 사이트맵: canonical 이 경로와 같아 `dist/sitemap.xml` 에 자동으로 들어간다. `tests/audit-fixes.spec.mjs` 의 사이트맵 목록 검사는 이 변경 전부터 origin/main 에서 RED 다(목록 10개, 실제 12개 — 노래찾기 2페이지 미반영).

## 살아있음·우리 사이 앱 등록 — T-261011-070

- 진입점: `/#products` 「생활에 가까운 앱」. 계산기알람 다음, 노래찾기 앞(출시 순서). 2026-10-11 실측: 살아있음 App Store id6812609143(1.0.5, 10/05 출시)·Google Play `com.daejongkang.stillhere` 공개, 우리 사이 App Store id6816725770(1.0.0, 10/07 출시)·Google Play 미공개. 우리 사이 행은 App Store 링크 1개만 둔다. Google Play 주소를 추측해 넣지 않는다.
- 아이콘: App Store artworkUrl512 JPG를 96/192px WebP로 줄였다(`public/product-icons/<appId>-<sha8>-96/192.webp`). 원본 주소·sha256은 `product-icon-sources.json`에 있다.
- 영어: `i18n-en.json`에 앱 이름·설명·스토어 링크 이름 7개.
- 우리 사이 소개(`/our-sai/`) 안내 문구: App Store 다운로드 링크, Android는 준비 중.
- 1100px 이상 3열: 마지막 줄 밑줄 규칙을 앱 개수와 무관하게 바꿨다(`nth-child(3n+1):nth-last-child(-n+3)`와 그 뒤 형제). 9개면 마지막 줄 세 칸 모두 밑줄이 없다. 650~1099px 2열의 기존 밑줄 규칙은 그대로다.
- 검증: `tests/life-apps.spec.mjs`(링크·아이콘·390/1440px·마지막 줄 밑줄·우리 사이 안내 문구), 앱 개수 검사 7→9(`one-page`·`site-renewal`), 아이콘 수 9→11(`theme-lang-layout`).

## 다크 모드·PC 넓은 레이아웃·한국어/EN 전환·가벼운 아이콘 — T-261011-068

- 다크 모드(이력): 기기 설정(prefers-color-scheme)을 따르고 토글은 없었다. `SiteLayout`의 `theme="auto"`가 `<html data-theme="auto">`를 켜고 공용 tokens.css 의 다크 블록이 토큰을 덮었다. **T-261024-050(2026-10-24, 대종님 「다크도 풀자」)부터 회사 홈은 라이트 고정이다** — `SiteLayout` 기본 `theme="light"`, `<meta name="color-scheme" content="light">`, 복붙 정리기·종료 안내 화면도 같다. 단백질 도감만 `theme="auto"`(별도 사이트, 다크 그림 세트). 공용 헤더·푸터는 호스트의 `--mb-host-*`·`--tone-*` 를 상속하므로 작업장·대표소개에서는 그 사이트 설정대로다. 상세는 `docs/company-brand.md` 「회사 홈은 라이트 고정」.
- PC 넓은 레이아웃: `tokens.css`의 `--page-max`가 1000px → 1440px. 홈 본문(`.home-width`)·하위 페이지(`.studio-width`)·푸터·공용 헤더(`--mb-max`)가 같은 값을 쓴다. 1100px 이상에서 앱 목록은 3열. 모바일(650px 이하)은 그대로.
- 한국어/EN 전환: 홈 헤더의 `한국어 | EN` 버튼(`<mb-header lang-toggle>`) → `mb-lang-change` 이벤트 → `src/scripts/lang-toggle.js`가 본문·헤더·푸터(shadow DOM)·aria-label 류 속성을 `src/data/i18n-en.json`(한국어 문자열 → 영어)으로 바꾼다. 새로고침 없이 즉시 바뀌고 `localStorage['mb-lang']`에 기억한다. 영어 문구를 고치려면 JSON 값만 고친다. 한국어 문구를 바꾸면 같은 키를 JSON에도 맞춘다(없는 키는 한국어 그대로 남는다).
- 아이콘: `public/product-icons/*-96.webp`(+`-192.webp` 2x). 1024px PNG 원본 4장(3.4MB)과 512px JPG 4장을 지우고 `product-icon-sources.json`의 `icon`/`icon2x`/`derivedFrom`으로 가리킨다. 원본 출처(`source`, `sha256`)는 그대로 둔다.
- 그록봇 서비스 아이콘(2026-10-11 후속, PR #142 흡수): 텔레그램 브릿지 카드 위에 4칸 카드 그림(`public/product-screens/telegram-bridges-531861e1-480/960.webp`, `index.astro`의 `bridgesVisual`), 자비스 카드 아이콘(`product-icon-sources.json`의 「자비스」), 접힌 설치 안내의 브릿지 행마다 타일(`home.ts` `tools[].icon`). 원본은 제우스 `~/icons-20261011/`(README 에 용도), 저장소에는 WebP 만 둔다. 계산기알람·입타 원본은 이미 쓰던 파일과 같다(sha256 일치).
- 함께 고친 것: 섹션 소제목이 제목의 자간(-.045em)을 물려받아 글자가 겹치던 것(`letter-spacing:0`), 인사이트 배너 제목이 h1보다 먼저 오던 제목 순서(h2 → p), 작은 링크 탭 영역 44px, `_headers`에 HSTS·X-Frame-Options·Permissions-Policy와 `/_astro/*`·`/product-icons/*` 1년 캐시, Google Fonts 요청을 JetBrains Mono만(Noto Serif KR은 전자책 템플릿 페이지만 `fonts="mono-serif"`), 홈 JSON-LD(Organization·Person·WebSite), 헤더 메뉴 `/worklog` → `/worklog/`, 헤더 정의 전 높이 예약(CLS).
- 검증: `npm run build`, `npm run verify:shared-header`, `verify:shared-footer`, `verify:favicon-brand`, `verify:tone-pairs`, `npx playwright test tests/theme-lang-layout.spec.mjs tests/home-corrections.spec.mjs tests/one-page.spec.mjs tests/header-navigation.spec.mjs`. 390/1440/1920px 라이트·다크 스크린샷, EN 전환·새로고침 유지·한국어 복귀.
- 배포: 머지 후 `npm run build` → `npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main`. 공용 헤더(`/mb-components.js`)는 founder 도 라이브로 읽으므로 배포 뒤 founder 헤더가 라이트 그대로인지 확인한다.

## 노래찾기 앱 등록 — T-261007-020

- 진입점: `/#products` → 노래찾기 행. 2026-10-08 01:06 KST App Store 공개(id6820080312, 1.0.0) → `src/data/home.ts`에 `appId`를 넣고 상태 문구를 지웠다. 행에는 App Store 링크 1개만 표시한다. 허구의 다운로드 링크를 넣지 않는다.
- 앱 행의 App Store·Google Play 링크는 `appId`·`package`가 있을 때만 렌더링한다(노래찾기는 iPhone 전용).
- 스토어 제출용 안내: `/privacy-noraechatgi/`, `/support-noraechatgi/`.
- 아이콘: 앱 저장소 `assets/icon/icon-1024.png`를 512px JPG로 변환. `product-icon-sources.json` sha256으로 확인.
- 링크가 1개뿐인 행도 링크를 제목과 같은 왼쪽 선에 둔다(`home-simple.css`의 `.store-links` 왼쪽 정렬). 공통 `site.css`는 오른쪽 정렬이라 설명이 링크보다 길면 링크가 밀린다.
- 검증: `tests/noraechatgi.spec.mjs`(href·상태 문구 없음·390/1440px 왼쪽 정렬), `one-page.spec.mjs`(앱 7개), `site-renewal.spec.mjs`.

## 오늘 뭐 먹지? 메뉴 추첨기 — 제거됨

2026-09-29 사용자 요청(T-260929-001)으로 메인에서 제거했다. 대표 프로젝트 아래에는 함께 만드는 서비스가 바로 이어진다.

## 문의노트 종료 — T-261003-017

- 2026-10-03 사용자 요청으로 홈페이지에서 제거하고 Sites 접근을 소유자 전용으로 변경했다.
- 익명 접속은 HTTP 401, 접근 정책 revision 3, 허용 역할 owner 1명, 예약 작업 0개를 확인했다.
- 소스와 DB는 보존한다. 대기 개발 T-260927-041 및 T-260927-043은 취소 상태로 종료한다.

## 헤더·톤·앱 로고·움직임 — T-261003-017

- 홈·소개·상세 페이지와 작업장은 동일 `mb-header`를 쓴다. 프로젝트·앱·연락은 홈의 해당 구역, 둘러보기는 기존 상세 목적지를 제공한다. 키보드 ArrowDown/Escape, 외부 클릭, 320~1440px에서 메뉴 위치를 검사한다.
- 흰 배경, 파란 강조색 #2f6feb(첫이름과 같은 값, T-261024-020). 모양·글자 값과 공용 버튼·카드·칩은 같은 공용 톤 파일(`public/brand/current/tokens.css`, T-261024-026), Pretendard, 최대 본문 1000px을 기준으로 맞춘다. 공유 이미지는 현재 승인 로고로 렌더링하며 manifest hash가 포함된 이미지 주소를 쓴다.
- 세 앱 아이콘은 각 저장소 main의 iOS 1024px 원본을 복사했다. `product-icon-sources.json`의 revision·sha256으로 재확인할 수 있다. App Store 배포 버전과는 구분한다.
- `/#mood` → 잠깐 쉬기 → 움직임 멈추기/켜기: 정지 시 좌표 고정, 재개 1.8초 후 이동거리 3 CSS px 초과. OS 동작 줄이기와 숨겨진 문서는 정지한다.
- 검증: `tests/home-corrections.spec.mjs`, `header-navigation.spec.mjs`, `mood-corner.spec.mjs`, `one-page.spec.mjs`, `site-renewal.spec.mjs`. 로컬·배포 근거는 T-261003-017 체크포인트에 구분한다.

## 단일 페이지 홈페이지 — T-261003-016

- 진입점: `/`. 상단 프로젝트·앱·연락은 같은 페이지의 해당 구역으로 이동한다. 1.0/2.0/3.0 선택 메뉴를 제거했다.
- 프로젝트 → 텔레그램 브릿지 설치 안내: 접힌 설치·시연 구역이 열리고 4종 브릿지 저장소/릴리스와 자막 영상을 확인한다.
- 앱 6개 → 기존 App Store/Google Play 링크. 책 3개 → 기존 크몽 링크. 문의·SNS 12개·무료 양식은 한 홈에서 접근한다.
- `/archive/`는 `/`로 301 이동한다. 브라우저는 기존 fragment를 이어받는다. 로컬 정적 미리보기에서는 스크립트가 query와 fragment를 보존한다. JS를 끄면 홈 이동 링크를 제공한다.
- `/#books`, `/archive/#books`, `/#open-tools`, `/archive/#mood`의 기존 앵커를 유지한다. mood는 접힌 쉬어가기 구역을 연다. JS 없이도 summary를 눌러 콘텐츠를 볼 수 있다.
- 하단 사업자 정보를 펼치면 기존 등록번호·전화·이메일·호스팅 제공자를 확인한다. 상세·지원·법적 페이지는 기존 경로를 유지한다.
- 로컬 검증: `npm run build`, `npm run verify:homepage-renewal`, `npx playwright test tests/one-page.spec.mjs tests/home-tone.spec.mjs tests/books-anchor.spec.mjs tests/social-banner.spec.mjs tests/preparing-home.spec.mjs tests/mood-corner.spec.mjs tests/header-navigation.spec.mjs tests/site-renewal.spec.mjs tests/digital-products.spec.mjs --workers=2`.
- 화면 폭 320~1440px, 키보드 이동, 동작 줄이기, JS 비활성, 링크·그림 로딩을 확인한다. 공개 배포 여부와 실측은 티켓 체크포인트에 별도로 기록한다.
- 배포 연결: 저장소 GitHub Actions는 공유 소스 검사/PR 머지만 수행한다. 기존 Cloudflare Pages에 같은 머지 버전으로 `npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main` 후 공개 홈과 archive 리다이렉트를 검증한다. 배포 설정 변경은 없다.

## 로고꾸러미 종료 — T-260924-066
2026-09-29: `https://logo.kangdaejong.com/`와 `https://kangdaejong.com/logo/`에서 종료 안내를 표시하고 HTTP 410을 반환한다. `/logo/api/config`와 주문·생성 경로도 410이며 공급자·주문 저장소에 접근하지 않는다. 회사 메인에서 로고꾸러미 링크를 제거했다. 브라우저 저장값과 서버 주문 데이터는 폐쇄 작업으로 삭제하지 않는다. 공개 반영은 배포 후 별도 확인한다.

## 호스팅 제공자 표시 — T-260930-006

- 진입/조작: 공개 첫 화면을 열고 하단 사업자정보 확인. 로그인 불필요.
- 기대: 홈페이지 및 로고 종료 화면 하단에 Cloudflare, Inc. 표시. 홈페이지는 Cloudflare Pages, 로고는 Cloudflare Workers. 종료 화면 410 및 신규 주문 차단 유지.
- 검증: 관련 소스 검사와 빌드 후 공개 화면 확인. 배포 실측은 T-260930-006 종결 근거에 기록.

## 사진꾸러미 종료 — T-260925-011

2026-09-30 사용자 요청으로 무료 공개 기능과 AI·유료 출시를 종료한다.
- 진입/조작: 로그인 없이 `https://kangdaejong.com/photo/` 접속 → 종료 안내 → 회사 홈 링크.
- 기대: 9월 30일 종료 안내·문의처·호스팅 제공자 표시. 사진 입력·보정·다운로드·결제 UI 없음. 메인 서비스 링크 없음. 기존 브라우저 스타일 저장값 유지.
- `/photo`, `/photo/*`는 기존 `logo-kureomi` Worker에서 HTTP 410, `no-store`, `noindex`를 반환한다. API GET/POST/HEAD도 저장소·공급자 호출 전에 차단한다. 로고 종료 상태는 유지한다.
- 로컬 상용 서버 `npm start`는 포트·DB·공급자 초기화 전에 종료한다. 내부 테스트용 `createApp`과 소스/데이터는 보존한다. 새 계정·DNS·유료 호출·데이터 삭제 없음.
- 검증: `node --test tests/logo/*.test.mjs tests/photo-closure.test.mjs`, `npm run build`, 공유 header/footer 검사, `npx playwright test --config playwright.photo-public.config.mjs`. 데스크톱·모바일·WebKit 화면, 저장값 보존, 홈 이동을 확인한다.
- 승인된 배포: 같은 머지 커밋에서 `npx wrangler deploy --config logo-worker/wrangler.jsonc`, `npx wrangler pages deploy dist --project-name kangdaejong-com --branch main`. 기존 로고 Worker 라우트·DO·secret을 보존하며 사진 경로 두 개만 추가한다.
- 공개 검증: 위 브라우저 검사에 `PHOTO_PUBLIC_URL=https://kangdaejong.com` 지정, `/photo`·API 410과 홈페이지 링크 제거를 별도 조회. 실제 시각·배포 버전·결과는 T-260925-011 종료 근거에 기록한다.

## T-261012-029 · 우리 사이 다크 모드·단백질 한국어/EN 전환

- 「우리 사이」 안내 4페이지(OurSaiLayout): `theme="auto"` 만 켠다. 레이아웃의 보라색·800px 지정은 회사 공용 스타일에 덮여 라이트에서도 쓰이지 않으므로(실측: 브랜드·링크 #2458cc, 폭 none) 다크도 회사 토큰(#7aa2ff 등)을 그대로 따른다.
- 전환 로직은 `src/scripts/lang-toggle-core.js` 의 `startLangToggle(dict)` 하나다. 홈 = `lang-toggle.js`(i18n-en.json), 단백질 = `lang-toggle-protein.js`(i18n-protein-en.json). `SiteLayout langToggle` 이 공용 헤더에 전환 버튼을 띄운다. 대표소개(ssamssae.github.io)의 `lang-toggle.js` 는 이 core 의 사본이다 — 고칠 땐 양쪽을 같이.
- core 보강: 검색칸 `placeholder` 번역, 페이지 스크립트가 나중에 바꾼 문구·속성(3D 뷰어 aria-label)은 새 원문으로 인식, 처음부터 마크업에 있던 영어(카드의 'Glycine')는 한국어 복귀 때 역번역하지 않음.
- 단백질 사전 318항목: 아미노산 20종 반복 문구는 틀로 생성(이름·3D로 보기·구조 그림·PubChem·회전 모형·창 제목), 공용 헤더·푸터는 홈 사전 값 재사용. protein.spec.mjs 에 전환 검사 1개.

## T-261012-024 · 단백질 도감 다크 모드·넓은 폭

단백질 도감(protein.kangdaejong.com)도 홈과 같은 톤: `ProteinAtlas` 가 `SiteLayout theme="auto"` 를 켜고, 본문 폭은 `--page-max`(1440px). 분자 그림은 다크용 `public/protein/dark/<slug>.webp`(바탕 #121519, `npm run render:protein-dark` — 저장소의 SDF·고정 3Dmol 로 원본과 같은 구도, manifest 의 pixelBounds ±2px 확인 후에만 저장)를 `<picture media="(prefers-color-scheme: dark)">` 로 쓰고 다크에선 `mix-blend-mode:lighten` 으로 카드에 녹인다(라이트의 multiply 는 다크에서 분자를 검게 묻는다). 확대 창·3D 뷰어 정적 그림 링크는 `data-dark-href`, 3D 뷰어 바탕은 다크 #191d23. protein.spec.mjs 에 다크 검사 1개.

## T-261024-058 · 다크 해제·전부 라이트 + 생김새 원본 한 곳

대종님 결정(2026-10-24 「응 다크를풀고 전부 라이트」「하나를 고치면 모든 사이트 고쳐질 수 있도록」). 공용 `tokens.css` 에서 다크 블록을 지워 회사 홈·작업장·대표소개·단백질·종료 안내·제품 안내가 기기 설정과 무관하게 같은 라이트 값으로 그려진다. `SiteLayout` 은 `theme` 분기 없이 `data-theme="light"` 고정, 단백질 도감의 다크 그림 전환(`data-dark-href`·`<source media=dark>`·lighten 합성·`render:protein-dark`)은 걷어내고 그림은 `public/protein/<slug>.png` 한 벌만 쓴다(옛 `public/protein/dark/*.webp` 파일은 남겨 두었지만 아무 페이지도 읽지 않는다). 단백질 도감 본문 CSS 는 `--tone-*`·`.mb-btn`·`.mb-card`·`.mb-chip`·`.mb-eyebrow`·`.mb-link`·`.mb-input` 으로 바꿔 직접 숫자 0(그림 폭·3D 무대 최소 높이만 `tone:fixed`). 확인 경로: `/protein/` 을 기기 다크 설정으로 열어도 흰 바탕·검은 글자, 카드 그림은 `.png`, 3D 보기·닫기·초기화 버튼은 공용 버튼 모양(56px·14px 모서리), 분류 칩은 알약, 검색칸은 회색 입력칸. 검사: `tests/protein.spec.mjs`(다크 에뮬 → 라이트 값·png 그림), `scripts/verify-dark-cards.mjs`(모든 HTML light), `scripts/verify-tone-copies.mjs`(원본 밖 다크 규칙·직접 숫자 래칫), `scripts/site-release/contract.mjs auditScreen`(라이브 전 사이트 다크 에뮬 바탕 밝음).

## T-261003-018 · 사이트 디자인 통일

공통 톤: 홈·system·organization·ipta·digital-products·전자책 양식·our-sai와 단백질 도감을 390/1440px로 열어 흰 배경, 제목 34/51px, 1000px 본문 폭과 가로 넘침을 확인. protein.spec.mjs는 메뉴 열기·20개 구조·검색/필터·3D·확대 조작 검사. site-renewal.spec.mjs의 전체 링크·모바일 검사도 유지.


## 전자책 판매 종료 — T-261003-019

- 승인: 2026-10-03 사용자 전자책 오프보딩 및 홈페이지 반영 요청. 크몽 3종 판매 중지, 원본 보존.
- 진입: 대표 홈페이지 `/#books`, `/digital-products/`, 작업장 `/products/`의 전자책.
- 기대: 판매 종료 안내, 신규 구매 링크 및 가격 없음. 공개 무료 양식 링크 정상.
- 검증: 양쪽 빌드, 기존 전자책 화면 회귀 및 뉴스레터 구매 hop 제거 검사. 공개 반영·크몽 실측 근거는 `/Users/user/reports/T-261003-019/`에 기록.

## 전자책 3권 무료 공개 — T-261018-011

- 승인: 2026-10-18 사용자 텔레그램 「3 무료공개로하자」(홈 「만들며 배운 것」의 판매 종료 표시를 무료 읽기로). 크몽 판매중지·`/digital-products/` 종료 안내는 그대로.
- 진입: 대표 홈페이지 `/#books`. 행 3개가 `/books/solo-company-ai-automation.pdf`(109쪽)·`/books/solo-ai-team.pdf`(123쪽)·`/books/phone-controls-my-computer-ai.pdf`(67쪽)로 새 탭에서 열린다. 원본 = 크몽 등록본(1권)·`ai-team-ebook/build/ebook-v2.pdf`(2권)·`ebook-bridge` 9/26 빌드(3권).
- 기대: 「판매 종료」 문구 없음, 구매 링크·가격 없음, 종료 제품 링크 없음. EN 전환 시 「Read free ↗ · PDF, N pages」.
- 검증: `npm run build`, `npm run verify:homepage-renewal`, `npx playwright test tests/digital-products.spec.mjs tests/books-anchor.spec.mjs`, 배포 뒤 PDF 3개 HTTP 200·content-type pdf.
- 본문 새 디자인(T-261227-008, 2026-12-27 대종님 「무료책 3권도 … 디자인이랑 내용 수정 가능할까」「해줘」, 견본 카드 「가안 명조」): 글은 그대로 두고 모양만 바꿈. A4 → 152×224mm, 본문 나눔명조·제목 Pretendard·명령어 D2Coding(모두 OFL), 장마다 첫 쪽에 블렌더 그림 26장, 표지는 홈의 책 그림과 같은 모양. 쪽수 69·72·39 → 109·123·67. 원고 = 공개본과 같은 10/18 HTML(글 덩이 대조로 빠진 글 없음). 만드는 도구 = 아테나 `~/reports/T-261227-008/`(make.mjs·book.css·chap3d.py).
- 교정(T-261018-012, 2026-10-18 대종님 「PDF 고친 다음에 올려」): 1권 자리에 3권(「폰에서 내 컴퓨터 AI 쓰기」 37쪽)이 잘못 올라가 있어 9/7 크몽 최종 판매본(release-r2 1권 「1인 사업자의 AI 업무 자동화」) 원고로 다시 빌드해 교체(69쪽). 2권은 발행 전 검수본(75쪽) → 판매본 원고(9/26 수정 반영)로 다시 빌드하고, 대종님 「실습은 다 없애자」에 따라 실습 묶음(zip·예제 프로그램·명령 실행)을 빼고 7~11장을 작업표 중심 운영법으로 다시 씀(72쪽). 1권 템플릿 QR 10개(종료 페이지로 가던 것) 제거, 내부 용어·판매 시절 문구 정리, 판매본의 안 보이던 그림 글자 수정. 3권(대종님 「고쳐줘」): 9/26 빌드 원고로 다시 빌드 — 「2026년 10월 무료 공개판」 표시·안내, 크몽·검수 문구 제거, 브릿지 설치 절차를 현재 공개판(Claude v0.14.8 pipx·setup 마법사, Codex v0.9.19, Cursor v0.4.6, Grok v0.6.6)으로 갱신, 쪽번호·목차·책갈피 추가, 말투 통일(39쪽). 두 권 모두 암호·쪽마다 「구매본·재배포 금지」 꼬리글·구매자 이용 범위·크몽 문구를 빼고 「무료 공개판 안내」로 바꿈. 빌드 기록 = 아테나 `~/reports/T-261018-012/`.

## 무료 실습 양식 제공 종료 — T-261004-002

- `/digital-products/`는 흰 배경·파란 강조색과 구분선 목록으로 전자책 판매 종료 및 2026-10-04 양식 제공 종료를 안내한다.
- 무료 양식 14종은 `archive/free-templates/`에 원본을 보존하고 배포 산출물에서 제외한다. 기존 HTML·Markdown URL은 Cloudflare Pages `_redirects`의 두 prefix 규칙으로 종료 안내에 301 연결한다.
- 홈·설치 지원 안내에서 무료 양식 제공/다운로드 링크를 제거했다. 실제 배포 후 28개 기존 URL(HTML14/Markdown14) redirect 및 본문 비노출을 확인한다.
- 검증: build, `python3 -m unittest discover -s tests -p test_free_template_retirement.py`, 390/1440px 화면. 근거 `/Users/user/reports/T-261004-002/`. main 머지 후 기존 Cloudflare Pages 공개 배포는 사용자 오프보딩 및 카드톤 수정 요청 범위다.

- 후속 사용자 지시로 digital-products 페이지 자체도 종료. 원본은 archive에 보존. 기존 28개 양식 URL과 /digital-products 두 주소는 제품 목록 #retired-products로 301 연결. 별도 종료 안내 페이지는 배포하지 않는다.


## 인사이트 상단 배너 — T-261004-011

- 진입점: `https://kangdaejong.com/`. 로그인 없이 첫 화면의 소개글 위에 인사이트 배너를 표시한다.
- 조작: `인사이트 모아보기`를 누르면 `https://work.kangdaejong.com/insights/` 목록으로 이동한다.
- 기대: 320/390/1440px에서 가로 넘침 없이 제목과 버튼이 보이며, 키보드로 버튼을 선택할 수 있다.
- 검증 근거: T-261004-011의 로컬·공개 화면 및 링크 검사 결과. 구현·머지·공개 반영은 체크포인트에서 구분한다.
- 2026-11-11 T-261111-007: 배너를 첫 자리에서 「만들며 배운 것」(`#books`) 절 안으로 옮겼다. 첫 자리는 후원 사이트 배너다(아래 「홈 첫 자리 후원 배너」 절).


## 기록실 서비스 종료 — T-261004-012

- 홈페이지의 기록실 체험 링크를 제거했다. 콜타 등 다른 서비스와 인사이트 배너는 유지한다.
- 기록실 도메인은 종료 안내와 HTTP 410을 제공한다. 원본 소스·사용자 데이터는 보존한다.
- 확인: 홈에서 기록실 링크 없음, 인사이트 배너 정상, 기록실 공개 루트 및 API 410. 실제 배포 근거는 해당 티켓 체크포인트 참조.

## 전수검사 개선 — T-261004-013

- 홈 → 320px에서 전자책 각 행의 `판매 종료`가 보이고 가짜 링크 화살표가 없다. 소개 메타는 판매 중인 책을 홍보하지 않는다. 인사이트 배너와 기존 기록실 종료를 보존한다.
- `/ipta/` → Mac/Windows 다운로드 버튼은 기본·hover·focus에서 흰 글씨를 유지한다. 공용 링크 색 덮어쓰기로 생겼던 대비 문제를 공통 버튼 규칙으로 수정했다.
- 임의의 없는 주소 → `404.html`의 안내·홈 링크와 HTTP 404. Cloudflare Pages의 SPA 홈 fallback을 막는다. 기존 종료/이동 리다이렉트는 유지한다.
- `npm run build` → 빌드된 HTML의 현재 자기 canonical과 noindex를 기준으로 `dist/sitemap.xml` 생성. 종료 안내와 외부 이동 페이지는 제외한다.
- 콜타는 T-261002-007에서 2026-10-02 종료된 상태다. 서버/터널/메일을 재개하지 않는다. `callta-retired/worker.mjs`가 기존 호스트의 1033 오류를 종료 안내(410)로 바꾸고 모든 API를 차단한다. 홈페이지 운영 링크도 제거한다.
- 검증: `npx playwright test tests/audit-fixes.spec.mjs --workers=1`과 `node --test callta-retired/worker.test.mjs`. 기존 버전에서 4개 결함 재현 후 수정 버전에서 통과.
- 배포: 머지 버전의 `npm run build`, `npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main`, `npx wrangler deploy --config callta-retired/wrangler.jsonc`. 별도 자동 배포 설정 변경 없음. 공개 실측은 T-261004-013 체크포인트에 연결한다.

## 살아있음 1.0.6 출시 안내 준비 (T-261012-009)

- 진입: `/privacy-stillhere/`와 하단의 `/support-stillhere/` 링크.
- 기대: 계정 없는 초대·확인 코드 연결, 암호문 중계와 처리 정보, 7일 메시지·30일 미사용 보관함 만료, 연결 해제와 구버전 Drive 안내가 함께 표시된다.
- 근거: StillHere main `21bc7d522821813dd9b9e53f9cb7919a4398ff95`의 relay 제한·수신 확인·삭제 처리와 연결 화면. `npm run build` 통과. 2026-10-13 Aside 로컬 미리보기에서 두 페이지 문구·레이아웃·페이지 간 링크 확인.
- 공개 반영: 미실행. 현재 공개 페이지는 1.0.5 기준이다. 이 PR은 출시 자료 준비이며, 공개 안내 배포는 사용자 확인 후 기존 Pages 배포 경로로 수행한다.

## 대표 소개 주소 통일 — T-261017-024

회사 메뉴의 대표 소개는 `/founder/`로 연결한다. 작업장 메뉴에서 대표 소개로 이동해도 같은 정본을 연다. 390/1440px에서 한국어·EN 전환과 앵커 이동을 확인한다. 공개 배포 뒤 새 canonical·자산·통합 사이트맵·옛 root/index 301·기존 제품 지원 주소를 실측한다. 세부 배포와 회귀 경로는 [site-release.md](site-release.md)의 대표 소개 절을 따른다.

## 공개 경로 통합 — T-261017-028

- 진입점: 공통 둘러보기 → 제품 사용 안내(`/product/`) 또는 단백질(`/protein/`). 홈 앱 카드 → 앱 안내·지원(`/apps/dutchpay/`, `/apps/memoyo/`, `/apps/yakmukja/`). 제품 사용 안내 → 첫이름(`/cheotireum/`), 한장상호(`/sangho/`), 천원 토정비결(`/tojeong/`). 로그인 없이 확인한다.
- 조작: 가이드 한국어/English 선택 → 새로고침 → 다른 브릿지 링크. 단백질 검색·필터·3D 열기/닫기. 앱 지원 EN 선택 → 새로고침 → 한국어 복귀 → 웹 버전·개인정보 링크 확인. 서비스 안내에서 예시·입력 버튼과 기존 내역 링크 확인. 거래 진입은 목적지 확인까지만 진행한다.
- 기대: 가이드·단백질·앱 지원·서비스 안내가 회사 canonical과 통합 sitemap을 쓴다. 가이드 자산과 언어 선택이 유지된다. 이전 product·protein 루트는 query를 보존해 301 이동한다. 앱 웹 버전은 기존 founder origin을 쓴다. 거래 화면은 기존 origin을 쓴다. 토정비결의 실제 판매는 활성화하지 않는다. 종료 서비스는 410을 유지한다.
- 자동 근거: `workshop-router/*.test.mjs`, `workers/product-docs/worker.test.mjs`(claude-automations), `tests/public-paths.spec.mjs`, `tests/header-navigation.spec.mjs`, `tests/protein.spec.mjs`, 필수 전체 candidate 화면 검사. 최종 실행 결과·커밋·배포 readback은 T-261017-028 체크포인트와 PR에 기록한다. 실제 결제·OTP·주문 생성·검색엔진 재색인은 확인하지 않는다.
- 초기 언어 선택 회귀: 홈 앱 카드로 진입한 뒤 번역 모듈 로드를 지연하고 첫 EN 클릭을 확인한다. 저장 KO보다 초기 EN, 저장 EN보다 초기 EN→KO의 마지막 선택이 우선한다. 저장소를 사용할 수 없어도 현재 페이지의 첫 선택은 반영한다. `tests/public-paths.spec.mjs`의 `first language choice` 3개가 이 순서를 검사한다. 대표소개 core 사본에도 같은 초기화 변경을 적용한다.

## 초소 링크 정리 — T-261019-026

- 초소는 2026-10-18 볼칸 정리(T-261018-002)로 닫혔다. `choso.kangdaejong.com`·`queue.kangdaejong.com`은 530을 돌려준다. 서비스를 다시 켜지 않는다.
- 홈 공개 채널 배너(`SocialBanner`)의 초소 카드, 공통 둘러보기(`public/mb-components.js`)의 「초소」·「운영 정의」, `/system/`의 「초소 둘러보기」·「운영 정의 읽기」 링크를 제거했다. 공통 헤더를 쓰는 작업장·founder 화면도 배포 뒤 같이 바뀐다. 쓰지 않게 된 EN 사전 항목도 지웠다.
- 확인: 홈 배너 11개 채널, 둘러보기 13개 링크, `/system/` 본문에 초소 링크 없음. `npm run verify:shared-header`의 「retired choso menu stays absent」와 `tests/header-navigation.spec.mjs`·`tests/social-banner.spec.mjs`·`tests/site-renewal.spec.mjs`가 재유입을 막는다.
- 남긴 것: 옛 `/#choso` 주소용 앵커 별칭, `public/brand/sites.json`의 초소 exception 기록, 작업장 글 속 초소 언급(링크 아님).

## 누르는 카드·메일 주소 복사·스크롤 리빌 — T-261025-009

- 출발: 인사이트 「바이브코더 필수 UI 용어 24가지」(2026-10-25)에서 고른 추천 1~3(대종님 「추천1~4 진행해줘」). 모양은 공용 톤 파일 `public/brand/current/tokens.css`(`.mb-press-card`·`.mb-toast`·`[data-mb-reveal]`, 시간 `--tone-reveal-ms` 400ms·`--tone-reveal-step` 80ms), 동작은 공용 머리글 파일 `public/mb-components.js`(`data-mb-copy-email`·`data-mb-reveal`)다. 회사 홈 배포 한 번으로 4면이 같은 부품을 쓸 수 있다.
- 진입점: `https://kangdaejong.com/` 로그인 없이.
- 조작·기대
  1. 「만드는 도구」에서 링크가 하나뿐인 카드(텔레그램 브릿지·입타·자비스)의 아무 곳이나 누른다 → 그 카드의 링크로 간다. PC 에서 올리면 회색이 한 단계 진해지고(`--bg-elev2`), 누르는 동안 0.98 로 작아진다. 키보드 초점은 카드 테두리 전체에 그린다. 링크가 여러 개인 첫이름·앱 카드는 그대로다(대표 링크를 정하면 같은 부품을 달 수 있다).
  2. (2026-11-20 T-261120-020: 홈의 「이야기를 나눠요」 칸을 빼서 이 단추는 홈에 없다. 동작은 공용 파일에 남아 있고 `tests/home-ui-interactions.spec.mjs` 가 시험용 단추로 검사한다.) 옛 조작 — 「이야기를 나눠요」의 「주소 복사」를 누른다 → 클립보드에 `minusbetastudio@gmail.com`, 화면 아래 토스트 「메일 주소를 복사했어요」가 3초 뒤 사라진다. 영어 화면은 「Copy address」·「Email address copied」. 복사가 막히면 「복사하지 못했어요. 이메일 보내기를 눌러 주세요」. Cloudflare 가 가린 mailto(`/cdn-cgi/l/email-protection#…`)도 풀어서 복사한다.
  3. 휴대전화에서 아래로 내린다 → 화면 밖에 있던 카드(도구·앱·전자책)가 들어올 때 아래에서 살짝 올라오며 나타나고, 함께 들어온 카드는 0.08초 간격으로 차례로 나온다. 첫 화면에 이미 보이던 카드는 그대로다.
- 효과·승인 경계: 읽기 전용(복사는 방문자 클립보드에만 쓴다). 동작 줄이기 설정·자동화 브라우저(`navigator.webdriver`)에서는 리빌을 하지 않는다 — 배포 뒤 화면 검사·전체 화면 캡처가 화면 밖 카드를 빈 칸으로 찍지 않게. 리빌을 시험할 때만 `navigator.webdriver` 를 끈다.
- 자동 근거: `tests/home-ui-interactions.spec.mjs`(12개). 2026-10-25 제우스 로컬 실측(Playwright 내장 크로미움 1228) — 전체 브라우저 시험 127개 중 123개 통과, 실패 4개(`digital-products` 2개, `one-page`·`site-renewal` 의 「브릿지 4개」 기대)는 origin/main 1e8e1ef 에서도 똑같이 실패하는 기존 실패다. `npm run verify:shared-header`·`verify:shared-footer`·`verify:dark-cards`·`verify:palette-copies`(직접 숫자 652 ≤ 기준선 652)·`verify:tone-pairs`·`test:site-release`·`live.mjs --candidate`(대상 1,075·미확인 0) 통과. 대표소개(ssamssae.github.io)도 같은 `data-mb-copy-email` 을 쓴다.
- 미확인·갱신 조건: 공개 배포 뒤 실제 화면·클립보드는 배포 뒤 다시 확인한다.

## Minus Beta Stats 개인정보 처리 안내 — T-261026-024

- 진입점: `/privacy-minusbeta-stats/`. Google 인증 플랫폼 OAuth 앱 「Minus Beta Stats」(프로젝트 `minusbeta-admob-reports`)을 '운영'으로 게시할 때 구글이 요구하는 개인정보처리방침 URL이다. 내부 도구라 홈 앱 목록(`src/data/home.ts`)에는 넣지 않는다.
- 기대 결과: h1 「Minus Beta Stats 개인정보 처리 안내」, admob.readonly 읽기 전용·AdMob 계정 번호와 날짜별 예상 수익·노출 수만 읽음·열쇠는 운영자 컴퓨터 한 대·요약은 비공개 gist·판매/제3자 공유 없음·서드파티 연결에서 끊기·문의 메일, canonical `https://kangdaejong.com/privacy-minusbeta-stats/`. 문안은 2026-10-26 대종님 승인 원문 그대로다.
- 검증: `tests/minusbeta-stats.spec.mjs`, 사이트맵 목록 `tests/audit-fixes.spec.mjs`. 라이브 응답은 배포 뒤 200 과 본문을 확인한다.

## T-261106-002 · 공개 제품 정보 갱신 (2026-11-06)

- 진입점: `/` 앱 목록, `/apps/dutchpay/`, `/ipta/`, `/support-stillhere/`, `/our-sai/`와 지원 페이지.
- 조작: 앱 카드와 스토어 링크 확인, 입타 운영체제별 다운로드 선택, 지원 안내 읽기.
- 기대: 공개 App Store 아이콘 9개, 나눠요 이름과 모임 도구 소개, Mac 0.1.31·Windows 0.1.30 링크, 살아있음 1.1.2 위치 설정, 우리 사이 1.1.1 우체통 연결 안내. 우리 사이 Android는 심사 중이므로 준비 중 표시 유지.
- 근거: 2026-11-06 iTunes lookup(한국 스토어 9개), GitHub ipta v0.1.31 실제 자산, Android Publisher 우리 사이 production IN_REVIEW. 아이콘 출처와 SHA-256은 `public/brand/products/catalog.json`.
- 검사: `npm run test:site-release`, `npm run build`, `npx playwright test tests/home-corrections.spec.mjs --grep "home corrections" --workers=1`; 실제 배포·이미지 해시·화면 결과는 T-261106-002 PR 및 `site-release-report/production/`.

## 할일요 개인정보 처리 안내 — T-261110-011

- 진입점: `/privacy-halilyo/` (App Store·Google Play 제출용 개인정보처리방침 URL). 앱 안 「개인정보 처리방침」(todo_app `assets/legal/privacy_ko.md`, T-261110-010)과 같은 내용이다. 홈 앱 목록 반영은 심사 통과 뒤 별도 단계라 이번에는 페이지만 더한다.
- 기대 결과: h1 「할일요 개인정보 처리 안내」, 기기 안 저장·계정 없음·백업 파일(JSON, 이용자가 고른 곳)·구글 드라이브 백업(drive.file 권한, Halilyo 폴더, 최신 7개)·AdMob 배너·광고 제거 구매·기기 알림·휴지통 30일·문의 메일.
- 검증: `tests/halilyo.spec.mjs`. 공개 배포(`npm run deploy:site`)는 대종님 승인 카드 뒤에 하고, 라이브 응답은 배포 뒤 여러 번 받아 200 을 확인한다.
- 사이트맵: canonical 이 경로와 같아 `dist/sitemap.xml` 에 자동으로 들어간다.

## 홈 첫 자리 후원 배너 · 인사이트 배너 이동 — T-261111-007

- 진입점: `https://kangdaejong.com/`. 본문 첫 자리(소개글 위)에 후원 사이트 배너(`src/components/ThroneBanner.astro`, 「심심한 부자 클럽 · 왕좌 뺏기」)를 표시한다.
- 조작: `왕좌 보러 가기`를 누르면 `https://rich.kangdaejong.com/` 으로 이동한다. 인사이트 배너(`InsightBanner.astro`)는 숨기지 않고 「만들며 배운 것」(`#books`) 책 목록 아래에 둔다 — `인사이트 모아보기`는 그대로 `/work/insights/` 로 간다.
- 기대: 320/390/1440px에서 가로 넘침 없이 첫 자리에 후원 배너, `#books` 안에 인사이트 배너 1개. EN 전환 문구는 `src/data/i18n-en.json` 4개 키.
- 검증: `tests/home-banners.spec.mjs`, `npm run verify:tone-pairs`(후원 배너도 공용 부품·톤 값만 쓰는지 본다). 공개 반영은 머지 뒤 `npm run deploy:site`.
- 배포 점검 목록: 새로 연 `rich.kangdaejong.com`(Pages `rich-kangdaejong`)과 `halilyo.kangdaejong.com`(Pages `halilyo`)이 `public/brand/sites.json`에 없어 `npm run deploy:site`의 배포 전 시험이 멈췄다(2026-11-11 아테나, `unregistered target`). 두 사이트를 `mode: exception`으로 등록했다. 새 Pages 프로젝트·도메인을 열면 같은 PR 흐름에서 `sites.json` 등록까지 한다.

## 낡은 정보 정리 — T-261111-023

- 진입점: `/support-stillhere/`, `/our-sai/terms/`, `/our-sai/privacy/`, `/` 우리 사이 행, `/privacy-malhaejwo/`. 로그인 없음. 공개 배포는 이 PR 범위 밖이다.
- 바뀐 문장
  1. 살아있음 지원: `대상 버전: 1.1.2` → `대상 버전: 1.1.4`. 1.1.2부터의 위치 동작 설명은 그대로다.
  2. 우리 사이 이용 안내: 테스트 준비 문구를 빼고, App Store 공개 버전 1.1.1과 고친 날 2026년 11월 11일을 적었다. 인앱 결제·구독·광고는 앱 코드에 없음을 적었다. 가격 숫자는 적지 않았다.
  3. 우리 사이 개인정보: `고친 날: 2026년 10월 30일 · 버전 1.1.0 기준` → `고친 날: 2026년 11월 11일 · 버전 1.1.1 기준`. 본문 처리 항목은 그대로다.
  4. 홈 우리 사이 `storeNote`: `iPhone · Android 준비 중` → `Android 준비 중`. 영어 키도 `Android 준비 중` → `Android in preparation`.
  5. 말해줘 개인정보: 대상을 `Android 앱 1.0.0`으로 바꾸고 iPhone·iCloud·App Store 설명을 뺐다. 적용일 2026년 11월 1일 옆에 고친 날 2026년 11월 11일을 적었다.
- 검증(2026-11-11 desktop3060ti, node v22.22.2): `npm run build` 통과(39 pages, site release checks passed). `verify:tone-pairs`·`verify:palette-copies`·`verify:shared-header`·`verify:shared-footer`·`verify:dark-cards` 통과. Playwright 9개 중 1개(sitemap, 브라우저 없음)만 통과. 나머지 8개는 브라우저가 뜨지 않아 실패했다. 오류 한 줄: `chrome-headless-shell: error while loading shared libraries: libnspr4.so: cannot open shared object file`. 브라우저 문장은 이 노드에서 확인하지 못했다. 배포(`npm run deploy:site`)는 하지 않는다.

## 우리 사이 이용 안내 「연결과 보관」 — T-261111-044

- 진입점: `/our-sai/terms/` 「연결과 보관」. 로그인 없음. 공개 배포는 이 PR 범위 밖이다.
- 조작: 이용 안내를 열어 「연결과 보관」만 읽는다.
- 기대: 1.1.1의 새 연결은 휴대폰에 기록을 두고 암호화한 내용만 우리 사이 우체통 서버로 주고받는다. 그 연결에는 Google 계정과 Drive 공간이 필요하지 않다. 동기화에는 인터넷이 필요하고, 없으면 휴대폰에 보관했다가 다시 연결되면 보낸다. 상대 앱이 옛 버전이면 그동안 Google 계정, Drive 공간과 인터넷으로 주고받는다. 이미 Drive로 연결된 두 휴대폰이 우체통으로 옮기기를 마치면 연결을 유지한 채 동기화에는 Drive를 쓰지 않는다. 그 다음 두 문장(전송·알림 지연, 기기·키 분실 시 복구 불가)은 그대로다.
- 근거: our-sai `github/main` `9a8a3861a93bc003c9ae0f56c5a376eec1e1745e` (`pubspec.yaml` 19행 `1.1.1+15`). `README.md` 8–10행, `lib/api.dart` 130–135·186–198행, `lib/sync/transport_copy.dart` 26–31행, `lib/sync/connection_page.dart` 165행, `lib/sync/relay_connection_page.dart` 41·461–463행, `lib/sync/relay_migration.dart` 15–34·158–175행, `lib/sync/sync_engine.dart` 23–29행. 이 클론의 `origin`은 mac-mini라 `origin/main`이 없다. GitHub `github/main`을 읽었다.
- 검증(2026-11-11 desktop3060ti, node v22.22.2): `npm run build` 통과(39 pages, site release checks passed). `verify:tone-pairs`·`verify:palette-copies`·`verify:shared-header`·`verify:shared-footer`·`verify:dark-cards` 통과. `npx playwright test tests/life-apps.spec.mjs tests/public-paths.spec.mjs --workers=1` 은 17개 모두 실패했다. 브라우저가 뜨지 않았다. 오류 한 줄: `chrome-headless-shell: error while loading shared libraries: libnspr4.so: cannot open shared object file`. 화면 문장은 확인하지 못했다. 빌드 결과 `dist/our-sai/terms/index.html`에 고친 문장이 있다. 배포는 하지 않는다.

## 사다리요 처리방침 대상 문구 — T-261111-040

- 진입점: `/privacy-sadariyo/`. 로그인 없음. 주소는 그대로다. Google Play `com.daejongkang.sadariyo`가 이 주소를 개인정보처리방침으로 건다. 공개 배포(`npm run deploy:site`)는 이 PR 범위 밖이다.
- 조작: 쪽을 열어 적용 줄과 기기 저장 문단만 읽는다.
- 바뀐 문장
  1. `적용일: 2026년 10월 12일 · 대상: iPhone·Android 앱 1.0.0` → `적용일: 2026년 10월 12일 · 고친 날: 2026년 11월 11일 · 대상: Android 앱 1.0.0`
  2. `휴대폰 자체 백업(iCloud·Google 백업)` → `휴대폰 자체 백업(Google 백업)`
- 그 밖 문장은 그대로다. `src/data/i18n-en.json`에는 이 한국어 문장과 완전 일치하는 키가 없어 영어 짝은 고치지 않았다.
- 근거: 사다리요 `origin/main` `e184bdf59f53d6ddbd54dd7615fe75d6be00cc44`의 `pubspec.yaml` 6행 `version: 1.0.0+1`(표시 판 번호 1.0.0, versionCode 1). 구글 플레이 공개 페이지 HTML의 앱 정보 칸도 `1.0.0`, 업데이트 `2026. 10. 12.`. 아이폰 앱 미공개는 2026-11-11 아폴론 iTunes 조회 0건(이 작업에서 iTunes는 다시 조회하지 않음).
- 검증(2026-11-11 wsl, node v24.15.0, 22:34 KST): `npm run build` 통과(39 pages, site release checks passed). `verify:tone-pairs`·`verify:palette-copies`·`verify:shared-header`·`verify:shared-footer` 통과. `verify:dark-cards`는 빌드 전 1회 `run npm run build first`로 실패했고, 빌드 뒤 재실행은 통과(40 pages). `npx playwright test tests/sadariyo.spec.mjs tests/audit-fixes.spec.mjs tests/public-paths.spec.mjs --workers=1` 18개 통과(4.0m, exit 0). 빌드 결과 `dist/privacy-sadariyo/index.html`에 고친 두 문장이 있다. 배포는 하지 않는다.

## 사다리요 처리방침 쪽 복구 — T-261113-022

- 진입점: `/privacy-sadariyo/` 를 다시 만든다. T-261111-064(PR #233)의 보관을 `git revert` 로 되돌렸다(페이지·시험·`testIgnore`·사이트맵 경로 목록·404 시험 원복).
- 이유: 2026-11-13 11:22 KST Google Play 메일 「조치 필요: 앱이 Google Play 정책을 준수하지 않음(사다리요)」 — 「URL provided https://kangdaejong.com/privacy-sadariyo/ … HTTP server is returning 404」, 기한 2026-12-12. 게시 중단한 앱도 Play Console 에 남아 있으면 구글이 처리방침 주소를 계속 검사한다.
- 규칙: Play Console 에서 앱을 **삭제**하기 전에는 그 앱의 처리방침 쪽을 내리지 않는다. 게시 중단만으로는 부족하다.
- 공개 반영: 아테나 수동 `npm run deploy:site`. 그 뒤 Play Console 앱 콘텐츠 → 개인정보처리방침 재저장 → 게시 개요에서 검토 전송.
- 검증: `npm run build`, `npx playwright test tests/sadariyo.spec.mjs tests/audit-fixes.spec.mjs --workers=1`. 라이브는 캐시 우회 주소(`?cb=…`)로 200 을 본다 — 2026-11-13 캐시 응답은 200, 원 서버는 404 였다.
- 2026-12-27 집 안에서만 쓰는 하위 주소: 공개 파일인 `sites.json` 에 적지 않고, 배포하는 컴퓨터의 `~/.config/kangdaejong-com/private-hosts.json`(`{"주소": "이유"}`)에 적는다. 거기 없는 새 주소는 전처럼 배포를 막는다(T-261227-008).
- 2026-11-13 배포 막힘 대응(같은 티켓): 같은 날 연 `https://board.kangdaejong.com/`(아이패드 차례판, 아테나 터널, T-261113-013)이 `public/brand/sites.json` 에 없어 `deploy:site` 가 업로드 전에 멈췄다(`unregistered target: https://board.kangdaejong.com/ (cloudflare-dns)`). `mode: exception` 내부 서비스로 등록했다.

## 홈 「이야기를 나눠요」「잠깐 쉬어가기」 삭제 — T-261120-020

- 출발: 대종님 2026-11-20 「이야기를나눠요 잠시쉬어가기 그냥 없애자 이야기는 아래쪽에 중복있잖아 버튼」. 같은 날 공용 꼬리말(T-261120-015)에 메일 링크와 SNS 아이콘 줄이 들어가 연락 칸이 겹쳤다.
- 바뀐 것: `src/pages/index.astro` 의 `#contact` 구역(이메일 보내기·주소 복사·SNS 글 링크 줄·「잠깐 쉬어가기」 접는 상자)을 뺐다. `SocialBanner.astro`·`MoodCorner.astro` 와 그 시험 2개는 `_retired/` 로 옮겼다.
- 진입점: `https://kangdaejong.com/` 로그인 없이.
- 조작·기대
  1. 첫 화면을 맨 아래로 내린다 → 「만들며 배운 것」(전자책·인사이트 띠) 다음에 왕관 그림, 그 아래 공용 꼬리말이 바로 온다. 「이야기를 나눠요」「잠깐 쉬어가기」는 없다.
  2. 머리말의 「연락」을 누른다 → 주소가 `#contact` 로 바뀌고 꼬리말(메일 링크·SNS 아이콘)로 내려간다.
  3. 옛 주소 `/#company`·`/#choso` 로 연다 → 첫 화면 맨 아래(왕관 그림 위)로 내려간다.
- 자동 근거: `npm run verify:homepage-renewal` 의 「contact lives in the shared footer and the #contact anchor still lands」 검사, `tests/home-ui-interactions.spec.mjs`·`tests/theme-lang-layout.spec.mjs`.
- 미확인·갱신 조건: 공개 배포 뒤 실제 화면은 배포 뒤 다시 확인한다.

## 쉬운 글 검사기 개인정보 처리 안내 — T-261122-018

- 진입점: `/privacy-easy-writing/` (크롬 웹스토어 제출용 개인정보처리방침 URL). 확장 원본은 비공개 저장소 `ssamssae/chrome-extensions-dev` 의 `easy-writing/`, 쪽 초안은 `store/easy-writing/privacy-easy-writing.astro` 다. 홈 목록 반영은 웹스토어 심사 통과 뒤 별도 단계라 이번에는 쪽만 더한다.
- 기대 결과: h1 「쉬운 글 검사기 개인정보 처리 안내」, 아이콘을 누른 탭에서 그때만 고른 글을 읽음·컴퓨터 밖으로 보내지 않음·저장 안 함·activeTab·scripting 권한 설명·광고와 결제 없음·문의 메일.
- 검증: `tests/easy-writing.spec.mjs`, `tests/audit-fixes.spec.mjs` 사이트맵 목록. 확장 쪽 약속은 확장 저장소 `tests/easy-writing.test.js` 「개인정보 약속을 코드로 잠근다」가 잠근다.
- 공개 배포: 대종님 승인 카드(2026-11-22 「승인 (①②③ 전부)」) 뒤 `npm run deploy:site`.

## 쉬운 글 검사기 홈 카드 — T-261122-018

- 근거: 대종님 2026-11-27 14:4x KST 승인 카드 「승인」. 원문 그대로 쓴다 — 이름 「쉬운 글 검사기」, 한 줄 소개(스토어 요약), 이용 정보 「무료 · 광고 없음 / 크롬 확장(PC) / 가입 없이 사용」, 단추 「크롬 웹스토어에서 받기」(`https://chromewebstore.google.com/detail/annognjibpjomgopeakkbcnbabgpbpol`), 스토어와 같은 「가」 아이콘. 확장은 웹스토어에 0.1.0 으로 공개돼 있다.
- 진입점: `/#projects` → 「만드는 도구」 → 「자비스」 다음, 「첫이름」 앞의 한 줄 카드(옛 복붙 정리기 자리와 같은 `.text-tool-card`). 카드 어디를 눌러도 웹스토어로 간다(`.mb-press-card`).
- 아이콘: (처음) 확장 저장소 `easy-writing/icons/icon128.png`(442ee64, SHA256 `c0134987…`, 「가✓」) → 96/192px WebP. **T-261129-055 부터 홈 아이콘은 「쉬」 한 글자 그림**(아래 「홈페이지 글자 아이콘 6개 비율 통일」 절). 크롬 웹스토어 아이콘은 「가✓」 그대로다. 카탈로그 id `easy-writing`. 이용 정보는 `src/data/product-facts.json` 에도 같은 값으로 둔다.
- 기대 결과: 이미지 아이콘은 쉬운 글 검사기를 포함해 13개다(당시. T-261129-055 뒤 홈 전체 24개). 390/1440px 에서 칸이 넘치지 않는다. EN 전환 시 「쉬운 글 검사기 · Easy Writing Checker」·「Get it on the Chrome Web Store」로 바뀌고 한국어로 돌아오면 원문을 되살린다.
- 검증: `tests/easy-writing.spec.mjs`(홈 카드), `tests/theme-lang-layout.spec.mjs`, `tests/home-tone.spec.mjs`, `tests/home-ui-interactions.spec.mjs`.
- 공개 배포: 머지 뒤 아테나가 `npm run deploy:site`.

## 통역요 개인정보 처리 안내 — T-261127-014

- 진입점: `/privacy-tongyeokyo/` (Google Play `com.daejongkang.tongyeokyo` 개인정보처리방침 URL). 홈 목록 반영은 하지 않고 쪽만 더한다.
- 글: 대종님 2026-11-27 21시대 승인 카드 「통역요 안드로이드 1.0.0을 플레이에 정식 출시할까요?」의 「[공개될 글 4] 처리방침 페이지 전문」을 글자 그대로 옮겼다(첫 줄 = h1, 소제목 7개 = h2, `- ` 두 줄 = 목록). 글을 고치려면 새 승인을 받는다.
- 기대 결과: h1 「통역요 개인정보 처리 안내」, 폰 안 받아쓰기·번역(대화 소리·글 안 보냄)·구글 ML Kit 가 보내는 설치 식별자·진단 기록·기기 저장·네트워크·마이크 권한·문의 메일, canonical `https://kangdaejong.com/privacy-tongyeokyo/`.
- 검증: `tests/tongyeokyo.spec.mjs`, `tests/audit-fixes.spec.mjs` 사이트맵 목록.
- 공개 배포: 머지 뒤 아테나가 `npm run deploy:site`.

## 홈페이지 글자 아이콘 6개 비율 통일 — T-261129-055

- 근거: 대종님 2026-11-29 23:5x KST 승인 카드 「승인 (추천)」(원문 `~/reports/T-261129-055/site-card-20261129.txt`, 볼칸). 「토스 미니앱 글자 크기가 전부 달라」「모바일앱도 크기 다른 아이콘 전부 통일」「쉬운글검사기 아이콘이 한 글자가 아니네」.
- 기준: 약먹자 「약」 그림의 글자 높이 = 칸의 59%. 그림 크기는 192px 별칭 그림을 재서 판정(긴 변이 3%p 넘게 다르면 다시 그림). 측정 표 = 볼칸 `~/reports/T-261129-055/result.md`.
- 바꾼 6개(바탕색은 그대로):
  - 통역요 「통」 48% → 59% (옛 그림 = 안드로이드 런처 192px. 앱 런처 아이콘은 그대로).
  - 천원 토정비결 「천」 44% → 59% · 우리 결혼 지원금 「우」 43% → 59% · 우리 아기 지원금 「우」 43% → 59% · 글방 「글」 43% → 58% — 지금까지 그림 없이 CSS 글자 표식(`.app-letter--icon`)이었다. 공용 목록(`catalog.json`)의 글자 표식 예외(`exception`)를 빼고 그림을 등록했다. `home.ts` 의 `letterColor` 는 뺐다.
  - 쉬운 글 검사기 「가✓」 51% → 「쉬」 59% (앱 이름 첫 글자 규칙). 크롬 웹스토어 아이콘은 「가✓」 그대로(스토어 교체는 별도 승인).
- 그대로 둔 것: 나머지 15개는 이미 같은 도구로 그린 그림이다. 노래찾기 「노」·모여요 「모」(높이 50%)는 납작한 글자라 같은 도구로 다시 그려도 같다. 천원 토정비결 바탕은 첫이름과 같은 파랑(#2F6FEB)이라 토스 미니앱 칸 1·2번이 같은 색이다 — 색은 이번에 안 바꿨다.
- 파일: 원본 `public/product-icons/<id>-<sha8>-1024.png`(gen.py, 첫이름 #271 과 같은 방식) → `-96.webp`·`-192.webp`(PIL lanczos, q90, RGB). 공개 별칭 `public/brand/products/<id>.webp`·`@2x.webp` 는 `prepare.mjs` 가 같은 바이트로 다시 만든다. 옛 원본(`tongyeokyo-5c6fc4af-*`, `easy-writing-c0134987-*`)은 지우지 않고 남겼다.
- 진입점: `/` → 「토스 미니앱」 8칸 · 「생활에 가까운 앱」 통역요 · 「만드는 도구」 쉬운 글 검사기 한 줄 카드. 로그인 없이 확인한다.
- 기대 결과: 홈 이미지 아이콘은 24개(토스 8·모바일 13·만드는 도구 3)다. 토스 미니앱 칸 글자 표식은 0개다. 390/1440px 에서 칸이 넘치지 않는다. EN 전환 뒤에도 같은 그림이다.
- 검증: `tests/home-sections.spec.mjs`(토스 8칸 그림·글자 표식 0), `tests/theme-lang-layout.spec.mjs`(아이콘 24개·별칭·2x), `tests/easy-writing.spec.mjs`(카드 아이콘 주소), `npm run build` 의 공용 목록 출처 해시 검사.
- 공개 배포: 머지 뒤 아테나가 `npm run deploy:site`. 배포 뒤 운영 주소 그림 6개(`/brand/products/<id>.webp`) 200 을 확인한다.

## 만드는 도구 한 글자 아이콘·공개 저장소 4개 더하기 — T-261130-005

- 근거: 대종님 2026-11-30 01:3x KST 텔레그램 「근데 왜 홈페이지에 윈도우 그 불끄는거 있잖아 LED 끄는 거 그 프로그램은 왜 안 보이던데 프로젝트에서」「그리고 그럼 풀 프로젝트들 도구들 아이콘도 최근에 바꾼 아이콘으로 바꿔줘 안 바껴 있으면」, 같은 날 범위 추가(공개 저장소 mac-hands·windows-hands·live-subtitle 도 올리고, 빠짐을 잡는 검사를 둔다).
- 아이콘(공용 목록 `catalog.json`, 그림 = `letter_icon.py make`, 모두 `check` 통과):
  - 바꾼 2개: Grok Bot 브릿지 영문 글자 타일 → 「봇」(바탕 = 옛 타일 실측색 #7D57C1. 브릿지 묶음은 엔진 이름 첫 글자 그·코·클·커인데 「그」는 Grok 과 겹친다) · Local 브릿지 글자 표식 예외 「>_」 → 「로」(Local → 로컬, 바탕 #795548 새로 고름).
  - 새로 4개: LED 스위치 「L」 #0A84FF(앱 테마색) · 맥 손 「맥」 #48484A · 윈도 손 「윈」 #0067C0 · 실시간 자막 「자」 #2163EB(앱 실제 아이콘 make-icon.swift 와 같은 글자·색).
  - 그대로 둔 것: 나머지 25개는 이미 한 글자 그림이다. 폰 앱 12개는 홈 그림 출처 파일이 각 앱 저장소 기본 가지의 지금 아이콘과 같은 파일(git blob 대조)이다.
- 진입점: `/` → 「만드는 도구」 한 줄 카드 4개 추가(입타 다음, 쉬운 글 검사기 앞). LED 스위치 단추 = GitHub 릴리스 v2.0.0, 나머지 3개 = 저장소(릴리스 없음). 「텔레그램 브릿지 설치·시연」 펼침의 Grok Bot 타일은 「봇」. Local 브릿지는 작업장(`/work/products/`)에만 나온다.
- 재발 방지: `scripts/check-catalog-public-repos.mjs` — 공개 저장소 목록(JSON, 파일 인자나 표준 입력)을 받아 catalog 항목의 `repo` 칸이나 `scripts/catalog-public-repos-ignore.json`(이유 필수)에 없는 저장소 이름을 내고 종료 1. 스크립트는 네트워크를 부르지 않는다.
  `gh repo list ssamssae --visibility public --limit 200 --json name | npm run --silent verify:catalog-public-repos`
- 기대 결과: 홈 이미지 아이콘 28개(토스 8·모바일 13·만드는 도구 7), `#projects .project-card` 8개. 390/1440px 에서 칸이 넘치지 않는다. EN 전환 뒤 「LED 스위치 · LED Switch」「Download on GitHub」 등으로 바뀌고 한국어로 돌아온다.
- 검증: `tests/home-sections.spec.mjs`(새 카드 4개·「봇」 타일), `tests/theme-lang-layout.spec.mjs`(아이콘 28개·별칭·2x), `tests/one-page.spec.mjs`(카드 8개), `tests/home-tone.spec.mjs`(EN 화면 한글 허용 이름), `node --test tests/catalog-public-repos.test.mjs`, `npm run build` 의 출처 해시 검사.
- 공개 배포: 머지 뒤 아테나가 `npm run deploy:site`. 배포 뒤 운영 주소 그림 6개(`/brand/products/<id>.webp` 와 2배 그림) 200 을 확인한다. 작업장은 빌드할 때 운영 목록을 읽으므로 daejong-page 를 다시 빌드해야 Local 브릿지 「로」·Grok Bot 「봇」이 작업장에도 보인다.

## 문 연 약국 개인정보 처리방침 쪽 — T-261216-128

- 근거: 대종님 2026-12-16 텔레그램 「진행해 그리고 약국은 구글에 올려보자 먼저」. 구글플레이는 모든 앱에 방침 주소를 요구한다.
- 진입점: `/privacy-yakguk/` (Google Play `com.daejongkang.yakguk` 방침 주소, 앱 아래쪽 「개인정보 처리방침」 단추). 홈 목록에는 아직 넣지 않는다.
- 기대 결과: 모으는 정보 없음 · 인터넷·위치 권한 없음 · 고른 지역만 폰에 저장 · 자료 출처 · 정부 앱 아님 · 문의 메일.
- 검증: `node --test tests/privacy-yakguk.test.mjs`, `tests/audit-fixes.spec.mjs` 사이트맵 목록.
- 공개 배포: 머지 뒤 `npm run deploy:site`.

## 공개 도구에 목소리 변조(윈도·맥) 더하기 — T-261216-140

- 근거: 대종님 2026-12-16 23:3x KST 텔레그램 「목소리변조 맥판도 같이 올리기 가능? 지금 그리고 홈페이지에 윈도우 전용프로그램 맥 전용프로그램도 윈도우 맥용 둘다 만들어서 둘다 올리고싶어 짝 맞게」.
- 자리: `/products/` 「공개 도구」 입타 다음 줄, `/now/`. 정본 = `catalog.json` `voice-mask`(아이콘 「목」 #3182F6 = 앱 아이콘과 같은 글자·색).
- 「받기」 = https://github.com/ssamssae/voice-mask/releases/latest (윈도 exe · 맥 dmg).
- 확인: `/products/` 에서 「목소리 변조」 줄에 `Mac · Windows` 가 보이고 「받기」가 릴리스로 간다.

## 토스 계산기 10개와 바닥글 해 — T-261217-015

- 사전 조건: 로그인 없음. 로컬은 `npm run build` 뒤 빌드 결과를 연다.
- 진입점: `/products/#miniapps`. 정본 = `public/brand/products/catalog.json` 의 `dallyeok-toss` · `nalja-toss` · `manai-toss` · `geuljasu-toss` · `peosenteu-toss` · `jeokgeum-toss` · `daechuliza-toss` · `pyeongsu-toss` · `hakjeom-toss` · `sireop-toss`.
- 조작: 제품 쪽에서 이름과 그림을 보고 「토스에서 열기」를 누른다. 바닥글은 모든 공용 쪽 맨 아래다.
- 기대 결과: 열 줄이 이름·그림과 함께 보이고, 단추는 `https://tossminiapp.com/d/` 해당 주소로 간다. 바닥글 저작권은 `© 마이너스베타스튜디오. All rights reserved.` 라서 해가 없다. 통신판매업 신고번호의 2026 은 그대로다.
- 검증: `npm run build`, `node scripts/verify-catalog.mjs`, `npm run verify:i18n-coverage`, `node --test tests/check-catalog-toss-live.test.mjs`, `node --test tests/site-release/catalog.test.mjs`. 화면 사진은 `~/reports/T-261217-015/shots/`.
- 재발 방지: `scripts/check-catalog-toss-live.mjs` 는 네트워크를 부르지 않는다. 200 이고 우리 이름인데 목록에 없으면 한 줄씩 적고 종료 1. `npm run build` 에는 넣지 않는다.
- 공개 배포: 머지 뒤 아테나. 이 PR 은 no-auto-merge.

## 컴퓨터 프로그램 윈도·맥 짝 맞추기 — T-261216-141

- 근거: 대종님 2026-12-16 23:3x KST 텔레그램 「…홈페이지에 윈도우 전용프로그램 맥 전용프로그램도 윈도우 맥용 둘다 만들어서 둘다 올리고싶어 짝 맞게」.
- 자리: `/products/` 「공개 도구」, `/now/`. 정본 = `catalog.json` `led-switch`(맥판 2.1.0)·`live-subtitle`(윈도판 1.0.0)·`bridge-local`(윈도 지원 0.3.0). 세 릴리스가 공개된 뒤에 표기를 바꿨다.
- 기대 결과: LED 스위치·실시간 자막 줄에 `Mac · Windows`, Local Telegram Bridge 줄에 `Mac · Linux · Windows` 가 보인다. LED 스위치 「받기」는 최신 릴리스로 간다.
- 검증: `node --test tests/site-release/catalog.test.mjs`, `npm run build`, `npm run verify:i18n-coverage`.

## 이번 주 토스 앱 3개 — T-261218-036

- 사전 조건: 로그인 없음. 로컬은 `npm run build` 뒤 빌드 결과를 연다.
- 진입점: `/products/#miniapps`. 정본 = `public/brand/products/catalog.json` 의 `juhyu-toss` · `sadae-toss`. 문 연 약국은 아래 「문 연 약국은 듬뿍 안의 칸」을 본다.
- 조작: 제품 쪽에서 이름과 그림을 보고 「토스에서 열기」를 누른다.
- 기대 결과: 두 줄이 이름·그림과 함께 보이고, 단추는 `https://tossminiapp.com/d/juhyu` · `https://tossminiapp.com/d/sadae` 로 간다. 첫 화면 대표 제품은 그대로다.
- 순서: 주휴수당 계산기 `order` 81, 4대보험 계산기 82. 실업급여 계산기 80 다음이다.
- 검증: `npm run build`, `node scripts/verify-catalog.mjs`, `npm run verify:i18n-coverage`, `node --test tests/site-release/catalog.test.mjs`. 화면 사진은 `~/reports/T-261218-036/shots/`.
- 공개 배포: 머지 뒤 아테나. 이 PR 은 no-auto-merge.

## 문 연 약국은 듬뿍 안의 칸 — T-261222-039

- 근거: 대종님 2026-12-23 「문연약국은 내리고 테란 안에 문연약국으로 열거다」. 토스 미니앱 「문 연 약국」은 2027-01-22 에 닫힌다.
- 진입점: 홈 「잡탕 모음」, `/products/#misc`, `/now/`. 정본 = `catalog.json` 의 `yakguk`(kind `web`).
- 기대 결과: 이름을 누르면 듬뿍 웹의 약국 칸 `https://terran.kangdaejong.com/yakguk/` 이 열린다(홈·제품 쪽은 `?src=kdj-shelf` 가 붙는다). `/products/` 의 한 줄 설명 끝에 「「듬뿍」 안에 있어요.」가 보인다. 토스 미니앱 수는 1(듬뿍)이다.
- 검증: `node --test tests/site-release/catalog.test.mjs tests/site-release/yakguk-terran.test.mjs`, `npm run build`, `npm run verify:i18n-coverage`.

## 앱인마이너스베타 개인정보처리방침 쪽 — T-261220-111

- 근거: 대종님 2026-12-20 텔레그램 「101 102 는 그록워커 시켜서 해」. 모음앱 첫 스토어 제출 전에 공개 방침 주소가 필요하다. 초안 = `ssamssae/app-in-minusbeta` origin/main `docs/store/privacy-ko.md`.
- 진입점: `/privacy-app-in-minusbeta/` (스토어 제출용 개인정보처리방침 URL). 홈 목록에는 넣지 않는다. 앱 안 연결은 T-261220-102.
- 기대 결과: h1 「듬뿍 개인정보처리방침」(옛 이름 앱인마이너스베타 → 테란 → 듬뿍, T-261223-046), 회원가입 없이 기기에서 처리·따로 적은 기능 말고는 운영자 서버로 안 보냄·도구 표(홈·글자 수 … AI 초대장)·AI 초대장이 보내는 정보와 지우는 법(T-261224-023)·문의 메일 `minusbetastudio@gmail.com`·시행일, canonical `https://kangdaejong.com/privacy-app-in-minusbeta/`.
- 검증: `node --test tests/privacy-app-in-minusbeta.test.mjs`, `npm run build`.
- 공개 배포: 머지 뒤 자동 배포. 이 PR 은 no-auto-merge.

## 서점에서 파는 전자책 2권 — T-261223-016

- 근거: 2026-12-18 출간. 12/23 에 예스24·알라딘·리디 책 쪽을 직접 읽어 판매 중·제목·정가(4,900원·5,900원)를 확인했다. 교보문고는 12/30 에 두 권 다 올라와 상품 쪽을 확인하고 넣었다(T-261229-011). 직접 판매는 하지 않는다(e퍼플 문의 22906 답).
- 진입점: `/books/ai-app-shift-worker/` · `/books/five-computers-one-assistant/`, 홈 로고 선반과 `/products/#misc`. 정본 = `src/data/new-books.mjs`(서점 주소·정가·ISBN) · `catalog.json`(목록 줄).
- 조작: 책 소개 쪽 「서점에서 사기」의 로고를 누른다. 로고 단추는 듬뿍 앱 가게 단추(`.tb-stores`)와 같은 부품이다.
- 기대 결과: 그 서점의 책 쪽이 열린다. 구조화 자료(Book)에 서점별 Offer 네 줄이 있다. 「준비 중」 글이 없다.
- 검증: `npm run build`, `npm run verify:catalog`, `npm run verify:i18n-coverage`, `node --test tests/site-release/ebook-stores.test.mjs`, `npx playwright test tests/ebook-stores.spec.mjs`.

## 올인원 앱 이름 「듬뿍」 — T-261223-046

- 근거: 대종님 2026-12-23 승인 카드. 올인원 앱 이름을 「테란」에서 「듬뿍」(Deumppuk)으로 바꿨다. 뜻 = 도구를 듬뿍 담은 앱.
- 진입점: 홈 첫 제품 칸, 머리·바닥글 메뉴, `/products/`, `/terran/`, `/privacy-app-in-minusbeta/`, `/support-deumppuk/`, `/support-stillhere/`, `/stillhere/join/`.
- 기대 결과: 손님이 보는 글과 읽기 이름, 영어 화면, 3D 폰 그림(`/product-3d/trio.webp`·`terran.webp`)에 「테란」·「Terran」이 없다. 문장 속에서 헷갈리는 자리는 「듬뿍 앱」이나 낫표로 쓴다.
- 그대로 두는 것: 제품 id `terran`, 주소 `/terran/`·`https://terran.kangdaejong.com/`·`https://tossminiapp.com/d/terran`, 방침 주소, 파일·CSS 이름, 코드 주석.
- 지원 쪽: 새 주소 `/support-deumppuk/`. 옛 주소 `/support-terran/` 은 `public/_redirects` 가 301 로 넘긴다. 로컬 `astro preview` 는 `_redirects` 를 따르지 않아 옛 주소가 404 다.
- 3D 폰 그림: 듬뿍 웹 첫 화면을 390x844 3배로 찍고 `scripts/blender/phones.py` 로 다시 그렸다(1800x1400·900x1300, 128샘플). 그림은 테두리에 맞춰 자르고 WebP quality 86 으로 줄였다.
- 검증: `npm run test:site-release`, `node --test tests/support-deumppuk.test.mjs tests/terran-home.test.mjs tests/privacy-app-in-minusbeta.test.mjs`, `npm run build`, `npm run verify:i18n-coverage`.
- 공개 배포: 머지 뒤 `npm run deploy:site`. 배포 뒤 `curl -I https://kangdaejong.com/support-terran/` 이 301 과 새 주소를 주는지 본다.

## 브릿지 피드백 칸 — T-261224-031

- 근거: 대종님 2026-12-24 승인 카드(텔레그램 51882). 지시서 = 볼칸 `~/reports/T-261224-031/brief.md`.
- 진입점: `/bridge/feedback/`. `/bridge/` 의 「안 될 때 알려 주기」·「안 되는 것 알리기」, 봇이 주는 링크(`?v=&ai=&m=&os=`).
- 조작: 글을 적고 「보내기」를 누른다. 메일은 안 써도 된다. 링크의 값은 정한 값만 보이고 누르면 빠진다.
- 기대 결과: `https://feedback.kangdaejong.com/api/reports` 로 한 번 보낸다. 201 이면 「보냈어요」, 400·403·429·그 밖·무응답(15초)이면 까닭을 말하고 쓴 글을 그대로 둔다.
- 처음 보이는 말: `/bridge/`·`/bridge/feedback/`·`/bridge/privacy/` 는 저장된 말(`mb-lang`)이 없고 브라우저의 말이 한국어가 아니면 영어로 연다(`SiteLayout` 의 `browserLang`). 저장하지 않는다. 검색 로봇과 다른 쪽은 한국어다. 검증 `tests/bridge-language.spec.mjs`.
- 보안 머리글: 회사 홈에는 `connect-src` 가 없어서(`public/_headers`) 따로 열 것이 없다.
- 검증: `npx playwright test tests/bridge-feedback.spec.mjs`(가짜 서버), `npm run build`, `npm run verify:i18n-coverage`.
- 저장: 싱가포르(D1 `served_by_colo: SIN`), 90일 뒤 매일 지우기, 되돌리기 기록 30일(Workers Paid. 2026-12-24 실측: 27일 전은 되고 34일 전은 거절).
- 공개 배포: 서버(`ssamssae/bridge-feedback`)를 먼저 올린 뒤 `npm run deploy:site`.

## 화면의 말과 실제를 맞추는 검사 — T-261226-111

- 근거: 2026-12-26 회사 홈 1바퀴 점검(볼칸 `~/reports/loops-1226/098/r1/result.md`). 화면의 말과 실제가 다른 곳, 폰에서 옆으로 밀리는 곳을 고쳤다.
- 글 검사(짓기 전, PR 마다): `tests/site-release/site-truth.test.mjs`. 접은 앱의 「받을 수 있어요」, 「개인정보 쪽」 링크, 앱의 옛 이름, 토정비결의 「무료」, 건물 쪽과 조직도, 회사 목표, `/now/` 의 11월 매출, 제목의 회사 이름, 공용 메뉴의 영어를 본다.
- 화면 검사(지은 뒤): `npx playwright test tests/site-truth.spec.mjs`. 폭 320·360·390, 한국어·영어, 글자 200% 에서 옆으로 안 밀리고 단추 글이 단추 안에 있는지 본다.
- 접은 앱: `retiredReason` 에 「○년 ○월 ○일에 끝내요」가 있으면 지원 쪽이 「서비스 종료」 대신 「○년 ○월 ○일에 끝나요」를 보인다. 끝난 날 뒤에는 `retiredReason` 을 지난 말로 고친다.
- 단추: `.mb-btn` 은 한 줄이면 56px 이고 글이 길면 높아진다. 회사 홈·작업장·대표 소개가 같은 `tokens.css` 를 읽는다.
- 설명서로 갈 때: EN·KO 를 고르면 `/product/<이름>/` 주소에 `?lang=` 이 붙는다(`src/scripts/lang-toggle-core.js`).
- 사이트맵: 301 로 넘기는 `/work/products/` 는 `workshop-router` 가 뺀다. `npm run deploy:work-route` 로 올려야 바뀐다.

## 줄인 듬뿍 웹에 맞춘 소개 — T-270102-075

- 근거: 2027-01-02 듬뿍 웹(terran.kangdaejong.com)을 11칸으로 줄여 공개했다. 계산 칸·2027 달력·AI 초대장이 웹에서 빠졌다.
- 진입점: 홈 첫 화면, `/products/`, `/terran/`(한국어·영어), `/privacy-app-in-minusbeta/`.
- 기대 결과: 한 줄 소개는 「서류 도구와 문 연 약국 찾기를 한곳에 모았어요.」. 첫 화면 가운데 폰과 듬뿍 쪽 폰의 듬뿍 화면은 새 첫 화면(서류 칸, 계산 칸 없음)이다. 개인정보 맨 위와 아래 시행일은 2027-01-03 이다. 웹에서 AI 초대장을 뺐다는 것과, 그 전에 웹에서 올린 초대장은 초대 코드를 메일로 보내 지운다는 것이 적혀 있다.
- 그대로 두는 것: 피클 단추, 지원 쪽(`/support-deumppuk/`), 개인정보 글의 앱 칸 표.
- 3D 폰 그림: 재료 `screen-terran.png`(1170x2532)와 장면 `trio.json`·`terran.json`. `scripts/blender/phones.py` 로 1800x1400·900x1300, 128샘플. 알파 테두리에 맞춰 자르고 기존 가로·세로(trio 600x485·1200x970, terran 280x588·560x1177)로 WebP quality 86.
- 검증: `npm run build`, `npm run verify:i18n-coverage`, `npm run test:site-release`, `node --test tests/terran-home.test.mjs tests/terran-featured-home.test.mjs tests/privacy-app-in-minusbeta.test.mjs tests/support-deumppuk.test.mjs`, `git diff --check`.
- 화면: 폭 390·1280 사진은 `/Users/user/reports/T-270102-075/shots/`. 이 작업에서는 웹을 공개하지 않는다.

## 피클 듬뿍 단추를 뺌 — T-270102-079

- 근거: 피클 듬뿍은 2027-01-02에 스토어에서 내렸다. 주소 `https://pickle.com/s/nvUXsCEsvz0rvNiS6gFCQA` 는 404다. 대종님 1/2 카드 「승인 (추천)」(T-270102-060).
- 진입점: 홈 첫 화면 듬뿍 칸, `/products/` 듬뿍 칸, `/terran/`.
- 조작: `public/brand/products/catalog.json` 의 `terran.links` 에서 `pickle` 한 줄만 뺀다. 단추 코드(`src/lib/catalog.mjs`, `src/pages/terran.astro`)와 피클 그림·스타일은 그대로다. 주소가 있을 때만 단추가 붙는다.
- 기대 결과: 만든 사이트의 첫 화면·`/products/`·`/terran/`·`brand/products/catalog.json` 에 `pickle.com/s/` 가 0곳이다. 듬뿍 앱 자리는 애플·구글·토스 셋이다. 애플은 「곧 나와요」이고 링크가 없다. 구글·토스 단추는 그대로다. 초대장 띠와 개인정보 글의 피클은 다른 서비스 이야기라 그대로다.
- 검증: `npm run build`, `npm run verify:i18n-coverage`, `npm run test:site-release`, `node --test tests/terran-home.test.mjs tests/terran-featured-home.test.mjs`, `npx playwright test tests/redesign.spec.mjs`, `git diff --check`. `redesign.spec.mjs` 의 첫 화면 높이 시험(5607 > 5486)은 main 에서도 떨어진다.
- 화면: 폭 360·390·1280 사진은 `/home/ssamssae/reports/T-270102-079/shots/`. 이 작업에서는 웹을 공개하지 않는다.
- 미확인: 운영 중인 kangdaejong.com 은 이 변경을 배포하기 전에는 옛 피클 단추가 남아 있다.
