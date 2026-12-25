// T-261225-075. 시급을 올려도 지난달 급여는 그대로. 시급 칸은 「1만700원」을 10,700원으로 읽는다.
// 견본은 public/alba/src/data/sample.js 의 첫 근무자 김민지(지급일 10일).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAMPLE_WORKERS, SAMPLE_HOLIDAY_OVERRIDES } from '../public/alba/src/data/sample.js';
import { computeMonth } from '../public/alba/src/engine/payroll.js';
import { comma } from '../public/alba/src/engine/format.js';
import { normStoreSettings, toBackup, serializeBackup, parseBackup, SCHEMA_VERSION } from '../public/alba/src/data/backup.js';
import { settleView } from '../public/alba/src/ui/view-model.js';
import { defaultHourlyWage, lowWageNotice } from '../public/alba/src/ui/view-model.js';
import { payslipModel } from '../public/alba/src/payslip/model.js';
import { buildPayrollWorkbook } from '../public/alba/src/xlsx/payroll-workbook.js';
import {
  applyContractChange, payChanged, changeStartChoices, contractHistoryText,
  contractStartText, undoContractText, futureContractNote, laterContractNote,
  undoLastContract, BEGINNING_WARNING,
} from '../public/alba/src/ui/contract-change.js';
import { createApp } from '../public/alba/src/ui/app.js';
import {
  parseHourlyWage, applyWageTyping, applyWageBlur, wageSaveError, WAGE_UNREADABLE, WAGE_ZERO,
} from '../public/alba/src/ui/wage-input.js';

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

function sampleState() {
  return {
    storeSettings: normStoreSettings({ payDay: 10, storeName: '샘플매장' }),
    workers: structuredClone(SAMPLE_WORKERS),
    holidayOverrides: structuredClone(SAMPLE_HOLIDAY_OVERRIDES),
  };
}

function gross(state, id, y, m) {
  const worker = state.workers.find((w) => w.id === id);
  return computeMonth(state, worker, y, m).totals.gross;
}

const WHEN = new Date('2026-12-25T03:00:00+09:00');
const JAN_2027 = { kind: 'month', effectiveFrom: '2027-01-01' };

test('견본 김민지를 2027년 1월부터 10,700원으로 저장하면 12월은 그대로고 1월만 바뀐다', () => {
  const state = sampleState();
  assert.equal(state.workers[0].name, '김민지');
  assert.equal(state.workers[0].contracts[0].hourlyWage, 10320);
  assert.equal(gross(state, 'kim', 2026, 12), 1744080);
  assert.equal(gross(state, 'lee', 2026, 12), 1589280);
  assert.equal(gross(state, 'lee', 2027, 1), 1646040);

  const draft = { ...state.workers[0].contracts[0], hourlyWage: 10700, wageText: '10,700' };
  const choices = changeStartChoices(WHEN);
  const january = choices.find((c) => c.id === '2027-01');
  assert.equal(choices[0].id, '2026-12');
  assert.equal(choices[0].label, '2026년 12월부터');
  assert.equal(january.effectiveFrom, '2027-01-01');
  assert.equal(january.label, '2027년 1월부터');

  const saved = applyContractChange(state.workers[0].contracts, draft, january);
  state.workers[0].contracts = saved.contracts;
  assert.equal(saved.contracts[0].hourlyWage, 10320);
  assert.equal(saved.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(saved.contracts[1].hourlyWage, 10700);
  assert.equal(saved.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(gross(state, 'kim', 2026, 12), 1744080);
  assert.equal(gross(state, 'kim', 2027, 1), 1808300);
  console.log(`실측 김민지 sample.js 12월 ${gross(state, 'kim', 2026, 12)} 1월 ${gross(state, 'kim', 2027, 1)}`);

  for (const [y, m, wage, expected] of [[2026, 12, 10320, 1744080], [2027, 1, 10700, 1808300]]) {
    const worker = state.workers[0];
    const res = computeMonth(state, worker, y, m);
    const view = settleView(res);
    const slip = payslipModel(state, 'kim', y, m);
    const built = buildPayrollWorkbook(state, y, m);
    const sheet = built.workbook.sheets[1];
    const cells = sheetCells(sheet);
    const h3 = cells.find((x) => x.ref === 'H3');
    const grossCell = cells.find((x) => x.cell.kind === 'fnum' && /^K\d+\+L\d+$/.test(x.cell.f));
    assert.equal(res.contract.hourlyWage, wage);
    assert.equal(res.totals.gross, expected);
    assert.equal(h3.cell.kind, 'num');
    assert.equal(h3.cell.n, wage);
    assert.equal(grossCell.cell.n, expected);
    assert.equal(wonNumber(view.gross), expected);
    assert.equal(wonNumber(slip.gross.amount), expected);
    assert.equal(slip.info.find((row) => row[0] === '시급')[1], `${comma(wage)}원`);
    assert.match(view.base.sub, new RegExp(comma(wage).replace(/,/g, ',')));
  }
  assert.equal(contractHistoryText(state.workers[0].contracts), '2026.03.02부터 10,320원 · 2027.01.01부터 10,700원');
  assert.match(futureContractNote(state.workers[0].contracts[1], WHEN), /2027\.01\.01부터 적용/);
  assert.match(futureContractNote(state.workers[0].contracts[1], WHEN), /앞 계약/);
  assert.equal(futureContractNote(state.workers[0].contracts[0], WHEN), '');
});

test('새로 더함: 2027-01-01 계약이 생기고 앞 계약은 그대로다', () => {
  const original = structuredClone(SAMPLE_WORKERS[0].contracts);
  const result = applyContractChange(original, { ...original[0], hourlyWage: 10700 }, JAN_2027);
  assert.equal(result.contracts.length, 2);
  assert.equal(original[0].hourlyWage, 10320);
  assert.equal(result.contracts[0].hourlyWage, 10320);
  assert.equal(result.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(result.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(result.contracts[1].hourlyWage, 10700);
  assert.equal(result.notice, '');
});

test('같은 날 고침: 2027-01-01 계약이 있으면 그것만 바꾸고 앞 계약은 그대로다', () => {
  const first = structuredClone(SAMPLE_WORKERS[0].contracts[0]);
  const second = { ...first, effectiveFrom: '2027-01-01', hourlyWage: 10320 };
  const result = applyContractChange([first, second], { ...second, hourlyWage: 11000 }, JAN_2027);
  assert.equal(result.contracts.length, 2);
  assert.equal(result.contracts[0].hourlyWage, 10320);
  assert.equal(result.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(result.contracts[1].hourlyWage, 11000);
  assert.equal(result.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(first.hourlyWage, 10320);
});

test('첫 계약보다 앞이거나 같은 날이면 첫 계약만 고치고 시작일은 그대로다', () => {
  const first = structuredClone(SAMPLE_WORKERS[0].contracts[0]);
  const before = applyContractChange([first], { ...first, hourlyWage: 10700 }, { kind: 'month', effectiveFrom: '2026-01-01' });
  assert.equal(before.contracts.length, 1);
  assert.equal(before.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(before.contracts[0].hourlyWage, 10700);
  const sameDay = { ...first, effectiveFrom: '2026-12-01' };
  const same = applyContractChange([sameDay], { ...sameDay, hourlyWage: 11000 }, { kind: 'month', effectiveFrom: '2026-12-01' });
  assert.equal(same.contracts.length, 1);
  assert.equal(same.contracts[0].effectiveFrom, '2026-12-01');
  assert.equal(same.contracts[0].hourlyWage, 11000);
});

test('뒤에 시작하는 계약이 있으면 지우지 않고 화면에 남긴다고 적는다', () => {
  const first = structuredClone(SAMPLE_WORKERS[0].contracts[0]);
  const later = { ...first, effectiveFrom: '2027-03-01', hourlyWage: 11000 };
  const result = applyContractChange([first, later], { ...first, hourlyWage: 10700 }, JAN_2027);
  assert.equal(result.contracts.length, 3);
  assert.equal(result.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(result.contracts[0].hourlyWage, 10320);
  assert.equal(result.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(result.contracts[1].hourlyWage, 10700);
  assert.equal(result.contracts[2].effectiveFrom, '2027-03-01');
  assert.equal(result.contracts[2].hourlyWage, 11000);
  assert.equal(result.notice, laterContractNote(result.contracts, '2027-01-01'));
  assert.match(result.notice, /2027\.03\.01부터 11,000원/);
  assert.match(result.notice, /지우지 않고 남아요/);
});

test('처음부터는 지금 계약을 고치고 지난달 급여도 바뀐다고 알린다', () => {
  const state = sampleState();
  const first = state.workers[0].contracts[0];
  const result = applyContractChange(state.workers[0].contracts, { ...first, hourlyWage: 10700 }, { kind: 'beginning' });
  assert.equal(result.notice, BEGINNING_WARNING);
  assert.match(BEGINNING_WARNING, /지난달 급여도 바뀝니다/);
  assert.equal(result.contracts.length, 1);
  assert.equal(result.contracts[0].effectiveFrom, '2026-03-02');
  assert.equal(result.contracts[0].hourlyWage, 10700);
  state.workers[0].contracts = result.contracts;
  assert.equal(gross(state, 'kim', 2026, 12), 1808300);
  const forms = read('../public/alba/src/ui/screens/forms.js');
  const change = read('../public/alba/src/ui/contract-change.js');
  assert.match(forms, /언제부터 바뀌나요/);
  assert.match(forms, /BEGINNING_WARNING/);
  assert.match(forms, /c\.label/);
  assert.match(change, /처음부터\(잘못 넣은 것 고침\)/);
  assert.match(change, /지난달 급여도 바뀝니다/);
});

test('되돌리기는 확인 전에는 그대로 두고 확인 뒤에 마지막 계약만 뺀다', () => {
  const state = sampleState();
  const added = applyContractChange(state.workers[0].contracts, { ...state.workers[0].contracts[0], hourlyWage: 10700 }, JAN_2027);
  const held = undoLastContract(added.contracts, { confirmed: false });
  assert.equal(held.ok, false);
  assert.match(held.message, /확인/);
  assert.equal(held.contracts.length, 2);
  assert.equal(added.contracts.length, 2);
  const undone = undoLastContract(added.contracts, { confirmed: true });
  assert.equal(undone.ok, true);
  assert.equal(undone.contracts.length, 1);
  assert.equal(undone.contracts[0].hourlyWage, 10320);
  assert.equal(undone.removed.effectiveFrom, '2027-01-01');
  state.workers[0].contracts = undone.contracts;
  assert.equal(gross(state, 'kim', 2026, 12), 1744080);
  assert.equal(gross(state, 'kim', 2027, 1), 1744080);
  const overlays = read('../public/alba/src/ui/screens/overlays.js');
  assert.match(overlays, /마지막 계약을 되돌릴까요/);
  assert.match(overlays, /undoLastContract\([\s\S]*confirmed:\s*true/);
  assert.match(read('../public/alba/src/ui/screens/forms.js'), /마지막 계약 되돌리기/);
});

test('계약이 하나인 견본과 둘인 자료는 백업을 다녀와도 같고 12월·1월 정산은 그대로다', () => {
  assert.equal(SCHEMA_VERSION, 1);
  const one = sampleState();
  const oneBackup = toBackup(one, WHEN);
  const oneBack = parseBackup(serializeBackup(oneBackup));
  assert.equal(oneBackup.schemaVersion, 1);
  assert.deepEqual(oneBack.workers, oneBackup.workers);
  const oneRestored = { ...one, workers: oneBack.workers, holidayOverrides: oneBack.holidayOverrides, storeSettings: oneBack.storeSettings };
  assert.equal(gross(oneRestored, 'kim', 2026, 12), 1744080);
  assert.equal(gross(oneRestored, 'kim', 2027, 1), 1744080);
  assert.equal(gross(oneRestored, 'lee', 2026, 12), 1589280);
  assert.equal(gross(oneRestored, 'lee', 2027, 1), 1646040);

  const two = sampleState();
  two.workers[0].contracts = applyContractChange(
    two.workers[0].contracts,
    { ...two.workers[0].contracts[0], hourlyWage: 10700 },
    JAN_2027,
  ).contracts;
  const twoBackup = toBackup(two, WHEN);
  const twoBack = parseBackup(serializeBackup(twoBackup));
  assert.deepEqual(twoBack.workers, twoBackup.workers);
  assert.equal(twoBack.workers[0].contracts.length, 2);
  assert.equal(twoBack.workers[0].contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(twoBack.workers[0].contracts[1].hourlyWage, 10700);
  const twoRestored = { ...two, workers: twoBack.workers, holidayOverrides: twoBack.holidayOverrides, storeSettings: twoBack.storeSettings };
  assert.equal(gross(twoRestored, 'kim', 2026, 12), 1744080);
  assert.equal(gross(twoRestored, 'kim', 2027, 1), 1808300);
});

test('시급 칸은 적은 글을 바르게 읽거나, 못 읽으면 다른 수로 바꾸지 않는다', () => {
  const ok = [
    ['10700', 10700],
    ['10,700', 10700],
    ['10,700원', 10700],
    ['１０７００', 10700],
    ['1만700원', 10700],
    ['1만 700원', 10700],
    ['1만 2천원', 12000],
    ['1만2천원', 12000],
    ['10,700 원', 10700],
  ];
  for (const [text, value] of ok) {
    const parsed = parseHourlyWage(text);
    assert.equal(parsed.ok, true, text);
    assert.equal(parsed.value, value, text);
    assert.equal(wageSaveError({ wageText: text }), null, text);
  }
  const bad = ['10,700.5', '2,5', '만원', '1 5', '1 5만'];
  for (const text of bad) {
    const draft = { hourlyWage: 10320 };
    const parsed = parseHourlyWage(text);
    assert.equal(parsed.ok, false, text);
    assert.equal(parsed.value, undefined, text);
    assert.equal(parsed.message, WAGE_UNREADABLE, text);
    applyWageTyping(draft, { value: text, selectionStart: text.length, selectionEnd: text.length });
    assert.equal(draft.hourlyWage, 10320, text);
    assert.equal(draft.hourlyWage === 107005, false);
    assert.equal(draft.hourlyWage === 25, false);
    assert.equal(draft.hourlyWage === 15, false);
    assert.equal(draft.hourlyWage === 150000, false);
    assert.equal(draft.hourlyWage === 10000, false);
    assert.equal(wageSaveError(draft), WAGE_UNREADABLE, text);
    const input = { value: text };
    assert.equal(applyWageBlur(draft, input), text);
    assert.equal(input.value, text);
  }
  assert.equal(wageSaveError({ wageText: '0' }), WAGE_ZERO);
  assert.equal(wageSaveError({ wageText: '0원' }), WAGE_ZERO);
  assert.equal(lowWageNotice(10320, 2027), '2027년 최저시급 10,700원보다 낮아요');
  assert.equal(wageSaveError({ wageText: '10320' }), null);
  assert.equal(lowWageNotice(10700, 2027), '');
});

test('한 글자씩 쳐도 시급 칸의 글과 커서가 사라지지 않고, 떠날 때 쉼표가 붙는다', () => {
  const texts = ['10700', '10,700', '10,700원', '１０７００', '1만700원', '1만 700원', '1만2천원', '10,700.5', '2,5', '만원', '1 5', '1 5만'];
  for (const text of texts) {
    const draft = { hourlyWage: 10320 };
    const input = { value: '', selectionStart: 0, selectionEnd: 0 };
    let acc = '';
    for (const ch of text) {
      acc += ch;
      input.value = acc;
      input.selectionStart = acc.length;
      input.selectionEnd = acc.length;
      applyWageTyping(draft, input);
      assert.equal(input.value, acc, text);
      assert.equal(input.selectionStart, acc.length, text);
      assert.equal(input.selectionEnd, acc.length, text);
    }
  }
  const draft = { hourlyWage: 10320 };
  const input = { value: '10700', selectionStart: 5, selectionEnd: 5 };
  assert.equal(applyWageBlur(draft, input), '10,700');
  assert.equal(draft.hourlyWage, 10700);
  const korean = { value: '1만700원', selectionStart: 6, selectionEnd: 6 };
  const typed = { hourlyWage: 10320 };
  applyWageTyping(typed, korean);
  assert.equal(applyWageBlur(typed, korean), '10,700');
  assert.equal(typed.hourlyWage, 10700);
});

test('새 근무자 기본 시급은 시작일 해의 최저시급이고 저장된 견본은 바꾸지 않는다', () => {
  assert.equal(defaultHourlyWage('2026-03-02'), 10320);
  assert.equal(defaultHourlyWage('2027-01-01'), 10700);
  assert.equal(defaultHourlyWage('2028-06-01'), 10700);
  assert.equal(defaultHourlyWage('2025-06-01'), 10320);
  assert.equal(defaultHourlyWage(null, new Date('2026-12-31T14:59:00Z')), 10320);
  assert.equal(defaultHourlyWage(null, new Date('2026-12-31T15:00:00Z')), 10700);
  assert.equal(SAMPLE_WORKERS[0].contracts[0].hourlyWage, 10320);
  assert.equal(SAMPLE_WORKERS[1].contracts[0].hourlyWage, 10320);
  assert.match(read('../public/alba/src/data/sample.js'), /hourlyWage: 10320/);
  const base = SAMPLE_WORKERS[0].contracts[0];
  assert.equal(payChanged(base, { ...base }), false);
  const tweaks = {
    hourlyWage: 10700,
    workdays: [1, 2, 3],
    start: '09:00',
    end: '17:00',
    breakStart: '12:00',
    breakEnd: '12:30',
    breakPaid: true,
    restWeekday: 6,
    boundaryPolicy: 'payInCurrentMonth',
    taxWithholding: false,
  };
  for (const [key, value] of Object.entries(tweaks)) {
    assert.equal(payChanged(base, { ...base, [key]: value }), true, key);
  }
});

test('폭 320px 에서 계약 줄과 단추가 줄바꿈되는 CSS 가 있다', () => {
  const css = read('../public/alba/src/ui/styles.css');
  assert.match(css, /\.contract-history \.hist-item\s*\{[^}]*flex:\s*1\s+1\s+100%/);
  assert.match(css, /\.contract-history\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.contract-history\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /\.hist-item\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.hist-item\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.when-choices\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.when-choice\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.when-choice\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /\.contract-undo\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.pill-btn\.contract-undo\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /@media \(max-width:\s*320px\)\s*\{[^}]*flex-wrap:\s*wrap/);
  const rule = css.match(/@media \(max-width:\s*320px\)\s*\{[\s\S]*?\n\}/);
  assert.ok(rule, '320px 규칙');
  assert.match(rule[0], /when-choice/);
  assert.match(rule[0], /contract-undo/);
  assert.match(rule[0], /white-space:\s*normal/);
  console.log(`실측 CSS 320px 규칙: ${rule[0].replace(/\s+/g, ' ').slice(0, 220)}`);
  const hist = css.match(/\.contract-history \.hist-item\s*\{[^}]*\}/);
  console.log(`실측 CSS hist-item: ${hist?.[0].replace(/\s+/g, ' ')}`);
});

test('시작일이 빈 김민지 계약은 2027년 1월부터 저장해도 12월 급여가 그대로다', () => {
  const state = sampleState();
  assert.equal(state.workers[0].name, '김민지');
  state.workers[0].contracts[0].effectiveFrom = null;
  const draft = {
    ...state.workers[0].contracts[0],
    hourlyWage: 10700,
    wageText: '10,700',
    wageUnreadable: false,
  };
  const saved = applyContractChange(state.workers[0].contracts, draft, JAN_2027);
  state.workers[0].contracts = saved.contracts;
  assert.equal(saved.contracts.length, 2);
  assert.equal(saved.contracts[0].effectiveFrom, null);
  assert.equal(saved.contracts[0].hourlyWage, 10320);
  assert.equal(saved.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(saved.contracts[1].hourlyWage, 10700);
  assert.equal(saved.contracts[1].wageText, undefined);
  assert.equal(saved.contracts[1].wageUnreadable, undefined);
  assert.equal(gross(state, 'kim', 2026, 12), 1744080);
  assert.equal(gross(state, 'kim', 2027, 1), 1808300);
  console.log(`실측 김민지 effectiveFrom null sample.js 12월 ${gross(state, 'kim', 2026, 12)} 1월 ${gross(state, 'kim', 2027, 1)}`);
  assert.equal(contractHistoryText(state.workers[0].contracts), '처음부터 10,320원 · 2027.01.01부터 10,700원');
  assert.equal(contractStartText(saved.contracts[0]), '처음부터 10,320원');
  assert.equal(
    undoContractText(saved.contracts[1], saved.contracts[0]),
    '2027.01.01부터 10,700원 계약을 지웁니다. 처음부터 10,320원이 다시 적용됩니다.',
  );
  const backup = toBackup(state, WHEN);
  const back = parseBackup(serializeBackup(backup));
  assert.deepEqual(back.workers[0].contracts, backup.workers[0].contracts);
  const restored = {
    ...state,
    workers: back.workers,
    holidayOverrides: back.holidayOverrides,
    storeSettings: back.storeSettings,
  };
  assert.equal(gross(restored, 'kim', 2026, 12), 1744080);
  assert.equal(gross(restored, 'kim', 2027, 1), 1808300);
  const undone = undoLastContract(saved.contracts, { confirmed: true });
  assert.equal(undone.contracts.length, 1);
  assert.equal(undone.contracts[0].effectiveFrom, null);
  assert.equal(undone.contracts[0].hourlyWage, 10320);
  state.workers[0].contracts = undone.contracts;
  assert.equal(gross(state, 'kim', 2026, 12), 1744080);
  assert.equal(contractHistoryText(state.workers[0].contracts), '');
  const base = structuredClone(SAMPLE_WORKERS[0].contracts[0]);
  base.effectiveFrom = null;
  const withLater = applyContractChange(
    [base, { ...base, effectiveFrom: '2027-03-01', hourlyWage: 11000 }],
    { ...base, hourlyWage: 10700 },
    JAN_2027,
  );
  assert.equal(withLater.contracts.length, 3);
  assert.equal(withLater.contracts[0].effectiveFrom, null);
  assert.equal(withLater.contracts[0].hourlyWage, 10320);
  assert.equal(withLater.contracts[1].effectiveFrom, '2027-01-01');
  assert.equal(withLater.contracts[2].hourlyWage, 11000);
  assert.match(withLater.notice, /2027\.03\.01부터 11,000원/);
  const sameDay = applyContractChange(
    [base, { ...base, effectiveFrom: '2027-01-01', hourlyWage: 10320 }],
    { ...base, hourlyWage: 11000 },
    JAN_2027,
  );
  assert.equal(sameDay.contracts.length, 2);
  assert.equal(sameDay.contracts[0].effectiveFrom, null);
  assert.equal(sameDay.contracts[0].hourlyWage, 10320);
  assert.equal(sameDay.contracts[1].hourlyWage, 11000);
  const begun = applyContractChange(
    state.workers[0].contracts,
    { ...state.workers[0].contracts[0], hourlyWage: 10700 },
    { kind: 'beginning' },
  );
  assert.equal(begun.contracts.length, 1);
  assert.equal(begun.contracts[0].effectiveFrom, null);
  assert.equal(begun.contracts[0].hourlyWage, 10700);
  assert.match(read('../public/alba/src/ui/screens/forms.js'), /contractStartText\(/);
  assert.match(read('../public/alba/src/ui/screens/forms.js'), /마지막 계약 되돌리기/);
  assert.match(read('../public/alba/src/ui/screens/overlays.js'), /undoContractText\(/);
});

test('휴게가 null 인 김민지는 1월부터 저장해도 백업의 두 계약 휴게가 null 이다', () => {
  const state = sampleState();
  assert.equal(state.workers[0].name, '김민지');
  const base = state.workers[0].contracts[0];
  base.breakStart = null;
  base.breakEnd = null;
  const draft = { ...base, hourlyWage: 10700, wageText: '1만700원', wageUnreadable: false };
  const saved = applyContractChange(state.workers[0].contracts, draft, JAN_2027);
  state.workers[0].contracts = saved.contracts;
  assert.equal(saved.contracts.length, 2);
  assert.equal(saved.contracts[0].breakStart, null);
  assert.equal(saved.contracts[0].breakEnd, null);
  assert.equal(saved.contracts[1].breakStart, null);
  assert.equal(saved.contracts[1].breakEnd, null);
  assert.equal(saved.contracts[0].start, '08:00');
  assert.equal(saved.contracts[1].start, '08:00');
  assert.equal(saved.contracts[1].wageText, undefined);
  assert.equal(saved.contracts[1].wageUnreadable, undefined);
  const backup = toBackup(state, WHEN);
  assert.equal(backup.workers[0].contracts.length, 2);
  for (const c of backup.workers[0].contracts) {
    assert.equal(c.breakStart, null, c.effectiveFrom);
    assert.equal(c.breakEnd, null, c.effectiveFrom);
    assert.equal(Object.hasOwn(c, 'wageText'), false);
    assert.equal(Object.hasOwn(c, 'wageUnreadable'), false);
  }
  const back = parseBackup(serializeBackup(backup));
  assert.deepEqual(back.workers[0].contracts, backup.workers[0].contracts);
  console.log(`실측 김민지 휴게 null 백업 ${JSON.stringify(backup.workers[0].contracts.map((c) => ({
    effectiveFrom: c.effectiveFrom,
    breakStart: c.breakStart,
    breakEnd: c.breakEnd,
    hourlyWage: c.hourlyWage,
  })))}`);
});

class FakeNode {
  constructor() {
    this.childNodes = [];
    this.parentNode = null;
  }

  appendChild(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.childNodes.push(node);
    return node;
  }

  removeChild(node) {
    const i = this.childNodes.indexOf(node);
    if (i >= 0) this.childNodes.splice(i, 1);
    node.parentNode = null;
    return node;
  }

  remove() {
    this.parentNode?.removeChild(this);
  }
}

class FakeText extends FakeNode {
  constructor(text) {
    super();
    this.nodeValue = String(text);
    this.textContent = String(text);
  }
}

class FakeEl extends FakeNode {
  constructor(tag) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.attrs = {};
    this.className = '';
    this.scrollTop = 0;
    this._value = '';
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value);
  }

  getAttribute(name) {
    return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null;
  }

  addEventListener() {}

  get value() {
    return this._value;
  }

  set value(v) {
    this._value = v == null ? '' : String(v);
  }

  get textContent() {
    if (!this.childNodes.length) return '';
    return this.childNodes.map((n) => n.textContent ?? n.nodeValue ?? '').join('');
  }

  set textContent(v) {
    this.childNodes = [];
    this.appendChild(new FakeText(String(v)));
  }

  set innerHTML(v) {
    this._html = String(v);
  }

  get classList() {
    const el = this;
    const parts = () => el.className.split(/\s+/).filter(Boolean);
    return {
      toggle(name, on) {
        const set = new Set(parts());
        if (on) set.add(name);
        else set.delete(name);
        el.className = [...set].join(' ');
      },
    };
  }

  replaceChildren(...nodes) {
    for (const c of [...this.childNodes]) c.parentNode = null;
    this.childNodes = [];
    for (const n of nodes) {
      if (n instanceof FakeNode) this.appendChild(n);
    }
  }

  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }

  querySelectorAll(sel) {
    const out = [];
    const walk = (el) => {
      if (el instanceof FakeEl && fakeMatch(el, sel)) out.push(el);
      for (const c of el.childNodes || []) walk(c);
    };
    for (const c of this.childNodes) walk(c);
    return out;
  }
}

function fakeMatch(el, sel) {
  const attr = /^\[([^=]+)="([^"]*)"\]$/.exec(sel);
  if (attr) return el.getAttribute(attr[1]) === attr[2];
  const dot = sel.indexOf('.');
  if (dot >= 0) {
    const tag = sel.slice(0, dot);
    const cls = sel.slice(dot + 1);
    const has = el.className.split(/\s+/).includes(cls);
    return has && (!tag || el.tagName === tag.toUpperCase());
  }
  return el.tagName === sel.toUpperCase();
}

function installFakeDocument() {
  const prev = { document: globalThis.document, Node: globalThis.Node };
  globalThis.Node = FakeNode;
  globalThis.document = {
    createElement: (tag) => new FakeEl(tag),
    createTextNode: (text) => new FakeText(text),
    body: new FakeEl('body'),
  };
  return () => {
    if (prev.document === undefined) delete globalThis.document;
    else globalThis.document = prev.document;
    if (prev.Node === undefined) delete globalThis.Node;
    else globalThis.Node = prev.Node;
  };
}

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

test('알림이 꺼져도 시급 칸은 같은 요소로 남고 앞 타이머는 새 알림을 지우지 않는다', () => {
  const restore = installFakeDocument();
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const root = new FakeEl('div');
    const app = createApp(root, {
      storage: memoryStorage(),
      now: () => WHEN,
    });
    app.state = sampleState();
    app.push({ name: 'contract', workerId: 'kim' });
    const before = root.querySelector('[aria-label="시급"]');
    assert.ok(before, '시급 칸');
    assert.equal(before.value, '10,320');
    let renders = 0;
    const render = app.render;
    app.render = (...args) => {
      renders += 1;
      return render.apply(app, args);
    };
    app.toast('시급을 읽을 수 없어요. 10,700원 또는 1만700원처럼 적어 주세요.');
    const shown = root.querySelector('[aria-label="시급"]');
    const shownRenders = renders;
    assert.equal(root.querySelector('.toast').textContent, '시급을 읽을 수 없어요. 10,700원 또는 1만700원처럼 적어 주세요.');
    mock.timers.tick(3200);
    assert.equal(renders, shownRenders);
    assert.equal(app.ui.toast, null);
    assert.equal(root.querySelector('.toast'), null);
    assert.equal(root.querySelector('[aria-label="시급"]'), shown);
    assert.equal(shown.parentNode == null, false);

    app.toast('하나');
    mock.timers.tick(1000);
    app.toast('둘');
    const afterSecond = root.querySelector('[aria-label="시급"]');
    const afterSecondRenders = renders;
    mock.timers.tick(2200);
    assert.equal(app.ui.toast, '둘');
    assert.equal(root.querySelector('.toast').textContent, '둘');
    assert.equal(root.querySelector('[aria-label="시급"]'), afterSecond);
    assert.equal(renders, afterSecondRenders);
    mock.timers.tick(1000);
    assert.equal(app.ui.toast, null);
    assert.equal(root.querySelector('.toast'), null);
    assert.equal(root.querySelector('[aria-label="시급"]'), afterSecond);
    assert.equal(renders, afterSecondRenders);
    console.log('실측 가짜 화면 김민지 시급 칸 유지 value=10,320 toast-dismiss renders unchanged');
  } finally {
    mock.timers.reset();
    restore();
  }
});
