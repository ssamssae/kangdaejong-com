import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNowEmptyHref, nowItems } from '../../scripts/check-catalog-public-repos.mjs';

const realSource = readFileSync(new URL('../../src/data/now.ts', import.meta.url), 'utf8');
const realIgnore = JSON.parse(readFileSync(new URL('../../scripts/catalog-public-repos-ignore.json', import.meta.url), 'utf8'));

function source(items) {
  const lines = items.map(item => `      { name: "${item.name}", line: "설명", status: "${item.status}", href: "${item.href}" },`).join('\n');
  return `export const nowActive = [\n  {\n    title: "묶음",\n    items: [\n${lines}\n    ],\n  },\n];\n`;
}

test('the real now page has no live empty link outside the exemption list', () => {
  const result = checkNowEmptyHref({ items: nowItems(realSource), ignore: realIgnore });
  assert.deepEqual(result.emptyHref, []);
  assert.deepEqual(result.staleNowEmptyHref, []);
});

test('a public item with an empty href fails', () => {
  const result = checkNowEmptyHref({
    items: nowItems(source([{ name: '입타', status: '공개', href: '' }])),
    ignore: {},
  });
  assert.deepEqual(result.emptyHref, ['입타']);
});

test('an exempted empty href passes', () => {
  const result = checkNowEmptyHref({
    items: nowItems(source([{ name: '입타', status: '공개', href: '' }])),
    ignore: { nowEmptyHref: [{ name: '입타', reason: '2026-12-08 기준 링크 없음 — 링크를 정하면 이 줄을 지운다' }] },
  });
  assert.deepEqual(result.emptyHref, []);
  assert.deepEqual(result.staleNowEmptyHref, []);
});

test('an in-review item with an empty href passes', () => {
  const result = checkNowEmptyHref({
    items: nowItems(source([{ name: '퇴직금 계산기 세전액', status: '심사 중', href: '' }])),
    ignore: {},
  });
  assert.deepEqual(result.emptyHref, []);
  assert.deepEqual(result.staleNowEmptyHref, []);
});

test('an exemption is stale when the name is gone or the href is already filled', () => {
  const gone = checkNowEmptyHref({
    items: nowItems(source([{ name: '다른 것', status: '공개', href: 'https://example.com' }])),
    ignore: { nowEmptyHref: [{ name: '입타', reason: '옛 면제' }] },
  });
  assert.deepEqual(gone.staleNowEmptyHref, ['입타']);
  const filled = checkNowEmptyHref({
    items: nowItems(source([{ name: '입타', status: '공개', href: 'https://github.com/ssamssae/ipta' }])),
    ignore: { nowEmptyHref: [{ name: '입타', reason: '옛 면제' }] },
  });
  assert.deepEqual(filled.staleNowEmptyHref, ['입타']);
  assert.deepEqual(filled.emptyHref, []);
});

test('nowActive with no items throws', () => {
  assert.throws(() => nowItems('export const nowActive = [\n];\n'), /no items/);
});

test('a nowActive name line without status and href throws', () => {
  const broken = 'export const nowActive = [\n  { name: "입타", line: "설명" },\n];\n';
  assert.throws(() => nowItems(broken), /cannot read status and href/);
});
