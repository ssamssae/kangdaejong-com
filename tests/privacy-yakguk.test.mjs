// T-261216-128: 문 연 약국 방침이 안드로이드 앱 사실과 어긋나면 실패한다.
// T-261219-096: 토스 미니앱 둘째 판(위치로 찾기)과 응원 결제(990원)도 사실대로 밝힌다.
// 근거 = ssamssae/yakguk-ait android/app/src/main/AndroidManifest.xml(권한 0) · app/src/memory.ts(지역 이름만 저장).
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

test('토스 미니앱 위치는 누를 때만 읽고 저장·전송하지 않는다고 밝힌다', () => {
  assert.match(page, /‘내 위치로 찾기’를 누를 때만/);
  assert.match(page, /저장하거나 운영자에게 보내지 않아요/);
  assert.match(page, /지역의 이름만/);
});

test('응원 결제는 선택이고 운영자가 받는 값을 밝힌다', () => {
  assert.match(page, /개발자 응원하기 ☕’는 원하는 사람만 누르는 990원 인앱 결제/);
  assert.match(page, /응원 외에 주는 것은 없고/);
  assert.match(page, /이름, 연락처, 카드·계좌 번호를 받지 않아요/);
  assert.match(page, /익명 식별 키/);
  assert.doesNotMatch(page, /회원가입, 결제, 광고가 없어요/);
});
