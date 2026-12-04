// T-261204-076: 노래찾기 공개 개인정보 처리 안내가 앱 실제 동작과 다시 어긋나면 실패한다.
// 근거 = ssamssae/noraechatgi main a6802b4 (lib/song_history.dart · lib/main.dart · ios/Runner/Info.plist).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/privacy-noraechatgi.astro', import.meta.url), 'utf8');

test('앱 동작과 다른 옛 문장이 없다', () => {
  assert.doesNotMatch(page, /찾은 노래 기록을 저장하지 않습니다/, '앱은 찾은 노래 기록을 기기에 저장한다 (song_history.dart)');
  assert.doesNotMatch(page, /누른 동안에만/, '마이크는 찾기를 누르면 최대 15초 동안 듣는다 (Info.plist)');
  assert.doesNotMatch(page, /iPhone 앱 1\.0\.0/, '대상 줄은 옛 1.0.0 판이 아니다');
});

test('찾은 노래 기록을 기기에 저장한다고 밝힌다', () => {
  assert.match(page, /찾은 노래 기록을[^<.]*(기기|iPhone)[^<.]*저장합니다/);
  assert.match(page, /최대 100곡/);
  assert.match(page, /앱을 지우면[^<.]*기록[^<.]*지워집니다/);
});

test('마이크는 찾기를 누르면 최대 15초 동안만 쓴다고 밝힌다', () => {
  assert.match(page, /찾기[^<.]*누르면 최대 15초 동안만/);
});

test('제목 복사와 외부 링크 단추를 앱 이름 그대로 밝힌다', () => {
  assert.match(page, /‘제목 복사’[^<]*클립보드/);
  assert.match(page, /‘Apple Music에서 보기’/);
  assert.match(page, /‘자세히 보기’/);
  assert.match(page, /‘찾은 노래’ 목록/);
});

test('그대로 맞는 문장과 연락처·적용일 줄은 남아 있다', () => {
  assert.match(page, /광고를 표시하지 않습니다/);
  assert.ok(
    page.includes('<p>노래 인식에는 Apple의 ShazamKit을 사용합니다. 들은 소리는 ShazamKit이 처리하며, 노래를 찾기 위해 Apple의 Shazam 서비스와 통신합니다. 이 처리에는 Apple의 개인정보처리방침이 적용됩니다. 운영자는 들은 소리, 인식 결과, 기기 정보를 받거나 보관하는 서버를 운영하지 않습니다.</p>'),
    'ShazamKit 문단은 바꾸지 않는다',
  );
  assert.match(page, /href="mailto:minusbetastudio@gmail\.com"/);
  assert.match(page, /적용일: \d{4}년 \d{1,2}월 \d{1,2}일 · 대상: /);
});
