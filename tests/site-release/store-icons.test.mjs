// T-261226-087: 듬뿍 칸의 피클 자리는 피클 앱 아이콘이다.
// 12/24 에 pickle.com 사이트 표식(검은 테)을 앱 아이콘 자리에 넣었던 일이 다시 생기지 않게 잠근다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { appStores } from '../../src/lib/catalog.mjs';

const pub = (p) => new URL(`../../public${p}`, import.meta.url);
const stores = appStores({ links: { pickle: 'https://pickle.com/s/example' } });

test('every app store place points at an icon file that exists', () => {
  assert.deepEqual(stores.map((s) => s.key), ['apple', 'google', 'toss', 'pickle']);
  for (const s of stores) assert.ok(existsSync(pub(s.icon)), `${s.key}: ${s.icon} 파일 없음`);
});

test('the pickle place shows the Pickle app icon, not the pickle.com site mark', () => {
  const pickle = stores.find((s) => s.key === 'pickle');
  assert.equal(pickle.icon, '/store-icons/pickle-app.webp');
  // 옛 사이트 표식 파일은 다시 넣지 않는다.
  assert.ok(!existsSync(pub('/store-icons/pickle.webp')), '옛 pickle.webp(사이트 표식)가 다시 들어왔다');
  // 앱스토어 「피클: 나만의 AI 에이전트」(com.pickle.client) 아이콘 그대로다. 피클이 아이콘을 바꾸면 그림과 이 값을 같이 고친다.
  assert.equal(createHash('sha256').update(readFileSync(pub(pickle.icon))).digest('hex'), 'f3c0fde1889fe9d6c5f926a8b1cb9a25dfc5667a8553bb674b53b8a3cd3bd534');
});

test('the pickle tile fills its place because it is a whole app icon', () => {
  const css = readFileSync(new URL('../../src/styles/pages.css', import.meta.url), 'utf8');
  assert.match(css, /li\[data-store="pickle"\] \.tb-tile img\{width:100%;height:100%;object-fit:cover\}/);
});

// T-261227-103: 화면을 어둡게 바꾸는 크롬 확장(Dark Reader 4.9.135 재현)이 background: var(--bg) var(--tile) 의 그림을 지웠다
// (대종님 12/27 「애플 구글 토스 피클앱 아이콘 어디감?」). 가게 그림은 배경이 아니라 img 로 넣는다.
test('store pictures are real images, not CSS backgrounds that dark mode extensions drop', () => {
  const read = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
  for (const f of ['components/MainProducts.astro', 'pages/books/index.astro', 'pages/books/[slug].astro']) {
    assert.doesNotMatch(read(f), /--tile|class="tb-tile"/, `${f}: 그림 칸은 StoreTile 부품으로만`);
    assert.equal((read(f).match(/<StoreTile icon=/g) ?? []).length, 2, f);
  }
  assert.doesNotMatch(read('styles/pages.css'), /--tile/);
  const tile = read('components/StoreTile.astro');
  assert.match(tile, /<img src=\{icon\} alt=""/);
  // 검은 애플 그림은 글자색을 따라가야 어두운 화면에서도 보인다. 그림은 파일과 같은 것이다.
  assert.match(tile, /fill="currentColor"/);
  const path = readFileSync(pub('/store-icons/apple.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
  assert.ok(tile.includes(path), 'StoreTile 의 애플 그림이 apple.svg 와 다르다');
});
