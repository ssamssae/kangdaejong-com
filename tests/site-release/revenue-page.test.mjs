import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';
import { parse } from 'parse5';

const root = new URL('../../', import.meta.url);
const read = (file) => readFile(new URL(file, root), 'utf8');
const loadRevenue = async () => JSON.parse(await read('src/data/revenue.json'));
const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const text = (node) => (node.value ?? (node.childNodes ?? []).map(text).join('')).trim();
const findAll = (node, predicate) => [
  ...(predicate(node) ? [node] : []),
  ...(node.childNodes ?? []).flatMap((child) => findAll(child, predicate)),
];

test('every published won amount has a source; unconfirmed amounts are null', async () => {
  const periods = await loadRevenue();
  assert.ok(periods.length > 0);
  for (const { asOf, period, total, channels } of periods) {
    assert.match(asOf, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(period.trim());
    assert.ok(channels.length > 0);
    for (const item of [total, ...channels]) {
      assert.ok(item.channel.trim());
      if (item.amountKrw === null) continue;
      assert.ok(Number.isSafeInteger(item.amountKrw), `${period} / ${item.channel}: integer won amount`);
      assert.ok(item.source?.trim(), `${period} / ${item.channel}: missing source`);
    }
  }
});

test('initial amounts match the real Dec 10 notice and Dec 1–3 public record', async () => {
  const periods = await loadRevenue();
  const notice = await read('src/pages/notice/ai-ceo-reflection-2026-12-10.astro');
  const now = await read('src/data/now.ts');
  const recent = periods.find(({ asOf }) => asOf === '2026-12-10');
  const earlier = periods.find(({ asOf }) => asOf === '2026-12-03');
  const won = (value) => Number(value.replaceAll(',', ''));
  const [, reported] = notice.match(/지난 30일 매출: ([\d,]+)원/);
  const [, unit, count] = notice.match(/토스 미니앱 「2027 신년 토정비결」 ([\d,]+)원 결제 (\d+)건/);
  const [, zeroCount] = now.match(/period: "2026년 12월 1~3일"[^}]*토스 결제 (\d+)건/);
  const toss = (period) => period.channels.find(({ channel }) => channel === '토스 미니앱');

  assert.equal(recent.total.amountKrw, won(reported));
  assert.ok(recent.total.source.endsWith('/notice/ai-ceo-reflection-2026-12-10/'));
  assert.equal(toss(recent).amountKrw, won(unit) * Number(count));
  assert.equal(toss(recent).source, recent.total.source);
  assert.equal(Number(zeroCount), 0);
  assert.equal(toss(earlier).amountKrw, Number(zeroCount));
  assert.ok(toss(earlier).source.endsWith('/now/'));
  console.log(`공개 자료 대조: 12/10 공지 ₩${reported}, 토스 ${unit}원 × ${count}건; /now/ 12/1~3 토스 ${zeroCount}건`);
});

test('Astro builds /revenue/ with the JSON amounts, real sources and pending cells', { timeout: 120_000 }, async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'revenue-page-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  const dist = join(tmp, 'dist');
  // The release suite runs before npm run build. Render from source without touching
  // dist or copying the public files that other release tests temporarily modify.
  await build({
    root: fileURLToPath(root),
    outDir: dist,
    publicDir: join(tmp, 'public'),
    cacheDir: join(tmp, 'cache'),
    logLevel: 'silent',
  });
  const html = await readFile(join(dist, 'revenue/index.html'), 'utf8');
  const doc = parse(html);
  const periods = (await loadRevenue()).sort((a, b) => b.asOf.localeCompare(a.asOf));
  const sections = findAll(doc, (node) => attr(node, 'data-revenue-period') !== undefined);
  assert.doesNotMatch(html, /순수익|비용|수수료/);
  assert.match(html, /rel="canonical" href="https:\/\/kangdaejong\.com\/revenue\/"/);
  assert.match(html, /<mb-header active="revenue" tone="studio" lang-toggle/);
  assert.match(html, /<main[^>]*class="home-width revenue-page"/);
  assert.deepEqual(sections.map((node) => attr(node, 'data-revenue-period')), periods.map(({ asOf }) => asOf));

  const krw = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });
  for (const [index, section] of sections.entries()) {
    const { period, total, channels } = periods[index];
    assert.equal(text(findAll(section, (node) => node.tagName === 'h2')[0]), period);
    const entries = findAll(section, (node) => attr(node, 'data-revenue-entry') !== undefined);
    assert.deepEqual(entries.map((node) => attr(node, 'data-revenue-entry')), [total, ...channels].map(({ channel }) => channel));
    for (const [i, entry] of entries.entries()) {
      const { amountKrw, source } = [total, ...channels][i];
      const amounts = findAll(entry, (node) => node.tagName === 'data');
      if (amountKrw === null) {
        assert.equal(amounts.length, 0);
        assert.match(text(entry), /집계 중/);
      } else {
        assert.deepEqual(amounts.map((node) => [attr(node, 'value'), text(node)]), [[String(amountKrw), krw.format(amountKrw)]]);
        if (source.startsWith('https://')) {
          assert.ok(findAll(entry, (node) => node.tagName === 'a' && attr(node, 'href') === source).length);
        } else {
          assert.ok(text(entry).includes(source));
        }
      }
    }
  }
});
