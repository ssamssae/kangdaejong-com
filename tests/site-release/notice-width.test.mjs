import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// T-261221-009: 공지 글(/notice/<id>/) 본문은 공지 목록·머리말과 같은 home-width 를 쓴다.
// 대종님 12/21 「공지는 꽉찬느낌인데 반성문 본문은 얇아」 — 읽기 폭(--tone-prose-max)으로 다시 좁히면 막는다.
const dir = new URL('../../src/pages/notice/', import.meta.url);
const posts = readdirSync(dir).filter((name) => name.endsWith('.astro') && name !== 'index.astro');

// T-261221-090: 홍익인간 공지(12/13)를 대종님 지시로 내려 글이 반성문 2개만 남는다.
test('notice posts exist', () => {
  assert.ok(posts.length >= 2, `notice posts found: ${posts.join(', ')}`);
});

for (const name of posts) {
  test(`notice post ${name} uses the list width`, () => {
    const source = readFileSync(new URL(name, dir), 'utf8');
    assert.match(source, /<main[^>]*class="[^"]*\bhome-width\b[^"]*\bnotice-page\b/, 'main must be home-width notice-page');
    const rules = [...source.matchAll(/\.notice-page article\s*\{([^}]*)\}/g)].map((m) => m[1]);
    for (const rule of rules) {
      assert.doesNotMatch(rule, /max-width/, `.notice-page article must not narrow the body: ${rule.trim()}`);
    }
  });
}
