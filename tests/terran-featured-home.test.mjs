// T-261221-110: 홈 첫 대표 카드는 테란이다.
// 실제 정본(public/brand/products/catalog.json)과 빌드된 dist/index.html 을 본다.
// 아이콘 src 는 109 가 넣은 catalog icon·icon2x 와 같아야 하고, 열 주소가 없는 준비 중 카드는 단추 대신 「출시 준비 중」이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { featured, featuredActions } from '../src/lib/catalog.mjs';
import { validateCatalog } from '../scripts/verify-catalog.mjs';

const catalog = JSON.parse(readFileSync(new URL('../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const byId = (id) => catalog.products.find((p) => p.id === id);
const homePath = new URL('../dist/index.html', import.meta.url);

function featCards(html) {
  const cards = [];
  for (const match of html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)) {
    const attrs = match[1];
    if (!/\bfeat-card\b/.test(attrs)) continue;
    const id = attrs.match(/\bdata-product-id="([a-z0-9-]+)"/)?.[1];
    cards.push({ id, html: match[0] });
  }
  return cards;
}

test('real catalog puts terran first, then tojeong, then cheotireum', () => {
  const terran = byId('terran');
  assert.equal(terran.status, 'live');
  assert.equal(terran.featured, 1);
  assert.equal(byId('tojeong').featured, 2);
  assert.equal(byId('cheotireum').featured, 3);
  assert.deepEqual(featured(catalog.products).map((p) => p.id), ['terran', 'tojeong', 'cheotireum']);
  assert.deepEqual(validateCatalog(catalog), []);
});

test('a review product with no launch address has no button and no broken href', () => {
  // 테란은 웹이 열렸으니, 주소를 뺀 가짜 준비 중 제품으로 규칙을 본다(T-261222-098).
  const actions = featuredActions({ ...byId('terran'), status: 'review', links: { page: '/terran/' } });
  assert.equal(actions.cta, null);
  for (const link of actions.links) {
    assert.equal(typeof link.href, 'string');
    assert.notEqual(link.href, '');
    assert.equal(link.href.includes('undefined'), false, link.href);
  }
  assert.equal(featuredActions(byId('terran')).cta.href, 'https://terran.kangdaejong.com/?src=kdj-card');
  const tojeong = featuredActions(byId('tojeong'));
  const cheotireum = featuredActions(byId('cheotireum'));
  assert.match(tojeong.cta.href, /^https:\/\/tojeong\.kangdaejong\.com\/\?src=kdj-card$/);
  assert.match(cheotireum.cta.href, /^https:\/\/cheotireum\.kangdaejong\.com\/\?src=kdj-card$/);
});

test('built home html shows terran first with its icon and coming-soon text', () => {
  assert.ok(existsSync(homePath), 'dist/index.html 없음 — 먼저 npm run build');
  const html = readFileSync(homePath, 'utf8');
  const cards = featCards(html);
  assert.deepEqual(cards.map((card) => card.id), ['terran', 'tojeong', 'cheotireum']);
  const terran = byId('terran');
  const card = cards[0].html;
  const img = card.match(/<img\b[^>]*>/);
  assert.ok(img, 'terran card needs an img');
  assert.match(img[0], new RegExp(`\\bsrc="${terran.icon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.match(img[0], new RegExp(terran.icon2x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(card, /휴대폰 앱은 출시 준비 중/);
  // T-261222-098: 세 카드 모두 로고가 단추다 — 로고 그림이 여는 링크 안에 있다.
  for (const { id, html: body } of cards) {
    const launch = body.match(/<a class="feat-launch"[^>]*href="([^"]+)"[^>]*>\s*<img\b/);
    assert.ok(launch, `${id}: logo must sit inside the launch link`);
    assert.equal(launch[1], featuredActions(byId(id)).cta.href);
  }
  assert.equal(/<a\b[^>]*href="undefined"/.test(card), false);
  assert.equal(/<button\b[^>]*>[^<]*출시 준비 중/.test(card), false);
  assert.equal((html.match(/href="undefined"/g) || []).length, 0);
  assert.equal((html.match(/href=""/g) || []).length, 0);
  assert.equal((html.match(/href=''/g) || []).length, 0);
});
