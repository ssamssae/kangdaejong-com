// T-261226-160: /now/ 매출 기준일은 revenue.json 에서, 글 기준일은 손글 날짜로 나뉜다.
//   /bridge/ 커서 칸은 옛 Cursor CLI 를 계속 쓰는 사람만 쓴다고 말한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const read = (file) => readFile(new URL(file, root), 'utf8');
const CURSOR_LINE = '옛 Cursor CLI를 계속 쓰는 분을 위한 브릿지예요. 새로 시작하시면 그록 브릿지를 쓰세요.';
const CURSOR_EN = 'A bridge for people who still use the old Cursor CLI. If you are starting fresh, use the Grok bridge.';
const NOTES_AS_OF = '2026-12-03';

test('revenue as-of comes from revenue.json and the notes as-of stays 2026-12-03', async () => {
  const revenue = JSON.parse(await read('src/data/revenue.json'));
  const latest = [...revenue].sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
  const nowSource = await read('src/data/now.ts');
  const page = await read('src/pages/now.astro');
  const koDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' });
  assert.match(latest.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(nowSource, /asOf: "2026-12-03"/);
  assert.doesNotMatch(nowSource, /2026년 12월 22일|2026-12-22/);
  assert.match(page, /const revenueAsOf = latest\.asOf/);
  assert.match(page, /const notesAsOf = nowHead\.asOf/);
  assert.match(page, /datetime=\{revenueAsOf\}/);
  assert.match(page, /datetime=\{notesAsOf\}/);
  assert.match(page, /매출 기준일/);
  assert.match(page, /글 기준일/);
  assert.doesNotMatch(page, /매출·글/);
  console.log(`실제 revenue.json 최근 기준일 ${latest.asOf} (${koDate.format(new Date(latest.asOf))}), 손글 ${NOTES_AS_OF} (${koDate.format(new Date(NOTES_AS_OF))})`);
});

test('cursor oneLine warns that only the old CLI still works, in Korean and English', async () => {
  const catalog = JSON.parse(await read('public/brand/products/catalog.json'));
  const dict = JSON.parse(await read('src/data/i18n-en.json'));
  const cursor = catalog.products.find((item) => item.id === 'bridge-cursor');
  const others = catalog.products.filter((item) => item.id !== 'bridge-cursor');
  assert.equal(cursor.oneLine, CURSOR_LINE);
  assert.equal(dict[CURSOR_LINE], CURSOR_EN);
  assert.equal(dict['· 매출 기준일'], '· Revenue as of');
  assert.equal(dict['· 글 기준일'], '· Notes as of');
  assert.equal(dict['기준(제품 목록에서 자동)'], '(counted automatically from the product list)');
  assert.equal(dict['기준(제품 목록에서 자동) · 매출·글 2026년 12월 3일 기준'], undefined);
  for (const item of others) assert.doesNotMatch(item.oneLine, /옛 Cursor CLI|Cursor 세션에 질문/);
  const row = await read('src/components/ProductRow.astro');
  const building = await read('src/pages/building/data.json.ts');
  assert.match(row, /\{p\.oneLine\}/);
  assert.match(building, /d: p\.oneLine/);
});

test('built /now/ and /revenue/ show the same revenue as-of when dist exists', async () => {
  const nowPath = new URL('../../dist/now/index.html', import.meta.url);
  const revenuePath = new URL('../../dist/revenue/index.html', import.meta.url);
  if (!existsSync(nowPath) || !existsSync(revenuePath)) {
    console.log('dist 없음 — 지은 화면 비교는 빌드 뒤에 이 시험을 다시 돌린다');
    return;
  }
  const revenue = JSON.parse(await read('src/data/revenue.json'));
  const latest = [...revenue].sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
  const nowHtml = readFileSync(nowPath, 'utf8');
  const revenueHtml = readFileSync(revenuePath, 'utf8');
  const timeText = (html, iso) => {
    const found = html.match(new RegExp(`<time datetime="${iso}"[^>]*>([^<]+)</time>`));
    assert.ok(found, `missing <time datetime="${iso}">`);
    return found[1];
  };
  const koDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' });
  const nowRevenue = timeText(nowHtml, latest.asOf);
  const revenuePage = timeText(revenueHtml, latest.asOf);
  const notes = timeText(nowHtml, NOTES_AS_OF);
  assert.equal(nowRevenue, revenuePage);
  assert.equal(nowRevenue, koDate.format(new Date(latest.asOf)));
  assert.equal(notes, koDate.format(new Date(NOTES_AS_OF)));
  assert.match(nowHtml, /매출 기준일/);
  assert.match(nowHtml, /글 기준일/);
  assert.doesNotMatch(nowHtml, /매출·글 2026년 12월 3일 기준/);
  const bridgeHtml = readFileSync(new URL('../../dist/bridge/index.html', import.meta.url), 'utf8');
  const buildingJson = readFileSync(new URL('../../dist/building/data.json', import.meta.url), 'utf8');
  assert.match(bridgeHtml, new RegExp(CURSOR_LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(buildingJson, new RegExp(CURSOR_LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  console.log(`지은 화면: /now/ 매출 ${nowRevenue} = /revenue/ ${revenuePage} (datetime ${latest.asOf}), 글 ${notes}`);
});
