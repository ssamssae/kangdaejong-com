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

// T-261223-024: 앱 코드와 두 서버(첫이름 worker, 토정비결 terran-worker)로 다시 확인한 사실.
test('Firebase 가 모으는 정보와 진단 기록을 밝힌다', () => {
  assert.match(page, /폰 모델, 운영체제 판, 언어, 시간대, 앱 판이 Google Firebase에 갈 수 있습니다/);
  assert.match(page, /운영자가 넣은 이용 분석 도구도 없습니다/);
  assert.doesNotMatch(page, /광고와 이용 분석 도구가 없습니다/);
});

test('첫이름이 보내는 윤달 여부와 결제 전 동의를 밝힌다', () => {
  assert.match(page, /태어난 날, 양력·음력, 윤달 여부, 주문번호와 스토어 결제 확인 정보를/);
  assert.match(page, /결제하기 전에 보내는 정보와 받는 회사를 알리고 동의를 받습니다/);
  assert.match(page, /체크를 풀어 거둘 수 있습니다/);
  assert.match(page, /받은 이름과 풀이, 정보를 보내는 데 동의했는지/);
});

test('앱에 없는 사진 읽기와 응급의료포털 단추를 말하지 않는다', () => {
  assert.match(page, /「백업 가져오기」와 PDF 합치기에서 직접 고른 것만 폰 안에서 읽습니다/);
  assert.doesNotMatch(page, /사진은 직접 고른 것만/);
  assert.doesNotMatch(page, /응급의료포털/);
});

// T-261224-011: 첫이름 서버(cheotireum worker)가 실제로 하는 일. 첫이름 자체 방침(cheotireum web/privacy.html)과 같은 사실이다.
const companies = () => /<h2>어느 회사가 정보를 처리하나요\?<\/h2>([\s\S]*?)<h2>/.exec(page)[1];

test('이름 만들기를 이어받는 회사를 재위탁까지 적고 회사마다 연락처와 보관 기간이 있다', () => {
  const rows = companies().match(/<li>[\s\S]*?<\/li>/g);
  for (const name of ['Anthropic, PBC', 'OpenRouter, Inc.', 'Amazon Web Services, Inc.', 'Cloudflare, Inc.']) {
    const row = rows.find((r) => r.includes(`<strong>${name}(미국)</strong>`));
    assert.ok(row, name);
    assert.match(row, /[a-z-]+@[a-z.]+/, name);
    assert.match(row, /보관 기간: /, name);
  }
  assert.doesNotMatch(companies(), /각 회사의 정책에 따름/);
});

test('결제 확인에 실패하면 영수증 원문을 보관한다고 두 곳에 밝힌다', () => {
  assert.match(page, /결제 확인에 실패하면 [^.]*영수증 원문/);
  assert.match(page, /<li>첫이름 결제 확인에 실패한 기록\(영수증 원문 포함\): 결제 문제가 풀릴 때까지/);
});

test('AI 회사에 이름 후보와 한자도 간다고 밝힌다', () => {
  assert.match(page, /오행 개수, 만들고 있는 이름 후보와 한자만 보냅니다/);
});

// T-261224-009: 첫이름 서버(cheotireum worker/src/naming/llm.ts)가 Gemini 를 부르지 않는다. 결제·알림·번역의 Google 은 그대로다.
test('AI 회사 목록에 Google 이 없고 바뀐 날과 까닭을 적는다', () => {
  const companies = /<h2>어느 회사가 정보를 처리하나요\?<\/h2>([\s\S]*?)<h2>/.exec(page)[1];
  assert.match(companies, /Anthropic, PBC\(미국\)/);
  assert.match(companies, /OpenRouter, Inc\.\(미국\)/);
  assert.doesNotMatch(companies, /Google/);
  assert.equal(page.split('시행일: 2026-12-24').length - 1, 2);
  assert.match(page, /예비 AI 회사에서 Google LLC를 뺐습니다\(앞 판 2026-12-23\)/);
});
