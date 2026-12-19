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
  assert.ok(
    page.includes('<p>노래 인식에는 Apple의 ShazamKit을 사용합니다. 들은 소리는 ShazamKit이 처리하며, 노래를 찾기 위해 Apple의 Shazam 서비스와 통신합니다. 이 처리에는 Apple의 개인정보처리방침이 적용됩니다. 운영자는 들은 소리, 인식 결과, 기기 정보를 받거나 보관하는 서버를 운영하지 않습니다.</p>'),
    'ShazamKit 문단은 바꾸지 않는다',
  );
  assert.match(page, /href="mailto:minusbetastudio@gmail\.com"/);
  assert.match(page, /적용일: \d{4}년 \d{1,2}월 \d{1,2}일 · 대상: /);
});

// T-261207-039: 다음 판(ssamssae/noraechatgi main 688a686 lib/main.dart)의 기록 지우기·되돌리기·공유와 맞춘다.
test('앱에 있는 기록 지우기를 없다고 적지 않는다', () => {
  assert.doesNotMatch(page, /기록을 지우는 단추가 없습니다/, '‘찾은 노래’ 줄을 밀어 지운다 (Dismissible)');
});

test('기록 줄을 왼쪽으로 밀어 지우고 ‘되돌리기’로 되살린다고 밝힌다', () => {
  assert.match(page, /왼쪽으로 밀면[^<.]*지웁니다/, 'DismissDirection.endToStart');
  assert.match(page, /‘되돌리기’[^<.]*되살립니다/, "SnackBarAction(label: '되돌리기')");
});

test('결과 화면 ‘공유’는 iPhone 공유 화면으로만 넘기고 운영자는 받지 않는다고 밝힌다', () => {
  const paragraphs = [...page.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
  const share = paragraphs.find((p) => p.includes('‘공유’'));
  assert.ok(share, "‘공유’ 단추 문단이 있다 (Key('share'))");
  assert.match(share, /공유 화면/, 'UIActivityViewController');
  assert.match(share, /운영자는[^<.]*받지 않습니다/);
});

// T-261207-045: 기록 파일은 Library/Application Support(백업 제외 없음, noraechatgi main 688a686 lib/song_history.dart) — iPhone 백업에 들어간다.
const storedSection = page.split('<h2>앱이 저장하는 정보</h2>')[1]?.split('<h2>')[0] ?? '';
const storedParagraphs = [...storedSection.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
const backupParagraph = storedParagraphs.find((p) => /iCloud 백업[^<.]*컴퓨터 백업[^<.]*함께 들어갈 수 있습니다/.test(p));

test('찾은 노래 기록을 이 iPhone ‘안에만’ 저장한다고 적지 않는다', () => {
  assert.doesNotMatch(page, /안에만 저장/, 'Application Support 는 iCloud·컴퓨터 백업 대상이고 앱은 백업 제외를 하지 않는다');
});

test('‘앱이 저장하는 정보’ 문단은 기록 파일이 iCloud 백업·컴퓨터 백업에 들어갈 수 있다고 밝힌다', () => {
  assert.ok(storedParagraphs.length > 0, '‘앱이 저장하는 정보’ 아래 문단이 있다');
  assert.ok(backupParagraph, '‘앱이 저장하는 정보’ 문단 가운데 하나에 iCloud 백업·컴퓨터 백업 문장이 있다');
});

test('백업 문장과 같은 문단에서 운영자는 그 백업을 받지 않는다고 밝힌다', () => {
  assert.ok(backupParagraph, '백업 문장이 든 문단이 있다');
  assert.match(backupParagraph, /운영자는[^<.]*받지 않습니다/);
});

// T-261219-095: 1.0.3 판부터 결과 화면 맨 아래 AdMob 배너(ssamssae/noraechatgi main 8a0f140 lib/main.dart·lib/ads/).
const adSection = page.split('<h2>광고(Google AdMob)</h2>')[1]?.split('<h2>')[0] ?? '';

test('광고가 없다는 옛 문장이 없다', () => {
  assert.doesNotMatch(page, /광고를 표시하지 않습니다/, '1.0.3 판부터 결과 화면 배너가 있다');
  assert.doesNotMatch(page, /광고 식별자를 사용하지 않습니다/, '광고 SDK 가 기기 식별자를 처리한다 — 「IDFA 를 쓰지 않는다」로만 좁혀 적는다');
});

test('광고 절은 자리·Google SDK·처리 정보·비맞춤·ATT·동의·운영자 미수신을 밝힌다', () => {
  assert.ok(adSection, '‘광고(Google AdMob)’ 절이 있다');
  assert.match(adSection, /결과 화면 맨 아래에 배너 한 개만/, "if (_phase == _Phase.done) resultBanner");
  assert.match(adSection, /처음 화면과 음악을 듣는 동안에는 광고가 없습니다/);
  assert.match(adSection, /3일 동안은 광고를 요청하지 않습니다/, 'InstallGrace 72시간');
  assert.match(adSection, /Google Mobile Ads SDK/);
  assert.match(adSection, /기기 식별자[^<]*대략적인 위치[^<]*광고·사용 기록[^<]*성능·진단 정보/);
  assert.match(adSection, /맞춤 광고를 요청하지 않습니다/, 'AdRequest(nonPersonalizedAds: true)');
  assert.match(adSection, /광고 식별자\(IDFA\)를 쓰지 않습니다/, 'ATT 창 없음');
  assert.match(adSection, /유럽 경제 지역, 영국, 스위스[^<]*동의 화면/, 'UMP');
  assert.match(adSection, /운영자는[^<.]*받거나 보관하는 서버를 운영하지 않습니다/);
  assert.match(adSection, /href="https:\/\/policies\.google\.com\/privacy"/);
  assert.match(adSection, /href="https:\/\/policies\.google\.com\/technologies\/partner-sites"/);
});
