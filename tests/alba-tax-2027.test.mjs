// T-261225-053. 지급일이 2027-01-01 보다 앞이면 소득세 3%, 그날부터 2%.
// 지방소득세는 소득세의 10%. 10원 미만은 버린다.
// 화면·엑셀 칸 값·엑셀 식·급여명세서의 소득세는 같은 달에서 같다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as tax from '../public/alba/src/engine/tax.js';
import { payDate, computeMonth } from '../public/alba/src/engine/payroll.js';
import { settleView, contractView } from '../public/alba/src/ui/view-model.js';
import { payslipModel } from '../public/alba/src/payslip/model.js';
import { buildPayrollWorkbook } from '../public/alba/src/xlsx/payroll-workbook.js';
import { REFERENCE } from '../public/alba/src/ui/texts.js';
import { SAMPLE_WORKERS, SAMPLE_HOLIDAY_OVERRIDES } from '../public/alba/src/data/sample.js';
import { normStoreSettings } from '../public/alba/src/data/backup.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

function wonNumber(label) {
  return Number(String(label).replace(/[^\d]/g, ''));
}

function sheetCells(sheet) {
  const list = [];
  for (const [row, data] of sheet.rows) {
    for (const [col, cell] of data.cells) list.push({ ref: `${col}${row}`, cell });
  }
  return list;
}

function incomeTaxCell(sheet) {
  const found = sheetCells(sheet).filter((x) => x.cell.kind === 'fnum' && /ROUNDDOWN\(K\d+\*0\.0[23],-1\)/.test(x.cell.f));
  assert.equal(found.length, 1, '소득세 식이 근무자 시트에 하나');
  return found[0];
}

function stateOf(workers, payDay) {
  return {
    storeSettings: normStoreSettings({ payDay, storeName: '샘플매장' }),
    workers,
    holidayOverrides: structuredClone(SAMPLE_HOLIDAY_OVERRIDES),
  };
}

function sampleState(payDay = 10) {
  return stateOf(structuredClone(SAMPLE_WORKERS), payDay);
}

/** 화면 글자, 엑셀 칸 값, 엑셀 식, 급여명세서 소득세가 한 달 안에서 같은지. */
function assertMonthAgrees(state, y, m, percent) {
  const paidOn = payDate(y, m, state.storeSettings.payDay);
  assert.equal(tax.incomeTaxPercent(paidOn), percent, paidOn);
  const built = buildPayrollWorkbook(state, y, m);
  const face = tax.taxFace(paidOn);
  const summary = built.workbook.sheets[0];
  const g4 = sheetCells(summary).find((x) => x.ref === 'G4');
  const h7 = sheetCells(summary).find((x) => x.ref === 'H7');
  assert.equal(g4.cell.text, face.kpi);
  assert.equal(h7.cell.text, face.column);
  state.workers.forEach((worker, i) => {
    const res = computeMonth(state, worker, y, m);
    const view = settleView(res);
    const slip = payslipModel(state, worker.id, y, m);
    const sheet = built.workbook.sheets[i + 1];
    const taxCell = incomeTaxCell(sheet);
    assert.equal(res.payOn, paidOn);
    assert.equal(res.totals.incomeTax, taxCell.cell.n);
    assert.match(taxCell.cell.f, new RegExp(`\\*${face.excelRate.replace('.', '\\.')}`));
    assert.doesNotMatch(taxCell.cell.f, percent === 2 ? /\*0\.03/ : /\*0\.02/);
    if (res.taxOn) {
      assert.equal(wonNumber(view.taxRows[0][1]), res.totals.incomeTax);
      assert.equal(view.taxRows[0][0], face.incomeLabel);
      assert.equal(view.netLabel, face.netLabel);
      assert.equal(view.footer, face.footer);
      assert.equal(slip.deductions[0].label, view.taxRows[0][0]);
      assert.equal(slip.deductions[0].amount, view.taxRows[0][1]);
      assert.equal(slip.net.label, view.netLabel);
      const notes = slip.notes.join('\n');
      assert.match(notes, new RegExp(face.combined.replace('.', '\\.') + '%'));
    } else {
      assert.equal(res.totals.incomeTax, 0);
      assert.equal(res.totals.localTax, 0);
      assert.equal(taxCell.cell.n, 0);
      assert.deepEqual(view.taxRows, []);
      assert.deepEqual(slip.deductions, []);
    }
  });
}

test('세전 1,000,000원과 1,646,040원은 지급일로 갈라진다', () => {
  assert.equal(typeof tax.incomeTaxPercent, 'function');
  const rows = [
    [1_000_000, '2026-12-10', 30_000, 3_000],
    [1_000_000, '2027-01-10', 20_000, 2_000],
    [1_646_040, '2026-12-10', 49_380, 4_930],
    [1_646_040, '2027-01-10', 32_920, 3_290],
  ];
  for (const [gross, payOn, incomeTax, localTax] of rows) {
    assert.deepEqual(tax.withholding(gross, true, payOn), { incomeTax, localTax });
  }
});

test('지급일 2026-12-31 은 3%, 2027-01-01 은 2% 다', () => {
  assert.equal(payDate(2026, 11, 31), '2026-12-31');
  assert.equal(payDate(2026, 12, 1), '2027-01-01');
  assert.equal(tax.incomeTaxPercent('2026-12-31'), 3);
  assert.equal(tax.incomeTaxPercent('2027-01-01'), 2);
  const nov = sampleState(31);
  const dec = sampleState(1);
  for (const worker of nov.workers) {
    const res = computeMonth(nov, worker, 2026, 11);
    assert.equal(res.payOn, '2026-12-31');
    assert.equal(res.totals.incomeTax, tax.withholding(res.totals.gross, true, '2026-12-31').incomeTax);
  }
  for (const worker of dec.workers) {
    const res = computeMonth(dec, worker, 2026, 12);
    assert.equal(res.payOn, '2027-01-01');
    assert.equal(res.totals.incomeTax, tax.withholding(res.totals.gross, true, '2027-01-01').incomeTax);
    assert.equal(res.totals.localTax, tax.withholding(res.totals.gross, true, '2027-01-01').localTax);
  }
});

test('샘플 근무자의 2026년 11월·12월은 화면·엑셀·명세서가 같다', () => {
  const state = sampleState(10);
  assertMonthAgrees(state, 2026, 11, 3);
  assertMonthAgrees(state, 2026, 12, 2);
  const off = structuredClone(SAMPLE_WORKERS[0]);
  off.contracts[0].taxWithholding = false;
  assertMonthAgrees(stateOf([off], 10), 2026, 12, 2);
});

test('참고 6절은 주는 날과 두 세율을 적고, 설정·쪽 설명에는 세율 숫자가 없다', () => {
  const section = REFERENCE.find(([title]) => title.startsWith('6.'));
  const body = section[1].join('\n');
  assert.match(section[0], /사업소득/);
  assert.doesNotMatch(section[0], /3\.3|2\.2/);
  assert.match(body, /주는 날/);
  assert.match(body, /3%/);
  assert.match(body, /2%/);
  assert.match(body, /49,380/);
  assert.match(body, /32,920/);
  assert.match(body, /방문판매/);
  assert.match(body, /가리지 않/);
  const html = read('../public/alba/index.html');
  const forms = read('../public/alba/src/ui/screens/forms.js');
  assert.match(html, /세금\(사업소득\) 공제/);
  assert.doesNotMatch(html, /3\.3%|2\.2%/);
  assert.match(forms, /세금\(사업소득\) 공제/);
  assert.doesNotMatch(forms, /3\.3%|2\.2%/);
});

test('최저시급 안내는 한국 시각의 해만 보여 준다', () => {
  const draft = { start: '09:00', end: '18:00', breakStart: '12:00', breakEnd: '13:00', hourlyWage: 10320, workdays: [1, 2, 3, 4, 5] };
  const at = (iso) => contractView(draft, new Date(iso)).minWage;
  assert.equal(at('2026-12-31T14:59:00Z'), '2026년 최저시급 10,320원');
  assert.equal(at('2026-12-31T15:00:00Z'), '2027년 최저시급 10,700원');
  assert.equal(at('2027-06-01T03:00:00Z'), '2027년 최저시급 10,700원');
  assert.equal(at('2025-06-01T03:00:00Z'), '');
  assert.equal(at('2028-01-01T00:00:00+09:00'), '');
});
