import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertBuildingOgFresh, buildingOgStamp, buildingPictureParts } from '../../scripts/render-building-og.mjs';

const html = readFileSync('public/building/index.html', 'utf8');
const stamp = readFileSync('scripts/building-og.stamp', 'utf8');

test('building og stamp matches the current page', () => {
  assertBuildingOgFresh(html, stamp);
  assert.match(stamp, /^[a-f0-9]{64}\n$/);
});

test('building og png is 1200x630', () => {
  const buf = readFileSync('public/building/og.png');
  assert.ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])));
  assert.equal(buf.toString('ascii', 12, 16), 'IHDR');
  assert.equal(buf.readUInt32BE(16), 1200);
  assert.equal(buf.readUInt32BE(20), 630);
});

test('a changed face asks to re-render', () => {
  const fake = html.replace('fill="#fffaf2"', 'fill="#fffaf3"');
  assert.notEqual(fake, html);
  assert.throws(() => assertBuildingOgFresh(fake, stamp), /node scripts\/render-building-og\.mjs 를 돌리세요/);
});

test('a changed sign font asks to re-render', () => {
  const needle = 'h1,h2,.sign,.n{font-family:"Do Hyeon",Pretendard,sans-serif;font-weight:400;line-height:1.08;margin:0}';
  const fake = html.replace(needle, needle.replace('"Do Hyeon"', '"Other Face"'));
  assert.notEqual(fake, html);
  assert.throws(() => assertBuildingOgFresh(fake, stamp), /node scripts\/render-building-og\.mjs 를 돌리세요/);
});

test('product list and lower copy do not change the stamp', () => {
  const parts = buildingPictureParts(html);
  const outside = [
    '찾는 제품이 없어요. 다른 말로 찾아보세요.',
    '제품 찾기 (예: 자막, 텔레그램)',
    '널리 인간을 이롭게',
    '접은 것도 그대로 적어요',
    '목록을 불러오지 못했어요',
  ];
  for (const text of outside) {
    assert.equal(html.includes(text), true, text);
    assert.equal(parts.includes(text), false, text);
    assert.equal(buildingOgStamp(html.replace(text, `${text}바뀜`)), buildingOgStamp(html));
  }
});
