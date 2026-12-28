import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pingSrc, srcPath } from '../src/lib/src-ping.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

async function callsFor(search, fetchFn) {
  const calls = [];
  const send = fetchFn ?? ((url, opts) => {
    calls.push({ url, opts });
    return Promise.resolve({ ok: true });
  });
  await pingSrc({ search, fetchFn: send });
  return calls;
}

test('실제 주소 ?src=yt-shimpyo 는 /in/yt-shimpyo 를 한 번 부른다', async () => {
  const calls = await callsFor('?src=yt-shimpyo');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/in/yt-shimpyo');
  assert.equal(srcPath('?src=yt-shimpyo'), '/in/yt-shimpyo');
  assert.equal(calls[0].opts.method, 'GET');
  assert.equal(calls[0].opts.body, undefined);
  assert.deepEqual(Object.keys(calls[0].opts).sort(), ['cache', 'credentials', 'keepalive', 'method', 'referrerPolicy']);
});

test('부를 때 쿠키와 referrer 를 보내지 않는다', async () => {
  const calls = await callsFor('?src=yt-shimpyo');
  assert.equal(calls[0].opts.credentials, 'omit');
  assert.equal(calls[0].opts.referrerPolicy, 'no-referrer');
  assert.equal(calls[0].opts.cache, 'no-store');
  assert.equal(calls[0].opts.keepalive, true);
});

test('YT-Shimpyo 는 소문자 경로 /in/yt-shimpyo 다', async () => {
  const calls = await callsFor('?src=YT-Shimpyo');
  assert.deepEqual(calls.map((call) => call.url), ['/in/yt-shimpyo']);
  assert.equal(srcPath('?src=YT-Shimpyo'), '/in/yt-shimpyo');
  assert.equal(srcPath('?src=' + 'a'.repeat(32)), '/in/' + 'a'.repeat(32));
});

test('src 없음·빈 값·한글·경로 탈출·33자·둘 이상은 부르지 않는다', async () => {
  const bad = [
    '',
    '?',
    '?foo=1',
    '?src=',
    '?src=한글',
    '?src=../a',
    '?src=' + 'a'.repeat(33),
    '?src=a&src=b',
    '?SRC=yt-shimpyo',
  ];
  for (const search of bad) {
    const calls = [];
    await pingSrc({
      search,
      fetchFn: (url) => {
        calls.push(url);
        return Promise.resolve();
      },
    });
    assert.deepEqual(calls, [], search);
    assert.equal(srcPath(search), null, search);
  }
});

test('fetch 가 거절하거나 바로 던져도 함수는 던지지 않는다', async () => {
  await assert.doesNotReject(() => pingSrc({
    search: '?src=yt-shimpyo',
    fetchFn: () => Promise.reject(new Error('rejected')),
  }));
  await assert.doesNotReject(() => pingSrc({
    search: '?src=yt-shimpyo',
    fetchFn: () => { throw new Error('thrown'); },
  }));
  await assert.doesNotReject(() => pingSrc({
    search: '?src=../a',
    fetchFn: () => { throw new Error('should not run'); },
  }));
});

test('첫 화면 스크립트만 한 번 부르고 받는 자리는 맨 앞 규칙이다', () => {
  const index = read('src/pages/index.astro');
  const calls = index.match(/pingSrc\(/g) ?? [];
  assert.equal(calls.length, 1);
  assert.match(index, /pingSrc\(\{ search: location\.search \}\)/);
  const pages = readFileSync(path.join(root, 'src/pages/go/tojeong.astro'), 'utf8');
  assert.equal(pages.includes('src-ping'), false);
  assert.equal(pages.includes('pingSrc'), false);

  const redirects = read('public/_redirects');
  const firstRule = redirects.split('\n').find((line) => line && !line.startsWith('#'));
  assert.equal(firstRule, '/in/* /in.txt 200');
  assert.match(read('public/_headers'), /\/in\/\*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex/);
  assert.equal(read('public/in.txt'), 'ok\n');
});

function bundled(html) {
  const parts = [html];
  const seen = new Set();
  const queue = [];
  for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) queue.push(src.split('?')[0]);
  while (queue.length) {
    const src = queue.pop();
    const rel = src.startsWith('/') ? src.slice(1) : src;
    if (seen.has(rel)) continue;
    seen.add(rel);
    const file = path.join(root, 'dist', rel);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    parts.push(text);
    const dir = path.posix.dirname(rel);
    for (const match of text.matchAll(/(?:from|import)\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const spec = match[1] || match[2];
      if (!spec || spec.startsWith('http')) continue;
      const next = spec.startsWith('/') ? spec : path.posix.normalize(path.posix.join(dir, spec));
      queue.push(next.split('?')[0]);
    }
  }
  return parts.join('\n');
}

test('빌드 결과의 첫 화면만 /in/ 을 부르고 photo 에는 없다', () => {
  const indexFile = path.join(root, 'dist/index.html');
  assert.ok(existsSync(indexFile), 'dist/index.html 없음 — 먼저 npm run build');
  const home = bundled(readFileSync(indexFile, 'utf8'));
  assert.match(home, /\/in\//);
  assert.match(home, /credentials:"omit"|credentials:\s*"omit"|credentials:\s*'omit'/);
  assert.match(home, /referrerPolicy:"no-referrer"|referrerPolicy:\s*"no-referrer"|referrerPolicy:\s*'no-referrer'/);
  assert.equal(read('dist/in.txt'), 'ok\n');
  assert.match(read('dist/_redirects'), /^\/in\/\* \/in\.txt 200$/m);
  assert.match(read('dist/_headers'), /\/in\/\*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex/);

  const photoFile = path.join(root, 'dist/photo/index.html');
  assert.ok(existsSync(photoFile), 'dist/photo/index.html 없음');
  const photo = bundled(readFileSync(photoFile, 'utf8'));
  assert.doesNotMatch(photo, /\/in\//);
  assert.doesNotMatch(photo, /pingSrc/);
});
