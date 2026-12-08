import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNowEmptyHref, nowItems } from '../../scripts/check-catalog-public-repos.mjs';

// T-261208-062 U3: /now/ 「하는 중」 목록은 catalog 의 운영 중 제품에서 자동으로 나온다(U1 의 show.now 칸은 걷어냈다).
//   시험 줄 = 공개 도구(kind tool). href 는 대표 링크(primary) — https 주소면 links.web, GitHub 주소면 repo, 빈 글이면 대표 링크 없음.
const realCatalog = JSON.parse(readFileSync(new URL('../../public/brand/products/catalog.json', import.meta.url), 'utf8'));
const realIgnore = JSON.parse(readFileSync(new URL('../../scripts/catalog-public-repos-ignore.json', import.meta.url), 'utf8'));

function source(items) {
  return { products: items.map((item, index) => {
    const repo = /^https:\/\/github\.com\//.test(item.href) ? item.href : undefined;
    const web = item.href && !repo ? item.href : undefined;
    return { id: `row-${index}`, name: item.name, kind: 'tool', status: item.status === '심사 중' ? 'review' : 'live', order: index + 1, oneLine: '설명',
      ...(repo ? { repo, primary: 'repo' } : web ? { primary: 'web' } : {}), links: web ? { web } : {} };
  }) };
}

test('the real now page has no live empty link outside the exemption list', () => {
  const result = checkNowEmptyHref({ items: nowItems(realCatalog), ignore: realIgnore });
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

test('a catalog with no now rows throws', () => {
  assert.throws(() => nowItems({ products: [] }), /no live products for \/now\//);
});

test('a live product without a oneLine throws', () => {
  const broken = { products: [{ id: 'ipta', name: '입타', kind: 'tool', status: 'live', order: 1, primary: 'repo', repo: 'https://github.com/ssamssae/ipta', links: {} }] };
  assert.throws(() => nowItems(broken), /without name or oneLine/);
});
