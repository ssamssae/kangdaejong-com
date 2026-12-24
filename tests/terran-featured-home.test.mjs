// T-261221-110·T-261222-102: 홈의 큰 제품 첫 칸은 테란이다.
// 실제 정본(public/brand/products/catalog.json)과 빌드된 dist/index.html 을 본다.
// 아이콘 src 는 catalog icon·icon2x 와 같아야 하고, 열 주소가 없는 앱 자리는 링크 대신 「곧 나와요」다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { actionsFor, appStoreHref, appStores, groupItems, playHref } from '../src/lib/catalog.mjs';
import { validateCatalog } from '../scripts/verify-catalog.mjs';

const catalog = JSON.parse(readFileSync(new URL('../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const byId = (id) => catalog.products.find((p) => p.id === id);
const homePath = new URL('../dist/index.html', import.meta.url);

function mainCards(html) {
  const cards = [];
  for (const match of html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)) {
    const attrs = match[1];
    if (!/\bclass="(?:tb|mp-card) mb-card"/.test(attrs)) continue;
    cards.push({ id: attrs.match(/\bdata-main="([a-z0-9-]+)"/)?.[1] ?? attrs.match(/\bdata-product-id="([a-z0-9-]+)"/)?.[1], html: match[0] });
  }
  return cards;
}

test('real catalog puts terran first, then ipta, tojeong and cheotireum', () => {
  assert.equal(byId('terran').status, 'live');
  assert.deepEqual(groupItems('main', catalog.products).map((p) => p.id), ['terran', 'ipta', 'tojeong', 'cheotireum']);
  assert.deepEqual(validateCatalog(catalog), []);
});

test('an app place without an address has no href, and a filled address turns into a store link', () => {
  // 주소가 하나도 없는 가짜 제품과 다 있는 가짜 제품으로 규칙을 본다.
  const href = (links) => Object.fromEntries(appStores({ ...byId('terran'), links }).map((s) => [s.key, s.href]));
  assert.deepEqual(href({ page: '/terran/' }), { apple: undefined, google: undefined, toss: undefined });
  assert.deepEqual(href(undefined), { apple: undefined, google: undefined, toss: undefined });
  assert.deepEqual(href({ appStoreId: '1234567890', playPackage: 'com.example.app', toss: 'https://tossminiapp.com/d/example' }), { apple: appStoreHref('1234567890'), google: playHref('com.example.app'), toss: 'https://tossminiapp.com/d/example' });
  // 피클은 주소가 있을 때만 넷째 자리로 나온다.
  assert.deepEqual(href({ page: '/terran/', pickle: 'https://pickle.com/s/example' }), { apple: undefined, google: undefined, toss: undefined, pickle: 'https://pickle.com/s/example' });
  // 열 주소가 없는 준비 중 제품에도 깨진 주소를 만들지 않는다.
  for (const action of actionsFor({ ...byId('terran'), status: 'review', links: { page: '/terran/' } })) assert.equal(action.href, '/terran/');
});

test('built home html shows terran first with its web icon, and only opened app places are links', () => {
  assert.ok(existsSync(homePath), 'dist/index.html 없음 — 먼저 npm run build');
  const html = readFileSync(homePath, 'utf8');
  const cards = mainCards(html);
  assert.deepEqual(cards.map((card) => card.id), ['terran', 'bridge', 'ipta', 'tojeong', 'cheotireum']);
  const terran = byId('terran');
  const card = cards[0].html;
  // 웹 = 로고 그림 하나가 여는 링크 안에 있다.
  const web = card.match(/<a class="tb-web" href="([^"]+)"[^>]*>\s*(<img\b[^>]*>)/);
  assert.ok(web, 'terran needs one web icon link');
  assert.equal(web[1], 'https://terran.kangdaejong.com/?src=kdj-card');
  assert.ok(web[2].includes(`src="${terran.icon}"`) && web[2].includes(terran.icon2x), web[2]);
  // 앱 = 애플·구글·토스 세 자리. 주소가 없는 자리는 링크가 아니다.
  for (const store of appStores(terran)) {
    const place = card.match(new RegExp(`<li data-store="${store.key}">([\\s\\S]*?)</li>`))?.[1];
    assert.ok(place, store.key);
    if (store.href) assert.ok(place.includes(`href="${store.href.replaceAll('&', '&#38;')}"`) || place.includes(`href="${store.href}"`), place);
    else { assert.doesNotMatch(place, /<a\b|<button\b|href=/); assert.match(place, /곧 나와요/); }
  }
  // T-261222-098: 나머지 카드도 로고가 단추다 — 로고 그림이 여는 링크 안에 있다.
  const hrefs = { bridge: '/bridge/', ipta: '/ipta/', tojeong: 'https://tojeong.kangdaejong.com/?src=kdj-card', cheotireum: 'https://cheotireum.kangdaejong.com/?src=kdj-card' };
  for (const { id, html: body } of cards.slice(1)) {
    const launch = body.match(/<a class="feat-launch"[^>]*href="([^"]+)"[^>]*>\s*<img\b/);
    assert.ok(launch, `${id}: logo must sit inside the launch link`);
    assert.equal(launch[1], hrefs[id]);
  }
  assert.equal((html.match(/href="undefined"/g) || []).length, 0);
  assert.equal((html.match(/href=""/g) || []).length, 0);
  assert.equal((html.match(/href=''/g) || []).length, 0);
});
