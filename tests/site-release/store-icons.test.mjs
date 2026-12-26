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
  assert.match(css, /li\[data-store="pickle"\] \.tb-tile\{background-size:cover\}/);
});
