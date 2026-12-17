// T-261216-128: 문 연 약국 방침이 안드로이드 앱 사실과 어긋나면 실패한다.
// 근거 = ssamssae/yakguk-ait android/app/src/main/AndroidManifest.xml(권한 0) · app/src/memory.ts(지역 이름만 저장).
// T-261217-064: 둘째 판은 토스만 위치를 쓴다. 근거 = yakguk-ait fbc5d4ec
// review/second-edition-1217.md 7절 · app/apps-in-toss.config.ts:11 · app/src/device.ts:3
// app/src/screens/Home.tsx:348 · app/src/screens/Home.tsx:382 · app/src/geo.ts:90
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
  assert.match(page, /폰 안에서 가까운 지역을 고르고 약국까지 거리를 적는 데만 써요/);
  assert.match(page, /저장하지 않고 어디로도 보내지 않아요/);
});

test('지도 주소에는 약국 자리만 들어간다고 밝힌다', () => {
  assert.match(page, /지도에서 보기’를 누르면 약국 자리만/);
});

test('대상은 토스 미니앱과 안드로이드 앱이고 본문 맨 위에 날짜 메모가 있다', () => {
  assert.match(page, /대상: 토스 미니앱 · 안드로이드 앱/);
  assert.match(page, /<main id="main-content"><!-- 머지하는 날 채울 것 -->/);
});

// 지금은 할 일이다. 머지하는 날 적용일의 00일을 실제 날짜로 바꾼 뒤 이 todo를 지운다.
// todo를 지우기 전에는 00일이 남아 있어도 이 파일의 실패 수에 넣지 않는다.
test('적용일이 00일인 채로 나가지 않는다', { todo: '머지하는 날 00일을 실제 날짜로 채우고 이 todo를 지운다' }, () => {
  assert.match(page, /적용일: 2026년 12월 (?!00)\d{2}일/);
  assert.doesNotMatch(page, /00일/);
});
