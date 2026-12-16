// T-261216-128: 문 연 약국 방침이 안드로이드 앱 사실과 어긋나면 실패한다.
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
