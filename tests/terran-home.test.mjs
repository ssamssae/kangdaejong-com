// T-261221-109: 테란은 제품 정본에 출시 준비 중(status review)으로 있다.
// 아이콘 바이트는 app-in-minusbeta main 의 host/assets/icon/icon_1024.png 를 줄인 파일이다.
// 홈 HTML(src/pages/index.astro)은 featured 제품만 그린다. review 는 featured 가 될 수 없다.
// 휴대폰 앱 칸(src/lib/catalog.mjs)은 스토어 id 가 있는 항목만 고른다. 그 파일은 이 작업 허용 경로 밖이다.
// 그래서 이 시험은 정본·아이콘·「준비 중」 글자 규칙을 실제 파일로 본다. 빌드된 dist/index.html 에 카드가 있는지는 별도 grep 이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { statusLabel } from '../src/lib/catalog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const catalog = JSON.parse(readFileSync(new URL('../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('terran is a coming-soon phone app with the real app icon', () => {
  const terran = catalog.products.find((p) => p.id === 'terran');
  assert.ok(terran, 'catalog products must include terran');
  assert.equal(catalog.products.filter((p) => p.id === 'terran').length, 1);
  assert.equal(terran.name, '테란');
  assert.equal(terran.kind, 'app');
  assert.equal(terran.status, 'review');
  assert.equal(statusLabel(terran), '준비 중');
  assert.equal(terran.statusNote, '출시 준비 중 — 아이폰·안드로이드');
  assert.equal(terran.oneLine, '자주 쓰는 작은 앱들을 한 앱에 모았어요.');
  assert.deepEqual(terran.platforms, ['ios', 'android']);
  assert.equal(terran.price, '무료');
  assert.deepEqual(terran.surfaces, ['home', 'workshop']);
  assert.equal(terran.links.privacy, '/privacy-app-in-minusbeta/');
  assert.equal(terran.links.page, '/terran/');
  assert.equal(terran.links.appStoreId, undefined);
  assert.equal(terran.links.playPackage, undefined);
  assert.equal(terran.links.toss, undefined);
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
