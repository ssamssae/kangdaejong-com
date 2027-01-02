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

test('따로 적은 기능 말고는 기록을 운영자 서버로 보내지 않는다고 밝힌다', () => {
  assert.match(page, /「인터넷으로 정보를 보내는 기능」에 적은 것이 아니면 운영자 서버로 보내지 않습니다/);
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
  assert.equal(page.split('시행일: 2027-01-03').length - 1, 2);
  assert.match(page, /예비 AI 회사에서 Google LLC를 뺐습니다\(앞 판 2026-12-23\)/);
});

// T-261224-023: AI 초대장 칸. 근거 = agent-invites src/app.ts·db.ts(060eb3f), app-in-minusbeta #89 의 칸, D1 위치 실측(SIN).
test('AI 초대장이 보내고 저장하는 것을 밝힌다', () => {
  assert.match(page, /AI 초대장\(안드로이드 앱, 아이폰 앱 1\.0\.1부터\):/);
  assert.doesNotMatch(page, /AI 초대장\(안드로이드 앱, 아이폰 앱 1\.0\.1부터, 듬뿍 웹\):/);
  assert.match(page, /듬뿍 웹에서는 2027-01-02에 이 칸을 뺐습니다\. 그 전에 웹에서 올리거나 받은 기록은 아래 보관 기간을 따릅니다\./);
  assert.match(page, /듬뿍 웹에서 올린 초대장은 그 칸이 없어져 직접 내릴 수 없습니다\. 초대 코드를 메일로 보내 주시면 지웁니다\./);
  assert.match(page, /바뀐 점: 듬뿍 웹에서 AI 초대장을 뺐다는 것과, 그 전에 웹에서 올린 초대장을 지우는 방법을 적었습니다\(앞 판 2026-12-26\)\./);
  assert.match(page, /2026-12-26에 바뀐 점: AI 초대장을 받은 기록을 1년 뒤 저절로 지운다는 것과, 회수된 초대장을 표시해 둔다는 것을 적었습니다\(앞 판 2026-12-24\)\./);
  assert.match(page, /아이폰 앱에는 1\.0\.1부터 있습니다/);
  assert.match(page, /이 칸이 만든 기기 표시를 운영자 서버로 보내 이미 받은 초대장이 있는지 확인합니다/);
  assert.match(page, /초대 코드만 저장하고 나머지는 버립니다/);
  assert.match(page, /받은 시각, 기기 표시와 IP 주소를 바꾼 값, 「잘 됐어요·안 돼요·안 쓸래요」/);
  assert.match(page, /버드와 부이는 받은 초대장이 30분 뒤 저절로 회수됐는지도 저장합니다/);
  assert.match(page, /원래 IP 주소와 기기 표시는 서버에 저장하지 않습니다/);
  assert.match(page, /버드·피클·부이의 초대 코드는 [^.]*각 회사의 초대 주소로 보냅니다/);
});

test('AI 초대장의 맡긴 회사, 저장 위치, 지우는 법을 밝힌다', () => {
  assert.match(companies(), /두 유료 기능과 AI 초대장이 운영자 서버로 보내는 정보 전부/);
  assert.match(companies(), /AI 초대장이 싱가포르이며/);
  assert.match(companies(), /이 칸을 열지 않으면 정보를 보내지 않습니다/);
  assert.match(page, /「내리기」를 누르면 함께 지웁니다/);
  // 근거 = agent-invites src/db.ts CLAIM_KEEP_MS(1년), src/app.ts purgeIfDue(날마다 04:30). 초대 코드를 저절로 지우는 길은 없다(T-261226-069).
  assert.match(page, /받은 기록은 받은 지 1년 뒤 저절로 지웁니다/);
  assert.match(page, /초대 코드는 올린 사람이 내릴 때까지 남습니다/);
  assert.doesNotMatch(page, /저절로 지우는 날은 정해져 있지 않습니다/);
});

test('앱 1.0.1 이 새 칸을 묻고 받는 것과 그때 넘어가는 IP 주소를 밝힌다', () => {
  assert.match(page, /새 칸 받기\(앱 1\.0\.1부터\):<\/strong> 앱을 켜면 운영자의 웹\(terran\.kangdaejong\.com\)/);
  assert.match(page, /새 칸을 물어볼 때의 IP 주소/);
  assert.match(page, /이름, 기록, 기기 번호는 보내지 않습니다/);
});
