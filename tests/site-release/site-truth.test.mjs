// T-261226-111: 회사 홈의 말이 실제와 다시 어긋나면 떨어진다. 짓기 전에 원본 글만 읽는다. 지은 화면은 tests/site-truth.spec.mjs 가 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { product, products, platformLabel } from '../../src/lib/catalog.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (file) => readFileSync(ROOT + file, 'utf8');
const walk = (dir) => readdirSync(ROOT + dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
// 만드는 사람만 보는 메모(주석)는 뺀다. 주소 안의 // 는 그대로 둔다.
const visible = (text) => text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`\\])\/\/[^\n]*/g, '$1');
const pages = [...walk('src/pages'), ...walk('src/components'), 'src/data/now.ts', 'src/data/paid-services.mjs', 'public/mb-components.js', 'public/building/index.html'].filter((f) => /\.(astro|ts|mjs|js|html)$/.test(f));
const dict = JSON.parse(read('src/data/i18n-en.json'));
const proteinDict = JSON.parse(read('src/data/i18n-protein-en.json'));
const HANGUL = /[가-힣]/;

test('판매를 멈춘 앱의 지원 쪽은 지금 받을 수 있다고 말하지 않는다', () => {
  const checked = [];
  for (const p of products.filter((p) => p.status === 'retired' && p.links?.support && !p.links.support.startsWith('/apps/'))) {
    const flat = `src/pages${p.links.support.replace(/\/$/, '')}.astro`;
    const files = existsSync(ROOT + flat) ? [flat] : walk(`src/pages${p.links.support.replace(/\/$/, '')}`);
    for (const file of files) {
      assert.doesNotMatch(visible(read(file)), /받을 수 있어요|받을 수 있습니다|공개되어 있|공개 중|지금 받|다운로드하세요/, file);
      checked.push(file);
    }
  }
  for (const file of ['src/pages/support-calcalarm.astro', 'src/pages/support-gagyebu.astro', 'src/pages/our-sai/terms/index.astro']) assert.ok(checked.includes(file), file);
});

test('「개인정보 쪽」이 있다고 말하는 지원 쪽에는 처리방침 링크가 있다', () => {
  assert.match(read('src/components/AppSupport.astro'), /links\.privacy \|\| links\.iosPrivacy \? '[^']*개인정보 쪽[^']*' : '[^']*'/);
  for (const p of products.filter((p) => p.status === 'retired' && p.links?.support)) assert.ok(p.links.privacy || p.links.iosPrivacy, p.id);
});

test('우리 사이 안내는 닫은 서버를 지금 쓰는 것처럼 적지 않는다', () => {
  for (const name of ['index', 'privacy/index', 'support/index', 'terms/index']) {
    const text = visible(read(`src/pages/our-sai/${name}.astro`));
    assert.match(text, /2026년 12월 21일/, name);
    assert.doesNotMatch(text, /서버를 (거쳐|통해) (기록을 )?주고받(아요|습니다)|서버로 주고받(아요|습니다)|알림을 전달합니다|우체통으로 옮겨져요/, name);
  }
});

test('손님이 보는 글에 앱의 옛 이름이 없다(「옛 이름」이라고 밝힌 곳은 뺀다)', () => {
  const OLD = /(?<!옛 이름 )앱인마이너스베타|(?<!옛 이름 )테란/;
  for (const file of pages) assert.doesNotMatch(visible(read(file)), OLD, file);
  for (const { sourceNote, statusNote, ...p } of products) assert.doesNotMatch(JSON.stringify(p), OLD, p.id);
  for (const [ko, en] of Object.entries(dict)) {
    assert.doesNotMatch(ko, OLD);
    assert.doesNotMatch(String(en), /(?<!formerly )App in Minus Beta|\bTerran\b/);
  }
});

test('토정비결은 열리는 웹에 없는 무료 풀이를 말하지 않는다', () => {
  const { oneLine, price } = product('tojeong');
  assert.doesNotMatch(oneLine + price, /무료|띠별/);
  assert.match(oneLine, /1,000원/);
  assert.match(price, /1,000원/);
});

test('듬뿍은 무료라고 적을 때 유료 칸 둘을 함께 알린다', () => {
  assert.equal(product('terran').price, '무료 · 첫이름과 토정비결은 유료');
});

test('윈도에서 WSL 로만 쓰는 브릿지는 WSL 이라고 적는다', () => {
  for (const id of ['bridge-unified', 'bridge-slack', 'bridge-grok']) assert.equal(platformLabel(product(id)), 'Mac · Linux · Windows(WSL)', id);
});

test('건물 쪽과 조직도가 직원을 같은 호칭 하나로 부른다', () => {
  // T-261229-040: 한 사람에 호칭 하나(대종님 12/29). 두 쪽의 이름·호칭이 갈리면 막는다.
  const org = read('src/pages/organization.astro');
  const building = visible(read('public/building/index.html'));
  const rooms = [...building.matchAll(/^\['([^']+)',.*,'([^']+)','([^']+)','([^']+)'\]/gm)].map(([, , name, title]) => [name.split(' · '), title.split(' · ')]);
  const inBuilding = Object.fromEntries(rooms.flatMap(([names, titles]) => names.map((name, i) => [name, titles[i]])));
  const people = [...org.matchAll(/\{ name: "([^"]+)", title: "([^"]+)"/g)].map(([, name, title]) => [name, title]);
  assert.equal(people.length, 8);
  for (const [name, title] of [['강대종', '대표'], ['볼칸', '사장'], ...people]) assert.equal(inBuilding[name], title, name);
  assert.ok(org.includes('볼칸 사장') && org.includes('강대종 대표'));
  assert.doesNotMatch(building, /전무|상무|차장|지금은 쉬고 있|이어받았어요/);
});

test('회사 목표는 쓴 사람 수다', () => {
  const system = visible(read('src/pages/system.astro'));
  assert.match(system, /2026년 12월 13일부터는 우리 앱을 쓴 사람 수를 목표로 삼아요/);
  for (const line of system.split('\n').filter((l) => l.includes('돈 벌어 줘'))) assert.match(line, /처음 목표는 「돈 벌어 줘」였어요/);
  assert.match(read('public/building/index.html'), /매출이 아니라 우리 앱을 쓴 사람 수/);
});

test('/now/ 는 매출 쪽에 있는 기간의 합계를 손으로 적지 않는다', () => {
  const table = read('src/data/now.ts').split('export const nowRevenue')[1].split('\n];')[0];
  const byHand = [...table.matchAll(/\{ period: "([^"]+)"/g)].map(([, period]) => period);
  const totals = JSON.parse(read('src/data/revenue.json')).filter((r) => r.total.amountKrw !== null).map((r) => r.period);
  assert.match(table, /revenueRow\("2026년 11월"\)/);
  assert.deepEqual(byHand.filter((period) => totals.includes(period)), []);
});

test('쪽 제목에 회사 이름을 다시 적지 않는다(SiteLayout 이 붙인다)', () => {
  for (const file of walk('src/pages').filter((f) => f.endsWith('.astro'))) assert.doesNotMatch(read(file), /<SiteLayout[^>]*\stitle="[^"]*마이너스베타스튜디오"/, file);
});

test('공용 머리말·꼬리말의 한국어가 두 영어 사전에 모두 있다', () => {
  const source = visible(read('public/mb-components.js')).replace(/<button[^>]*data-i18n-skip>[^<]*<\/button>/g, '');
  const words = [
    ...source.matchAll(/(?:label|description): '([^']+)'/g),
    ...source.matchAll(/aria-label="([^"$]+)"/g),
    ...source.matchAll(/>([^<>${}`]+)</g),
  ].map(([, word]) => word.replace(/\s+/g, ' ').trim()).filter((word) => HANGUL.test(word));
  for (const [, name] of source.matchAll(/\{ name: "([^"]+)", href:/g)) words.push(`${name} (새 탭)`); // 꼬리말 아이콘의 읽는 이름
  for (const word of ['듬뿍', '토정비결', '잡탕 모음', '매출 공개', '기간과 판매처별로 확인한 매출']) assert.ok(words.includes(word), word);
  for (const word of new Set(words)) {
    assert.ok(dict[word], `i18n-en.json: ${word}`);
    assert.ok(proteinDict[word], `i18n-protein-en.json: ${word}`);
  }
});

test('영어 화면은 한국어뿐인 건물 쪽 링크에 (Korean) 을 붙인다', () => {
  assert.match(read('src/pages/organization.astro'), /href="\/building\/">회사 건물 구경하기</);
  assert.match(dict['회사 건물 구경하기'], /\(Korean\)$/);
});
