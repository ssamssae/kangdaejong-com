// T-261216-128: 문 연 약국 방침이 안드로이드 앱 사실과 어긋나면 실패한다.
// 근거 = ssamssae/yakguk-ait android/app/src/main/AndroidManifest.xml:4(권한 0) · app/src/memory.ts:26(지역 이름만 저장).
// T-261217-064: 둘째 판은 토스만 위치를 쓴다. 근거 = yakguk-ait 43cc8dece4dfe25de131a67faa19a8908e23d35c
// review/second-edition-1217.md 8절 · app/apps-in-toss.config.ts:11 · app/src/device.ts:3
// app/src/copy.ts:39 · app/src/copy.ts:72 · app/src/near.ts:78 findNear
// app/src/screens/Home.tsx:457 tabHint(tab, true) · app/src/screens/Home.tsx:545-546
// app/src/screens/Home.tsx:651 · app/src/components/About.tsx:12
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/privacy-yakguk.astro', import.meta.url), 'utf8');

test('개인정보를 모으지 않고 인터넷·위치 권한이 없다고 밝힌다', () => {
  assert.match(page, /개인정보를 모으지 않아요/);
  assert.match(page, /인터넷을 쓰는 권한과 위치를 읽는 권한이 없어요/);
});

test('폰에 남는 것은 고른 지역 이름뿐이라고 밝힌다', () => {
  assert.match(page, /고른 지역의 이름을 이 폰의 앱 저장 공간에만 저장해요/);
});

test('정부 앱이 아니라는 말과 자료 출처 주소가 있다', () => {
  assert.match(page, /정부나 공공기관이 만든 앱이 아니에요/);
  assert.match(page, /https:\/\/www\.data\.go\.kr\/data\/15000576\/openapi\.do/);
});

test('구글판은 위치 권한과 인터넷 권한이 없다고 안드로이드 앱을 짚어 밝힌다', () => {
  assert.match(page, /안드로이드 앱은 위치를 쓰지 않아요/);
  assert.match(page, /안드로이드 앱에는 인터넷을 쓰는 권한과 위치를 읽는 권한이 없어요/);
});

test('토스판은 내 위치로 찾기를 누를 때만 묻고 저장하거나 보내지 않는다고 밝힌다', () => {
  assert.match(page, /내 위치로 찾기’를 누를 때만 위치를 물어요/);
  assert.match(page, /폰 안에서 가까운 약국을 찾아 가까운 곳부터 보여 주고 거리를 적는 데만 써요/);
  assert.match(page, /저장하지 않고 어디로도 보내지 않아요/);
  assert.match(page, /좌표는 저장하지 않고 어디로도 보내지 않아요/);
});

test('지도 주소에는 약국 자리만 들어간다고 밝힌다', () => {
  assert.match(page, /지도에서 보기’를 누르면 약국 자리만/);
});

test('토스에서 내 위치로 찾기를 쓰면 가장 가까운 약국의 지역 이름을 저장한다고 밝힌다', () => {
  assert.match(page, /토스 미니앱에서 ‘내 위치로 찾기’를 쓰면 가장 가까운 약국이 있는 지역의 이름을 저장해요/);
});

test('앱 저장공간을 지우는 말은 안드로이드 앱으로 좁혀 적는다', () => {
  assert.match(page, /안드로이드 앱은 앱을 지우거나 폰 설정에서 앱 저장공간을 지우면 함께 지워져요/);
});

test('자료 출처 보기와 개인정보 처리방침은 안드로이드 앱의 단추라고 밝힌다', () => {
  assert.match(page, /‘자료 출처 보기’와 ‘개인정보 처리방침’은 안드로이드 앱의 단추예요/);
});

test('대상은 토스 미니앱과 안드로이드 앱이다', () => {
  assert.match(page, /대상: 토스 미니앱 · 안드로이드 앱/);
});

// 지금은 할 일이다. 머지하는 날 적용일의 00일을 실제 날짜로 바꾸고,
// 소스의 「머지하는 날 채울 것」 주석을 뺀 뒤 이 todo를 지운다.
// todo를 지우기 전에는 00일과 그 주석이 남아 있어도 이 파일의 실패 수에 넣지 않는다.
test('적용일이 00일인 채로 나가지 않는다', { todo: '머지하는 날 00일을 실제 날짜로 채우고 머지하는 날 채울 것 주석을 지운 뒤 이 todo를 지운다' }, () => {
  assert.match(page, /적용일: \d{4}년 \d{1,2}월 (?!0+일)\d{1,2}일/);
  assert.doesNotMatch(page, /00일/);
  assert.doesNotMatch(page, /머지하는 날 채울 것/);
});
