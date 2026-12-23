// T-261222-039: 토스 미니앱 「문 연 약국」은 2027-01-22 에 닫힌다. 약국은 테란 안의 칸이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { product, products, shelf, shelfHref } from '../../src/lib/catalog.mjs';

test('the open-pharmacy product opens its section inside Deumppuk (id terran), not the closing Toss mini app', () => {
  const yakguk = product('yakguk');
  assert.ok(shelf().includes(yakguk));
  assert.equal(shelfHref(yakguk), 'https://terran.kangdaejong.com/yakguk/?src=kdj-shelf');
  assert.match(yakguk.oneLine, /「듬뿍」 안/);
  assert.deepEqual(yakguk.platforms, ['web']);
  assert.equal(JSON.stringify(products).includes('mun-yeon-yakguk'), false);
});
