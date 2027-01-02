// T-261221-109·T-261222-102: 테란은 웹과 토스가 열려 운영 중(status live)이고 아이폰·안드로이드 앱은 출시 준비 중이다.
// 아이콘 바이트는 app-in-minusbeta main 의 host/assets/icon/icon_1024.png 를 줄인 파일이다.
// 휴대폰 앱 칸(src/lib/catalog.mjs)은 스토어 id 가 있는 항목만 고른다.
// 이 시험은 정본·아이콘·「준비 중」 글자 규칙을 실제 파일로 본다.
// 홈 첫 칸(테란·아이콘·「곧 나와요」)은 tests/terran-featured-home.test.mjs 가 빌드 HTML 로 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { platformLabel, appSoon, groupItems, statusLabel } from '../src/lib/catalog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const catalog = JSON.parse(readFileSync(new URL('../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('terran is live on the web and Android, with the iPhone app still to come, and the real app icon', () => {
  const terran = catalog.products.find((p) => p.id === 'terran');
  assert.ok(terran, 'catalog products must include terran');
  assert.equal(catalog.products.filter((p) => p.id === 'terran').length, 1);
  assert.equal(terran.name, '듬뿍');
  assert.equal(terran.kind, 'app');
  // T-261222-098: 웹판이 열려 운영 중이다. T-261221-023: 안드로이드는 2026-12-24 에 나왔고 아이폰은 심사 중이다.
  assert.equal(terran.status, 'live');
  assert.equal(statusLabel(terran), '운영 중');
  assert.equal(appSoon(terran), false);
  assert.equal(platformLabel(terran), '웹 · Android');
  assert.equal(platformLabel({ ...terran, links: { ...terran.links, appStoreId: '1234567890' } }), '웹 · iPhone · Android');
  assert.equal(terran.links.playPackage, 'com.daejongkang.appinminusbeta');
  assert.equal(terran.links.web, 'https://terran.kangdaejong.com/');
  assert.equal(terran.oneLine, '서류 도구와 문 연 약국 찾기를 한곳에 모았어요.');
  assert.deepEqual(terran.platforms, ['web', 'ios', 'android']);
  assert.equal(groupItems('main', catalog.products)[0].id, 'terran', 'terran must lead the main products');
  assert.equal(terran.price, '무료 · 첫이름과 토정비결은 유료');
  assert.deepEqual(terran.surfaces, ['home', 'workshop']);
  assert.equal(terran.links.privacy, '/privacy-app-in-minusbeta/');
  assert.equal(terran.links.page, '/terran/');
  assert.equal(terran.links.appStoreId, undefined);
  assert.equal(terran.links.toss, 'https://tossminiapp.com/d/terran');
  const orders = catalog.products.filter((p) => p.id !== 'terran').map((p) => p.order);
  assert.ok(orders.every((order) => terran.order < order), 'terran order must be smaller than every other product');
  assert.equal(terran.sourceSha256, '83077957e9c464ddbd8459c598ffbdd35466afacda3459e67b98fe9cceb0da7c');
  assert.equal(sha256(`${root}public/product-icons/terran-83077957-1024.png`), terran.sourceSha256);
  assert.equal(sha256(`${root}public${terran.files.icon.source}`), terran.files.icon.sha256);
  assert.equal(sha256(`${root}public${terran.files.icon2x.source}`), terran.files.icon2x.sha256);
  assert.equal(sha256(`${root}public/brand/products/terran.webp`), terran.files.icon.sha256);
  assert.equal(sha256(`${root}public/brand/products/terran@2x.webp`), terran.files.icon2x.sha256);
  assert.equal(terran.icon, 'https://kangdaejong.com/brand/products/terran.webp');
  assert.equal(terran.icon2x, 'https://kangdaejong.com/brand/products/terran@2x.webp');
});
