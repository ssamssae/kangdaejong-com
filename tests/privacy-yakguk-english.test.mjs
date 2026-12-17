// T-261217-069: 둘째 판 안내의 「적용일: … · 대상: …」 문장이 영어 사전 열쇠에 글자 그대로 있어야 한다.
// 안내 쪽(src/pages/privacy-yakguk.astro)의 날짜만 바꾸고 영어 짝을 빼면 이 시험이 실패한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/privacy-yakguk.astro', import.meta.url), 'utf8');
const dict = JSON.parse(readFileSync(new URL('../src/data/i18n-en.json', import.meta.url), 'utf8'));

test('안내 쪽 적용일 문장이 영어 사전의 열쇠에 글자 그대로 있다', () => {
  const match = page.match(/적용일: [^<\n]+ · 대상: [^<\n]+/);
  assert.ok(match, '안내 쪽에 「적용일: … · 대상: …」 문장이 없다');
  const sentence = match[0];
  assert.equal(
    Object.prototype.hasOwnProperty.call(dict, sentence) && typeof dict[sentence] === 'string' && dict[sentence].length > 0,
    true,
    `영어 짝이 없다: ${sentence}`,
  );
});
