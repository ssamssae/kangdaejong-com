// T-261223-024: 「듬뿍」(옛 이름 테란, T-261223-046) 지원 쪽. 애플은 지원 주소에 연락 방법이 있어야 한다고 적는다.
// 앱은 아직 스토어에 없으니 나온 것처럼 읽히는 말을 막는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/support-deumppuk.astro', import.meta.url), 'utf8');

test('주소·문의 메일·방침이 있는 공용 지원 틀을 쓴다', () => {
  assert.match(page, /product\("terran"\)/);
  assert.match(page, /canonical="https:\/\/kangdaejong\.com\/support-deumppuk\/"/);
  assert.match(page, /href="mailto:minusbetastudio@gmail\.com"/);
  assert.match(page, /href="\/privacy-app-in-minusbeta\/"/);
});

test('결제·환불·알림·기록 지우기를 안내한다', () => {
  for (const words of ['주문번호', '다시 결제하지 마세요', '환불', '「알람 및 리마인더」', '「연결 해제」', '앱을 지우면']) {
    assert.ok(page.includes(words), words);
  }
});

test('스토어에 나온 것처럼 읽히는 말이 없다', () => {
  assert.doesNotMatch(page, /출시됐|출시했|출시됨|지금 받|내려받|다운로드/);
});

test('옛 주소 /support-terran/ 은 새 주소로 넘어가고 옛 쪽은 남지 않는다', () => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  for (const from of ['/support-terran', '/support-terran/']) {
    assert.ok(redirects.split('\n').includes(`${from} /support-deumppuk/ 301`), from);
  }
  assert.equal(existsSync(new URL('../src/pages/support-terran.astro', import.meta.url)), false);
});

test('손님이 보는 글에 옛 이름이 없다', () => {
  const visible = page.split('\n').filter((line) => !line.startsWith('//')).join('\n');
  assert.match(visible, /<AppSupport[^>]*title="듬뿍 지원 안내"/);
  assert.doesNotMatch(visible, /테란/);
});
