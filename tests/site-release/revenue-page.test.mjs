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

test('every published amount has a source; unconfirmed amounts are null', async () => {
  const periods = await loadRevenue();
  assert.ok(periods.length > 0);
  for (const { asOf, period, total, channels } of periods) {
    assert.match(asOf, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(period.trim());
    assert.ok(channels.length > 0);
    for (const item of [total, ...channels]) {
      assert.ok(item.channel.trim());
      if (item.amountText !== undefined) {
        assert.match(item.amountText, /\S/);
        assert.equal(item.amountKrw, null, `${period} / ${item.channel}: foreign amount is not converted`);
      } else {
        if (item.amountKrw === null) continue;
        assert.ok(Number.isSafeInteger(item.amountKrw), `${period} / ${item.channel}: integer won amount`);
      }
      assert.ok(item.source?.trim(), `${period} / ${item.channel}: missing source`);
    }
  }
});

test('published amounts and pending cells match the Dec 10 notice and November/December public records', async () => {
  const periods = await loadRevenue();
  const notice = await read('src/pages/notice/ai-ceo-reflection-2026-12-10.astro');
  const now = await read('src/data/now.ts');
  const recent = periods.find(({ asOf }) => asOf === '2026-12-10');
  const earlier = periods.find(({ asOf }) => asOf === '2026-12-03');
  const november = periods.find(({ period }) => period === '2026년 11월');
  const won = (value) => Number(value.replaceAll(',', ''));
  const [, reported] = notice.match(/지난 30일 매출: ([\d,]+)원/);
  const [, unit, count] = notice.match(/토스 미니앱 「2027 신년 토정비결」 ([\d,]+)원 결제 (\d+)건/);
  const [, affiliate, remainder, ads] = notice.match(/쿠팡 파트너스 수수료 ([\d,]+)원\. 나머지는 다 합쳐 ([\d,]+)원과 광고 (\d+\.\d+달러)/);
  // T-261226-111: /now/ 의 11월 줄은 이 자료(revenue.json)에서 만든다. 견줄 값은 12/08·12/21 에 잰 쿠팡 10,304원과 토스 7건이다.
  assert.match(now, /^  revenueRow\("2026년 11월"\),$/m);
  const [novemberAffiliate, novemberTossCount] = ['10,304', '7'];
  const [, zeroCount, decemberAffiliate] = now.match(/period: "2026년 12월 1~3일"[^}]*토스 결제 (\d+)건, 쿠팡·라인 ([\d,]+)원/);
  const byChannel = (period, name) => {
    const entry = period.channels.find(({ channel }) => channel === name);
    assert.ok(entry, `${period.period}: missing ${name}`);
    return entry;
  };
  const noticeSource = 'https://kangdaejong.com/notice/ai-ceo-reflection-2026-12-10/';
  const nowSource = 'https://kangdaejong.com/now/';
  const assertWon = (entry, amount, source) => {
    assert.equal(entry.amountKrw, amount);
    assert.equal(entry.source, source);
  };
  const assertPending = (entry) => {
    assert.equal(entry.amountKrw, null);
    assert.equal(entry.amountText, undefined);
  };

  const toss = byChannel(recent, '토스 미니앱');
  const coupang = byChannel(recent, '쿠팡 파트너스');
  const other = byChannel(recent, '나머지 합산');
  const advertising = byChannel(recent, '광고');
  assertWon(recent.total, won(reported), noticeSource);
  assertWon(toss, won(unit) * Number(count), noticeSource);
  assertWon(coupang, won(affiliate), noticeSource);
  assertWon(other, won(remainder), noticeSource);
  assertWon(advertising, null, noticeSource);
  assert.equal(advertising.amountText, ads);
  assert.equal(toss.amountKrw + coupang.amountKrw + other.amountKrw, recent.total.amountKrw);
  assert.deepEqual(recent.channels.map(({ channel }) => channel).sort(), ['토스 미니앱', '쿠팡 파트너스', '나머지 합산', '광고'].sort());

  assert.ok(november, 'missing November period');
  assertWon(byChannel(november, '쿠팡 파트너스'), won(novemberAffiliate), nowSource);
  // T-261221-105: 11월 토스 미니앱은 결제 기록(D1 tojeong-ait grants) 실측 7건 × 990원 — /now/ 의 「결제 7건」과 건수가 같아야 한다.
  const recordSource = '결제 기록 실측(2026-12-21)';
  assertWon(byChannel(november, '토스 미니앱'), won(unit) * Number(novemberTossCount), recordSource);
  assertWon(byChannel(november, '앱 인앱 결제'), 1200, recordSource);
  assertWon(byChannel(november, '웹 결제'), 1000, recordSource);
  const december = periods.find(({ asOf }) => asOf === '2026-12-22');
  assert.ok(december, 'missing December 1~22 period');
  assertWon(byChannel(december, '토스 미니앱'), won(unit) * 2, '결제 기록 실측(2026-12-22)');
  // 12월 첫이름 1,200원은 웹이 아니라 앱스토어 결제다(결제 키 iap:ios, 앱스토어 판매 보고서 12/14).
  const measured = (name) => `${name} 실측(2026-12-22)`;
  assertWon(byChannel(december, '앱스토어'), 1200, measured('앱스토어 판매 보고서'));
  assertWon(byChannel(december, '웹 결제'), 1000, measured('결제 기록'));
  assertWon(byChannel(december, '천원 토정비결 웹'), 0, measured('결제 기록'));
  assertWon(byChannel(december, '쿠팡 파트너스'), 4309, measured('쿠팡 파트너스 보고서'));
  assertWon(byChannel(december, '구글 플레이'), 0, measured('구글 플레이 판매 보고서'));
  assertWon(byChannel(november, '구글 플레이'), 0, measured('구글 플레이 판매 보고서'));
  assert.equal(byChannel(december, '앱스토어 해외').amountText, '300엔');
  assert.equal(byChannel(december, '광고').amountText, '0.53달러');
  assert.equal(byChannel(november, '광고').amountText, '0.72달러');
  // 대종님 12/22 「환불한것도 매출에 적어 환불사유랑」: 환불은 음수 줄로 두고 사유를 적는다(T-261222-045).
  assertWon(byChannel(december, '환불'), -1900, measured('구글 플레이 주문 기록'));
  assert.equal(byChannel(december, '환불 해외').amountText, '-2.43달러');
  for (const { period, channels } of periods) {
    for (const { channel, detail } of channels.filter((item) => item.channel.startsWith('환불'))) {
      assert.match(detail ?? '', /사유: \S/, `${period} / ${channel}: refund reason`);
    }
  }
  for (const { period, total, channels } of [december, november]) {
    assert.equal(channels.reduce((sum, { amountKrw }) => sum + (amountKrw ?? 0), 0), total.amountKrw, `${period}: total is the sum of won amounts`);
  }
  assert.equal(Number(zeroCount), 0);
  assertWon(byChannel(earlier, '토스 미니앱'), Number(zeroCount), nowSource);
  assertWon(byChannel(earlier, '쿠팡 파트너스'), won(decemberAffiliate), nowSource);
  assertPending(earlier.total);
  console.log(`실제 공지 12/10: ${unit}원 × ${count}건 + 쿠팡 ${affiliate}원 + 나머지 ${remainder}원 = ${reported}원; 광고 ${ads}(별도)`);
  console.log(`실제 /now/ 기록: 11월 쿠팡 ${novemberAffiliate}원, 토스 ${novemberTossCount}건(결제 기록 실측); 12/1~3 토스 ${zeroCount}건, 쿠팡 ${decemberAffiliate}원, 합계 집계 중`);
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
      const { amountKrw, amountText, source } = [total, ...channels][i];
      const amounts = findAll(entry, (node) => node.tagName === 'data');
      if (amountText !== undefined) {
        assert.equal(amounts.length, 0);
        assert.ok(findAll(entry, (node) => node.tagName === 'span' && text(node) === amountText).length);
        assert.match(text(entry), /원화로 환산하지 않았어요\./);
        assert.doesNotMatch(text(entry), /집계 중/);
      } else if (amountKrw === null) {
        assert.equal(amounts.length, 0);
        assert.match(text(entry), /집계 중/);
      } else {
        assert.deepEqual(amounts.map((node) => [attr(node, 'value'), text(node)]), [[String(amountKrw), krw.format(amountKrw)]]);
      }
      if (source?.startsWith('https://')) {
        assert.ok(findAll(entry, (node) => node.tagName === 'a' && attr(node, 'href') === source).length);
      } else if (source) {
        assert.ok(text(entry).includes(source));
      }
    }
  }
});
