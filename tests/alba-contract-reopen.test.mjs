// T-261225-087. 1월에 시작할 계약을 다시 열어 시급만 고쳐도 12월 급여는 그대로.
// 실제 자료 = public/alba/src/data/sample.js 첫 근무자 김민지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAMPLE_WORKERS, SAMPLE_HOLIDAY_OVERRIDES } from '../public/alba/src/data/sample.js';
import { computeMonth } from '../public/alba/src/engine/payroll.js';
import { normStoreSettings } from '../public/alba/src/data/backup.js';
import { createApp } from '../public/alba/src/ui/app.js';
import {
  changeStartChoices, choiceFromId, applyContractChange, defaultChangeStartId, choiceWarning,
} from '../public/alba/src/ui/contract-change.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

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

const DEC28 = new Date('2026-12-28T15:00:00+09:00');
const MAR10 = new Date('2027-03-10T12:00:00+09:00');
const DEC31_2359 = new Date('2026-12-31T23:59:00+09:00');
const JAN1_0000 = new Date('2027-01-01T00:00:00+09:00');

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
    this.style = {};
    this._value = '';
    this._disabled = false;
    this._hidden = false;
    this._listeners = {};
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value);
    if (name === 'disabled') this._disabled = true;
    if (name === 'hidden') this._hidden = true;
  }

  getAttribute(name) {
    return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null;
  }

  addEventListener(type, fn) {
    (this._listeners[type] ||= []).push(fn);
  }

  dispatch(type, event) {
    for (const fn of this._listeners[type] || []) fn(event);
  }

  get value() {
    return this._value;
  }

  set value(v) {
    this._value = v == null ? '' : String(v);
  }

  get disabled() {
    return this._disabled;
  }

  set disabled(v) {
    this._disabled = Boolean(v);
    if (v) this.attrs.disabled = '';
    else delete this.attrs.disabled;
  }

  get hidden() {
    return this._hidden;
  }

  set hidden(v) {
    this._hidden = Boolean(v);
    if (v) this.attrs.hidden = '';
    else delete this.attrs.hidden;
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
  let rest = sel.trim();
  let tag = '';
  if (!rest.startsWith('.')) {
    const dot = rest.indexOf('.');
    if (dot < 0) return el.tagName === rest.toUpperCase();
    tag = rest.slice(0, dot);
    rest = rest.slice(dot);
  }
  const classes = rest.split('.').filter(Boolean);
  if (tag && el.tagName !== tag.toUpperCase()) return false;
  const has = el.className.split(/\s+/);
  return classes.every((c) => has.includes(c));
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

function choiceButtons(root) {
  return [...root.querySelectorAll('.when-choice')].map((el) => ({
    text: el.textContent,
    on: el.className.split(/\s+/).includes('on'),
    el,
  }));
}

function setWage(root, text) {
  const input = root.querySelector('[aria-label="시급"]');
  assert.ok(input, '시급 칸');
  input.value = text;
  input.dispatch('input', { target: input, currentTarget: input });
  return input;
}

function clickChoice(root, label) {
  const found = choiceButtons(root).find((c) => c.text === label);
  assert.ok(found, `고르는 칸 없음: ${label} / ${choiceButtons(root).map((c) => c.text).join(' | ')}`);
  found.el.dispatch('click', { target: found.el, currentTarget: found.el });
}

function clickSave(root) {
  const btn = root.querySelector('.save-btn');
  assert.ok(btn, '저장 단추');
  btn.dispatch('click', { target: btn, currentTarget: btn });
}

function openContract(app, workerId = 'kim') {
  app.push({ name: 'contract', workerId });
}

function selectedLabels(root) {
  return choiceButtons(root).filter((c) => c.on).map((c) => c.text);
}

function warningText(root) {
  const el = root.querySelector('.beginning-warn');
  if (!el || el.hidden || el.getAttribute('hidden') != null) return '';
  return el.textContent;
}

function openApp(now, state) {
  const root = new FakeEl('div');
  const app = createApp(root, { storage: memoryStorage(), now: () => now });
  app.state = state;
  return { root, app };
}

test('김민지 2026-12-28: 1월 계약을 다시 열어 칸을 안 건드리고 저장하면 12월은 그대로다', () => {
  const restore = installFakeDocument();
  try {
    const state = sampleState();
    assert.equal(state.workers[0].name, '김민지');
    assert.equal(state.workers[0].contracts.length, 1);
    assert.equal(gross(state, 'kim', 2026, 12), 1744080);
    const { root, app } = openApp(DEC28, state);

    openContract(app);
    setWage(root, '10700');
    clickChoice(root, '2027년 1월부터');
    clickSave(root);
    assert.equal(app.state.workers[0].contracts.length, 2);
    assert.equal(app.state.workers[0].contracts[1].effectiveFrom, '2027-01-01');
    assert.equal(app.state.workers[0].contracts[1].hourlyWage, 10700);
    assert.equal(gross(app.state, 'kim', 2026, 12), 1744080);

    openContract(app);
    const picked = selectedLabels(root);
    const labels = choiceButtons(root).map((c) => c.text);
    console.log(`실측 김민지 sample.js 다시 연 고른 칸: ${picked.join(', ')}`);
    console.log(`실측 칸 목록: ${labels.join(' | ')}`);
    setWage(root, '10000');
    const low = root.querySelector('.wage-help').textContent;
    console.log(`실측 시급 경고: ${low}`);
    setWage(root, '10800');
    assert.equal(warningText(root).includes('지난달 급여도 바뀝니다'), false);
    clickSave(root);

    const contracts = app.state.workers[0].contracts;
    const dec = gross(app.state, 'kim', 2026, 12);
    const jan = gross(app.state, 'kim', 2027, 1);
    console.log(`실측 김민지 계약 ${contracts.map((c) => `${c.effectiveFrom}:${c.hourlyWage}`).join(' · ')}`);
    console.log(`실측 김민지 sample.js 12월 ${dec} 1월 ${jan}`);
    console.log(`실측 저장 알림: ${root.querySelector('.toast')?.textContent || ''}`);
    assert.deepEqual(picked, ['2027년 1월부터']);
    assert.equal(low, '2027년 최저시급 10,700원보다 낮아요');
    assert.equal(contracts.length, 2);
    assert.equal(contracts[0].effectiveFrom, '2026-03-02');
    assert.equal(contracts[0].hourlyWage, 10320);
    assert.equal(contracts[1].effectiveFrom, '2027-01-01');
    assert.equal(contracts[1].hourlyWage, 10800);
    assert.equal(contracts.some((c) => c.effectiveFrom === '2026-12-01'), false);
    assert.equal(dec, 1744080);
    assert.equal(jan, 1825200);
  } finally {
    restore();
  }
});

test('2027-03-10에 이미 시작한 1월 계약을 그냥 저장하면 3월 1일 계약이 생기고 1월·2월은 그대로다', () => {
  const restore = installFakeDocument();
  try {
    const state = sampleState();
    const { root, app } = openApp(DEC28, state);
    openContract(app);
    setWage(root, '10700');
    clickChoice(root, '2027년 1월부터');
    clickSave(root);

    const marchApp = openApp(MAR10, app.state);
    openContract(marchApp.app);
    const beforeFeb = gross(marchApp.app.state, 'kim', 2027, 2);
    const beforeMar = gross(marchApp.app.state, 'kim', 2027, 3);
    const picked = selectedLabels(marchApp.root);
    const labels = choiceButtons(marchApp.root).map((c) => c.text);
    console.log(`실측 2027-03-10 고른 칸: ${picked.join(', ')} / ${labels.join(' | ')}`);
    assert.deepEqual(picked, ['2027년 3월부터']);
    assert.ok(labels.some((text) => text === '이 계약 고침(2027.01.01부터)'));
    clickChoice(marchApp.root, '이 계약 고침(2027.01.01부터)');
    assert.match(warningText(marchApp.root), /2027\.01\.01부터 급여가 바뀝니다/);
    assert.equal(warningText(marchApp.root).includes('지난달'), false);
    clickChoice(marchApp.root, '2027년 3월부터');
    assert.equal(warningText(marchApp.root), '');
    setWage(marchApp.root, '10800');
    clickSave(marchApp.root);
    const contracts = marchApp.app.state.workers[0].contracts;
    console.log(`실측 3월 저장 계약 ${contracts.map((c) => `${c.effectiveFrom}:${c.hourlyWage}`).join(' · ')}`);
    console.log(`실측 2월 ${gross(marchApp.app.state, 'kim', 2027, 2)} 3월 ${gross(marchApp.app.state, 'kim', 2027, 3)}`);
    assert.equal(contracts.length, 3);
    assert.equal(contracts[0].effectiveFrom, '2026-03-02');
    assert.equal(contracts[0].hourlyWage, 10320);
    assert.equal(contracts[1].effectiveFrom, '2027-01-01');
    assert.equal(contracts[1].hourlyWage, 10700);
    assert.equal(contracts[2].effectiveFrom, '2027-03-01');
    assert.equal(contracts[2].hourlyWage, 10800);
    assert.equal(contracts.some((c) => c.effectiveFrom === '2027-02-01'), false);
    assert.equal(gross(marchApp.app.state, 'kim', 2026, 12), 1744080);
    assert.equal(gross(marchApp.app.state, 'kim', 2027, 1), 1808300);
    assert.equal(gross(marchApp.app.state, 'kim', 2027, 2), beforeFeb);
    assert.notEqual(gross(marchApp.app.state, 'kim', 2027, 3), beforeMar);
    assert.equal(marchApp.app.state.workers[0].contracts[2].hourlyWage, 10800);
  } finally {
    restore();
  }
});

function withStart(iso, wage = 10700) {
  const state = sampleState();
  const base = state.workers[0].contracts[0];
  state.workers[0].contracts.push({ ...base, effectiveFrom: iso, hourlyWage: wage });
  return state;
}

test('1월 15일·여섯 달 뒤 시작은 그 날 칸으로 그 계약만 고친다', () => {
  const restore = installFakeDocument();
  try {
    for (const [iso, label] of [
      ['2027-01-15', '2027년 1월 15일부터'],
      ['2027-08-01', '2027년 8월 1일부터'],
    ]) {
      const { root, app } = openApp(DEC28, withStart(iso, 10700));
      openContract(app);
      const picked = selectedLabels(root);
      console.log(`실측 ${iso} 고른 칸 ${picked.join(', ')} 목록 ${choiceButtons(root).map((c) => c.text).join(' | ')}`);
      assert.deepEqual(picked, [label]);
      assert.equal(choiceButtons(root).some((c) => c.text.startsWith('이 계약 고침')), false);
      assert.equal(warningText(root), '');
      setWage(root, '10800');
      clickSave(root);
      const contracts = app.state.workers[0].contracts;
      assert.equal(contracts.length, 2, iso);
      assert.equal(contracts[0].effectiveFrom, '2026-03-02', iso);
      assert.equal(contracts[0].hourlyWage, 10320, iso);
      assert.equal(contracts[1].effectiveFrom, iso, iso);
      assert.equal(contracts[1].hourlyWage, 10800, iso);
      assert.equal(gross(app.state, 'kim', 2026, 12), 1744080, iso);
    }
  } finally {
    restore();
  }
});

test('한국 시간 12월 31일 23:59와 1월 1일 00:00의 처음 칸', () => {
  const janStart = withStart('2027-01-01', 10700);
  const midStart = withStart('2027-01-15', 10700);
  const alone = sampleState();
  const cases = [
    [DEC31_2359, janStart, '2027-01', '2027년 1월부터', false],
    [JAN1_0000, janStart, '2027-01', '2027년 1월부터', true],
    [DEC31_2359, midStart, '2027-01-15', '2027년 1월 15일부터', false],
    [JAN1_0000, midStart, '2027-01-15', '2027년 1월 15일부터', false],
    [DEC31_2359, alone, '2026-12', '2026년 12월부터', false],
    [JAN1_0000, alone, '2027-01', '2027년 1월부터', false],
  ];
  for (const [now, state, id, label, startedWarn] of cases) {
    const ctx = { contracts: state.workers[0].contracts, opened: state.workers[0].contracts.at(-1) };
    const choices = changeStartChoices(now, ctx);
    assert.equal(defaultChangeStartId(now, ctx), id, label);
    assert.equal(choices.find((c) => c.id === id).label, label);
    const warn = choiceWarning(choiceFromId(id, now, ctx));
    if (startedWarn) assert.match(warn, /2027\.01\.01부터 급여가 바뀝니다/);
    else assert.equal(warn.includes('지난달'), false, label);
    console.log(`실측 ${now.toISOString()} ${state.workers[0].contracts.at(-1).effectiveFrom} → ${id} ${label} 경고=${warn || '(없음)'}`);
  }

  const restore = installFakeDocument();
  try {
    const late = openApp(DEC31_2359, withStart('2027-01-15', 10700));
    openContract(late.app);
    assert.deepEqual(selectedLabels(late.root), ['2027년 1월 15일부터']);
    setWage(late.root, '10800');
    clickSave(late.root);
    assert.equal(late.app.state.workers[0].contracts.length, 2);
    assert.equal(late.app.state.workers[0].contracts[1].effectiveFrom, '2027-01-15');
    assert.equal(late.app.state.workers[0].contracts[1].hourlyWage, 10800);
    assert.equal(gross(late.app.state, 'kim', 2026, 12), 1744080);

    const early = openApp(JAN1_0000, withStart('2027-01-01', 10700));
    openContract(early.app);
    assert.deepEqual(selectedLabels(early.root), ['2027년 1월부터']);
    setWage(early.root, '10000');
    const yearWarn = early.root.querySelector('.wage-help').textContent;
    assert.equal(yearWarn, '2027년 최저시급 10,700원보다 낮아요');
    setWage(early.root, '10800');
    clickSave(early.root);
    const saved = early.app.state.workers[0].contracts;
    assert.equal(saved.length, 2);
    assert.equal(saved[1].effectiveFrom, '2027-01-01');
    assert.equal(saved[1].hourlyWage, 10800);
    assert.equal(saved.some((c) => c.effectiveFrom === '2027-02-01'), false);
    console.log(`실측 1월 1일 00:00 저장 ${saved.map((c) => `${c.effectiveFrom}:${c.hourlyWage}`).join(' · ')} 경고 ${yearWarn || '(없음)'}`);
  } finally {
    restore();
  }
});

test('이미 시작한 1월 15일 계약은 그 날만 고치고 3월 계약은 만들지 않는다', () => {
  const restore = installFakeDocument();
  try {
    const { root, app } = openApp(MAR10, withStart('2027-01-15', 10700));
    openContract(app);
    const labels = choiceButtons(root).map((c) => c.text);
    console.log(`실측 2027-03-10 1월 15일 칸 ${labels.join(' | ')} 고름 ${selectedLabels(root).join(', ')}`);
    assert.deepEqual(selectedLabels(root), ['2027년 3월부터']);
    assert.ok(labels.includes('이 계약 고침(2027.01.15부터)'));
    clickChoice(root, '이 계약 고침(2027.01.15부터)');
    assert.match(warningText(root), /2027\.01\.15부터 급여가 바뀝니다/);
    assert.equal(warningText(root).includes('지난달'), false);
    setWage(root, '10800');
    clickSave(root);
    const contracts = app.state.workers[0].contracts;
    assert.equal(contracts.length, 2);
    assert.equal(contracts[0].hourlyWage, 10320);
    assert.equal(contracts[1].effectiveFrom, '2027-01-15');
    assert.equal(contracts[1].hourlyWage, 10800);
    assert.equal(contracts.some((c) => c.effectiveFrom === '2027-03-01'), false);
    assert.equal(gross(app.state, 'kim', 2026, 12), 1744080);
    const toast = root.querySelector('.toast')?.textContent || '';
    console.log(`실측 1월 15일 고침 알림: ${toast}`);
    assert.match(toast, /2027\.01\.15부터 급여가 바뀝니다/);
    assert.equal(toast.includes('지난달'), false);
  } finally {
    restore();
  }
});

test('계약이 하나인 김민지는 글·처음 값·저장 결과가 지금과 같다', () => {
  const plain = changeStartChoices(DEC28);
  assert.equal(plain[0].id, '2026-12');
  assert.equal(plain[0].label, '2026년 12월부터');
  assert.equal(plain.at(-1).label, '처음부터(잘못 넣은 것 고침)');
  assert.equal(choiceWarning(plain.at(-1)), '처음부터로 저장하면 지난달 급여도 바뀝니다.');

  const restore = installFakeDocument();
  try {
    const { root, app } = openApp(DEC28, sampleState());
    openContract(app);
    const labels = choiceButtons(root).map((c) => c.text);
    assert.deepEqual(labels, plain.map((c) => c.label));
    assert.deepEqual(selectedLabels(root), ['2026년 12월부터']);
    setWage(root, '10700');
    clickChoice(root, '처음부터(잘못 넣은 것 고침)');
    assert.equal(warningText(root), '처음부터로 저장하면 지난달 급여도 바뀝니다.');
    clickChoice(root, '2026년 12월부터');
    clickSave(root);
    const contracts = app.state.workers[0].contracts;
    assert.equal(contracts.length, 2);
    assert.equal(contracts[0].effectiveFrom, '2026-03-02');
    assert.equal(contracts[0].hourlyWage, 10320);
    assert.equal(contracts[1].effectiveFrom, '2026-12-01');
    assert.equal(contracts[1].hourlyWage, 10700);
    assert.equal(gross(app.state, 'kim', 2026, 12), 1808300);
    console.log(`실측 계약 하나 저장 ${contracts.map((c) => `${c.effectiveFrom}:${c.hourlyWage}`).join(' · ')} 12월 ${gross(app.state, 'kim', 2026, 12)}`);

    const begun = applyContractChange(
      sampleState().workers[0].contracts,
      { ...sampleState().workers[0].contracts[0], hourlyWage: 10700 },
      { kind: 'beginning' },
    );
    assert.equal(begun.contracts.length, 1);
    assert.equal(begun.contracts[0].effectiveFrom, '2026-03-02');
    assert.equal(begun.contracts[0].hourlyWage, 10700);
    assert.equal(begun.notice, '처음부터로 저장하면 지난달 급여도 바뀝니다.');
  } finally {
    restore();
  }
});

test('새 칸 글은 폭 320px 규칙에서 줄바꿈되는 when-choice 다', () => {
  const css = read('../public/alba/src/ui/styles.css');
  const forms = read('../public/alba/src/ui/screens/forms.js');
  assert.match(forms, /when-choice/);
  assert.match(forms, /c\.label/);
  assert.match(css, /\.when-choices\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.when-choice\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.when-choice\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.when-choice\s*\{[^}]*max-width:\s*100%/);
  const rule = css.match(/@media \(max-width:\s*320px\)\s*\{[\s\S]*?\n\}/);
  assert.ok(rule, '320px 규칙');
  assert.match(rule[0], /\.when-choice/);
  assert.match(rule[0], /flex:\s*1\s+1\s+100%/);
  assert.match(rule[0], /white-space:\s*normal/);
  assert.match(rule[0], /overflow-wrap:\s*anywhere/);
  const choice = css.match(/\.when-choices \.when-choice\s*\{[^}]*\}/);
  console.log(`실측 CSS when-choice: ${choice?.[0].replace(/\s+/g, ' ')}`);
  console.log(`실측 CSS 320px: ${rule[0].replace(/\s+/g, ' ')}`);
  const longLabels = ['2027년 1월 15일부터', '2027년 8월 1일부터', '이 계약 고침(2027.01.01부터)'];
  for (const label of longLabels) {
    assert.equal(label.length > 8, true, label);
  }
});
