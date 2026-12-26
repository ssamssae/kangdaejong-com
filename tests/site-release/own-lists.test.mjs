// T-261226-166: 따로 뺀 두 목록(쉼표클럽 /shimpyo/ · 라인 이모티콘 /line/)의 자료가 스스로 맞는지 잠근다.
// 쪽·홈·영어 사전에 적힌 수가 자료에서 센 수와 다르면 여기서 막힌다. 화면은 tests/own-lists.spec.mjs 가 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { AUTHOR_URL, CHECKED_AT as LINE_AT, LINE_FACES, LINE_GROUPS, linePacks, lineTotals, packKind } from '../../src/data/line-packs.mjs';
import { ALBUMS, CHECKED_AT as SONG_AT, MORE_LISTS, PLAYLIST_ALL, songCount } from '../../src/data/shimpyo-songs.mjs';
import { newBooks } from '../../src/data/new-books.mjs';
import { freeBooks, groupItems, product } from '../../src/lib/catalog.mjs';

const file = (p) => new URL(`../../${p}`, import.meta.url);
const has = (p) => fs.existsSync(file(p));
const dict = JSON.parse(fs.readFileSync(file('src/data/i18n-en.json'), 'utf8'));
const unique = (list) => assert.equal(new Set(list).size, list.length);

test('LINE list: every pack is listed once with a store page, a size and its pictures', () => {
  assert.deepEqual(LINE_GROUPS.map((g) => [g.key, g.packs.length]), [['ko', 12], ['ja', 12], ['emoji', 2]]);
  assert.deepEqual(lineTotals, { packs: 26, pictures: 912 });
  for (const key of ['id', 'img', 'ko', 'href']) unique(linePacks.map((p) => p[key]));
  for (const p of linePacks) {
    assert.match(p.href, p.shop === 'emojishop' ? /^https:\/\/store\.line\.me\/emojishop\/product\/[0-9a-f]{24}\/ja$/ : /^https:\/\/store\.line\.me\/stickershop\/product\/\d{8}\/(ko|ja)$/);
    assert.ok([16, 32, 40].includes(p.count), p.id);
    assert.ok(LINE_FACES.some((f) => f.who === p.who), p.who);
    // 일본판·이모지는 가게 이름(일본어)과 우리말 이름이 둘 다 있고, 한국판은 가게 이름이 곧 우리말 이름이다.
    assert.equal(Boolean(p.ja), p.group !== 'ko', p.id);
    if (p.ja) assert.match(p.ja, /[ぁ-んァ-ン]/);
    for (const name of [`${p.img}.webp`, `${p.img}-set.webp`]) assert.ok(has(`public/line-packs/${name}`), name);
    assert.equal(has(`public/line-packs/${p.img}-move.webp`), Boolean(p.move), p.id);
    assert.equal(packKind(p).startsWith('움직이는'), Boolean(p.move));
  }
  // 한국판과 일본판은 캐릭터마다 묶음 수가 같다.
  const byWho = (key) => LINE_FACES.map((f) => linePacks.filter((p) => p.group === key && p.who === f.who).length);
  assert.deepEqual(byWho('ko'), byWho('ja'));
  assert.deepEqual(fs.readdirSync(file('public/line-packs/')).length, linePacks.length * 2 + linePacks.filter((p) => p.move).length);
});

test('Shimpyo Club list: the twenty songs of the full playlist, once each, in seven albums', () => {
  const songs = ALBUMS.flatMap((a) => a.songs);
  assert.deepEqual([ALBUMS.length, songs.length, songCount], [7, 20, 20]);
  unique(songs.map((s) => s.id));
  for (const s of songs) { assert.match(s.id, /^[\w-]{11}$/); assert.match(s.length, /^\d:[0-5]\d$/); }
  for (const a of ALBUMS) assert.ok(has(`public/shimpyo-covers/${a.key}.webp`), a.key);
  for (const url of [PLAYLIST_ALL, ...MORE_LISTS.map((l) => l.href)]) assert.match(url, /^https:\/\/www\.youtube\.com\/playlist\?list=PL[\w-]+$/);
  assert.equal(product('shimpyo').links.web, PLAYLIST_ALL);
  assert.equal(product('shimi-sticker').links.store, AUTHOR_URL);
});

test('the counts and check dates written in sentences follow the data', () => {
  for (const at of [LINE_AT, SONG_AT]) assert.match(at, /^\d{4}-\d{2}-\d{2}$/);
  for (const key of [`라인 이모티콘 ${lineTotals.packs}묶음`, `AI로 만든 노래 ${songCount}곡이 유튜브에서 이어서 나와요.`, `${songCount}곡이 이어서 나와요.`]) {
    assert.ok(dict[key], key);
    assert.ok(dict[key].includes(String(key.includes('묶음') ? lineTotals.packs : songCount)), dict[key]);
  }
});

// T-261226-180: 전자책 목록(/books/) = 파는 책(new-books.mjs) + 무료 책(정본의 PDF 책). 정본의 책이 두 곳 가운데 꼭 한 곳에 있다.
test('e-book list: every live book is either sold in stores or free, and the counts in sentences match', () => {
  const [sold, free] = [newBooks.map((b) => b.slug), freeBooks().map((p) => p.id)];
  assert.deepEqual([...sold, ...free].toSorted(), groupItems('books').map((p) => p.id).toSorted());
  for (const b of newBooks) assert.equal(product(b.slug).links.page, `/books/${b.slug}/`);
  for (const p of freeBooks()) assert.ok(has(`public${p.links.pdf}`) && p.pages > 0, p.id);
  for (const key of [`전자책 ${sold.length + free.length}권`, `서점에서 파는 책 ${sold.length}권과 무료 책 ${free.length}권이에요.`]) assert.ok(dict[key], key);
});
