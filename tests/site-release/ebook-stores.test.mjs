// T-261223-016: 서점에서 파는 전자책 2권 — 「출간 준비 중」이 남지 않고, 확인한 서점 3곳(예스24·알라딘·리디) 단추와 Offer 자료가 나온다.
// 주소·값은 2026-12-23 에 서점 쪽을 직접 읽어 확인했다.
// T-261226-148: 교보문고는 아직 책이 없어서(12/26 책 번호로 찾아 0건) 링크 없이 「준비 중」으로만 보인다. 올라오면 soonStores 에서 빼고 stores 에 주소를 넣는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { bookStores, newBooks } from '../../src/data/new-books.mjs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const catalog = JSON.parse(read('public/brand/products/catalog.json'));
const dict = JSON.parse(read('src/data/i18n-en.json'));
const expected = {
  'ai-app-shift-worker': {
    price: 4900, pages: 171, isbn: '9791139076035',
    stores: { yes24: 'https://www.yes24.com/product/goods/207037496', aladin: 'https://www.aladin.co.kr/shop/wproduct.aspx?ItemId=410508139', ridi: 'https://ridibooks.com/books/1745013070' },
  },
  'five-computers-one-assistant': {
    price: 5900, pages: 250, isbn: '9791139076028',
    stores: { yes24: 'https://www.yes24.com/product/goods/207037497', aladin: 'https://www.aladin.co.kr/shop/wproduct.aspx?ItemId=410508069', ridi: 'https://ridibooks.com/books/1745013071' },
  },
};

test('both e-books carry the checked store links, price, ISBN and page count', () => {
  assert.deepEqual(newBooks.map((book) => book.slug).sort(), Object.keys(expected).sort());
  for (const book of newBooks) {
    const want = expected[book.slug];
    assert.deepEqual(book.stores, want.stores);
    assert.equal(book.price, want.price);
    assert.equal(book.pages, want.pages);
    assert.equal(book.isbn, want.isbn);
    assert.equal(book.publishedAt, '2026-12-18');
  }
});

test('Kyobo is announced as coming soon and never doubles as a store link', () => {
  for (const book of newBooks) {
    assert.deepEqual(book.soonStores, ['kyobo']);
    for (const key of book.soonStores) assert.equal(book.stores[key], undefined, `${key} is both on sale and coming soon`);
  }
});

test('every store in use has a label, an English label and a logo file', () => {
  for (const key of new Set(newBooks.flatMap((book) => [...Object.keys(book.stores), ...book.soonStores]))) {
    const store = bookStores[key];
    assert.ok(store?.label && store?.icon, `${key} needs a label and an icon`);
    assert.ok(dict[store.label], `${store.label} needs an English label`);
    assert.ok(existsSync(new URL(`public${store.icon}`, root)), `${store.icon} is missing`);
  }
});

test('the catalog sells both e-books at the store price and drops the coming-soon note', () => {
  for (const [id, want] of Object.entries(expected)) {
    const p = catalog.products.find((item) => item.id === id);
    assert.equal(p.status, 'live');
    assert.equal(p.price, `${want.price.toLocaleString('ko-KR')}원`);
    assert.doesNotMatch(JSON.stringify(p), /준비 중/);
  }
});

test('book pages and data no longer say the books are unreleased', () => {
  for (const path of ['src/data/new-books.mjs', 'src/pages/books/[slug].astro']) assert.doesNotMatch(read(path), /출간 준비|출간 뒤|출간되면/);
  for (const key of Object.keys(dict)) assert.doesNotMatch(key, /출간 준비 중|\(출간 뒤\)|출간되면/);
});

// 빌드한 쪽(dist)이 있을 때만 본다 — CI 는 빌드 앞에서 이 시험을 돌린다. 빌드 뒤에는 tests/ebook-stores.spec.mjs 가 화면으로 본다.
for (const [slug, want] of Object.entries(expected)) {
  const page = new URL(`dist/books/${slug}/index.html`, root);
  test(`built page ${slug} links the stores and declares offers`, { skip: !existsSync(page) && 'no dist' }, () => {
    const html = readFileSync(page, 'utf8');
    // 「준비 중」은 아직 책이 없는 서점 칸에만 있고, 그 칸에는 링크가 없다.
    const soon = [...html.matchAll(/<li data-store="([^"]+)"[^>]*>(?:(?!<\/li>).)*준비 중(?:(?!<\/li>).)*<\/li>/gs)];
    assert.deepEqual(soon.map((m) => m[1]), ['kyobo']);
    assert.doesNotMatch(soon[0][0], /<a\b/);
    assert.doesNotMatch(html.replace(soon[0][0], ''), /준비 중|출간 뒤|출간되면/);
    for (const url of Object.values(want.stores)) assert.ok(html.includes(`href="${url}"`), url);
    const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1])).find((item) => item['@type'] === 'Book');
    assert.equal(ld.isbn, want.isbn);
    assert.equal(ld.datePublished, '2026-12-18');
    assert.equal(ld.numberOfPages, want.pages);
    assert.deepEqual(ld.offers.map((offer) => offer.url), Object.values(want.stores));
    for (const offer of ld.offers) {
      assert.equal(offer['@type'], 'Offer');
      assert.equal(offer.price, want.price);
      assert.equal(offer.priceCurrency, 'KRW');
      assert.equal(offer.availability, 'https://schema.org/InStock');
      assert.ok(offer.seller.name);
    }
  });
}
