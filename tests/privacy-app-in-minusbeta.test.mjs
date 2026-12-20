// T-261220-111: 앱인마이너스베타 공개 방침이 초안 핵심 약속과 어긋나면 실패한다.
// 근거 = ssamssae/app-in-minusbeta origin/main docs/store/privacy-ko.md (blob 601867b).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/privacy-app-in-minusbeta.astro', import.meta.url), 'utf8');

test('회원가입 없이 기기에서 처리한다고 밝힌다', () => {
  assert.match(page, /회원가입이나 로그인 없이 씁니다/);
  assert.match(page, /계산과 기록은 기기에서 처리합니다/);
});

test('기록을 운영자 서버로 자동 전송하지 않는다고 밝힌다', () => {
  assert.match(page, /운영자 서버로 자동 전송하지 않습니다/);
});

test('문의 메일과 시행일이 있다', () => {
  assert.match(page, /href="mailto:minusbetastudio@gmail\.com"/);
  assert.match(page, /minusbetastudio@gmail\.com/);
  assert.match(page, /2026-12-20/);
  assert.match(page, /마이너스베타스튜디오 \(대표 강대종\)/);
});

test('도구 표의 행 이름이 페이지에 있다', () => {
  for (const name of [
    '홈·글자 수',
    '평수·퍼센트·날짜·만 나이·학점',
    '적금·대출·실업급여·주휴수당·4대보험',
    '2027 달력·문 연 약국',
    '사다리요·행운번호 생성기',
    '한컵·단어요',
    '심플 가계부',
    '나눠요',
    '한 걸음 밖',
  ]) {
    assert.match(page, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('초안 절 제목 네 개가 있고 게시 제외 문구는 없다', () => {
  assert.match(page, /어떤 정보를 처리하나요\?/);
  assert.match(page, /언제 다른 앱이나 사이트로 정보가 넘어가나요\?/);
  assert.match(page, /얼마나 보관하며 어떻게 지우나요\?/);
  assert.match(page, /<h2>문의<\/h2>/);
  assert.doesNotMatch(page, /초안 · 미게시/);
  assert.doesNotMatch(page, /게시 주소:/);
  assert.doesNotMatch(page, /초안 검수용 근거/);
  assert.match(page, /canonical="https:\/\/kangdaejong\.com\/privacy-app-in-minusbeta\/"/);
});
