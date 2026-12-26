import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// T-261208-062 U3·T-261222-098: 새 홈 = 회사 한 줄 → 대표 제품 3개 → 로고 선반 → 회사 이야기 4칸. 긴 목록은 /products/, 제품 글·링크는 공용 정본 catalog.json.
//   그래서 홈 소스(index.astro)·/products/ 소스·정본·읽기 함수(src/lib/catalog.mjs)를 함께 본다. 그려진 링크는 tests/cheotireum-src-tags.test.mjs 가 dist 로 본다.
const home = read('src/pages/index.astro');
const products = read('src/pages/products.astro');
const lib = read('src/lib/catalog.mjs');
const catalog = JSON.parse(read('public/brand/products/catalog.json'));
const byId = id => catalog.products.find(p => p.id === id);
const archive = read('src/pages/archive.astro');
const main = read('src/components/MainProducts.astro');
const footer = read('public/mb-components.js').split('class MbFooter')[1] || '';
const checks = [
 ['single home keeps all destinations (old anchors land on the home)', ['projects','products','books','open-tools','contact','company','miniapps','web-tools'].every(id => home.includes(`id="${id}"`))],
 ['old home anchors move to the same /products/ sections', ["miniapps: 'misc'", "'web-tools': 'misc'", "'open-tools': 'misc'", "products: 'main'", "BOOKS = ['books', 'new-books']", "location.replace('/books/')"].every(pair => home.includes(pair)) && home.includes('location.replace(`/products/#') && ['main','bridges','books','misc','retired'].every(key => lib.includes(`key: '${key}'`)) && ['services','miniapps','apps','web-tools','open-tools','content','retired','retired-products'].every(id => products.includes(`id="${id}"`))],
 // T-261222-098: 홈 = 소개 → 초대장 → 대표 제품 3개(로고 단추) → 로고 선반 → 노래 → 회사 이야기 4칸.
 // T-261222-102: 큰 것 다섯(테란 웹/앱 · 브릿지 · 입타 · 토정비결 · 첫이름)과 잡탕 모음. 큰 것은 catalog.mjs 의 MAIN 넷 + 브릿지 하나다.
 ['home shows the five main products, the odds-and-ends shelf and the four company links', ["href: '/organization/'", "href: 'https://kangdaejong.com/work/'", "href: '/now/'", "href: '/revenue/'"].every(road => home.includes(road)) && home.includes('<MainProducts />') && home.includes('<MiscShelf />') && home.indexOf('id="projects"') < home.indexOf('id="shelf"') && main.includes('class="feat-launch"') && main.includes('BRIDGE.icon') && lib.includes("MAIN = ['terran', 'ipta', 'tojeong', 'cheotireum']") && [home, products, read('src/pages/organization.astro')].every(page => page.includes('<MainProducts'))],
 ['chapter navigation is gone', !home.includes('ProjectVersions') && !home.includes('/archive/')],
 ['old archive forwards query and fragment', archive.includes('window.location.replace') && archive.includes('window.location.search') && archive.includes('window.location.hash')],
 ['edge redirects old archive', read('public/_redirects').includes('/archive/ / 301')],
 // T-261220-142: 12/20 대종님 48945 「지금 출시된 애플앱 구글앱 모두 다시 내려줘」 → 메모요·노래찾기·통역요도 판매 중지. 스토어 앱은 하나도 live 가 아니다(앱 하나로 모음).
 ['stopped store apps match 12/20 정리', (() => { const hanjul = byId('hanjul'); return hanjul?.status === 'retired' && hanjul.featured == null; })() && ['dutchpay','yakmeokja','gagyebu','calcalarm','malhaejwo','memoyo','noraechatgi','tongyeokyo'].every(id => { const p = byId(id); return p?.status === 'retired' && p.featured == null && Boolean(p.links?.support) && !p.links?.appStoreId && !p.links?.playPackage; }) && catalog.products.filter(p => p.status === 'live' && (p.links?.appStoreId || p.links?.playPackage)).every(p => p.id === 'terran')],
 ['retired apps are not promoted', !/단어요|한컵|포모도로|한장택일|한장궁합/.test(home) && catalog.products.filter(p => /단어요|한컵|포모도로|한장택일|한장궁합/.test(p.name)).every(p => p.status === 'retired' && !p.featured)],
 ['Cheotireum paid web service is promoted', byId('cheotireum')?.status === 'live' && Number.isInteger(byId('cheotireum')?.featured) && main.includes("src = 'kdj-card'") && lib.includes('withSrc(p.links.web, src)')],
 ['Cheotireum sample, Hanja check and guide remain reachable', ['https://cheotireum.kangdaejong.com/sample-report?src=kdj-sample','https://cheotireum.kangdaejong.com/hanja-check?src=kdj-hanja','/cheotireum-story/'].every(href => (byId('cheotireum').guides || []).some(g => g.href === href)) && byId('cheotireum').links.page === '/cheotireum/'],
 ['Cheotireum is a live web service without store ids', byId('cheotireum')?.status === 'live' && JSON.stringify(byId('cheotireum')?.platforms) === '["web"]' && byId('cheotireum')?.links?.web === 'https://cheotireum.kangdaejong.com/' && !byId('cheotireum')?.links?.appStoreId && !byId('cheotireum')?.links?.playPackage],
 ['free books link to public PDFs', !JSON.stringify(catalog).includes('kmong.com/gig/') && catalog.products.filter(p => p.kind === 'book' && p.status === 'live' && /^\/books\/[a-z-]+\.pdf$/.test(p.links.pdf || '')).length === 3 && !home.includes('판매 종료') && lib.includes("'무료로 읽기'")],
 ['four bridge repos and releases remain', ['grok','codex','claude','cursor'].every(name => catalog.products.some(p => p.repo === `https://github.com/ssamssae/${name}-telegram-bridge` && p.links.release === `https://github.com/ssamssae/${name}-telegram-bridge/releases`))],
 // T-261120-020: 홈의 연락 칸과 「잠깐 쉬어가기」는 뺐다. 연락은 공용 꼬리말이 맡고, 옛 「연락」(#contact)은 꼬리말에 닿는다.
 ['contact lives in the shared footer and the #contact anchor still lands', home.includes('<mb-footer tone="studio" id="contact"') && !home.includes('<MoodCorner') && !home.includes('<SocialBanner') && footer.includes('mailto:minusbetastudio@gmail.com')],
 ['business details remain', footer.includes('878-21-02478')],
];
const failed = checks.filter(([,ok]) => !ok);
if (failed.length) { failed.forEach(([label]) => console.error(label)); process.exit(1); }
console.log(`Homepage renewal verification passed (${checks.length} checks)`);
