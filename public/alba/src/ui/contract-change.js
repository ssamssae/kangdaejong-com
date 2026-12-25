// 이미 저장된 계약의 돈 셈이 바뀔 때, 고른 달의 1일부터 새 계약을 더한다.
// 셈(engine/payroll.js)과 백업 형식은 그대로 두고, 계약 배열만 늘리거나 그 날의 계약만 고친다.

import { addMonths, pad2 } from '../engine/dates.js';
import { comma } from '../engine/format.js';

export const BEGINNING_WARNING = '처음부터로 저장하면 지난달 급여도 바뀝니다.';

const PAY_KEYS = [
  'hourlyWage', 'workdays', 'start', 'end', 'breakStart', 'breakEnd',
  'breakPaid', 'restWeekday', 'boundaryPolicy', 'taxWithholding',
];

function koreaYmd(now = new Date()) {
  const t = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const k = new Date(t + 9 * 60 * 60 * 1000);
  return `${k.getUTCFullYear()}-${pad2(k.getUTCMonth() + 1)}-${pad2(k.getUTCDate())}`;
}

function cloneContract(c) {
  return { ...c, workdays: [...(c.workdays || [])] };
}

export function sortContracts(contracts) {
  return [...(contracts || [])].map(cloneContract)
    .sort((a, b) => String(a.effectiveFrom || '').localeCompare(String(b.effectiveFrom || '')));
}

export function paySnapshot(c) {
  if (!c) return null;
  return {
    hourlyWage: Number(c.hourlyWage) || 0,
    workdays: [...(c.workdays || [])].map(Number).sort((a, b) => a - b),
    start: c.start || '',
    end: c.end || '',
    breakStart: c.breakStart || '',
    breakEnd: c.breakEnd || '',
    breakPaid: Boolean(c.breakPaid),
    restWeekday: Number(c.restWeekday) || 7,
    boundaryPolicy: c.boundaryPolicy === 'payInCurrentMonth' ? 'payInCurrentMonth' : 'deferToNextMonth',
    taxWithholding: c.taxWithholding !== false,
  };
}

export function payChanged(saved, draft) {
  if (!saved) return false;
  const a = paySnapshot(saved);
  const b = paySnapshot(draft);
  return PAY_KEYS.some((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]));
}

const SCREEN_ONLY = ['wageText', 'wageUnreadable'];

/** 저장용. 비교용 paySnapshot 은 null 을 빈 글로 바꾸므로, 저장은 원래 값(null 포함)을 둔다. */
function cleanContract(draft, effectiveFrom) {
  const out = { ...paySnapshot(draft), effectiveFrom: effectiveFrom ?? null };
  for (const key of ['start', 'end', 'breakStart', 'breakEnd']) {
    out[key] = draft?.[key] == null ? null : draft[key];
  }
  for (const key of SCREEN_ONLY) delete out[key];
  return out;
}

function dayChoice(iso, today) {
  const [ys, ms, ds] = iso.split('-');
  const started = Boolean(today) && iso <= today;
  return {
    id: iso,
    kind: 'day',
    effectiveFrom: iso,
    label: `${Number(ys)}년 ${Number(ms)}월 ${Number(ds)}일부터`,
    warning: started ? `${iso.replaceAll('-', '.')}부터 급여가 바뀝니다.` : '',
  };
}

function insertByDate(choices, choice) {
  const i = choices.findIndex((c) => c.effectiveFrom > choice.effectiveFrom);
  if (i < 0) choices.push(choice);
  else choices.splice(i, 0, choice);
}

/** 계약이 하나면 지금 글. 둘 이상이면 마지막 계약만 고친다는 글. */
function beginningChoice(list, today) {
  if (!list || list.length < 2) {
    return {
      id: 'beginning',
      kind: 'beginning',
      effectiveFrom: null,
      label: '처음부터(잘못 넣은 것 고침)',
      warning: BEGINNING_WARNING,
    };
  }
  const from = list[list.length - 1].effectiveFrom || null;
  const started = !from || from <= today;
  const label = from
    ? `이 계약 고침(${from.replaceAll('-', '.')}부터)`
    : '이 계약 고침(처음부터)';
  let warning = '';
  if (started) warning = from ? `${from.replaceAll('-', '.')}부터 급여가 바뀝니다.` : '처음부터 급여가 바뀝니다.';
  return { id: 'beginning', kind: 'beginning', effectiveFrom: null, label, warning };
}

function choiceContext(ctx) {
  if (!ctx) return { list: null, opened: null };
  const list = sortContracts(ctx.contracts || (ctx.opened ? [ctx.opened] : []));
  return { list, opened: ctx.opened || list.at(-1) || null };
}

/**
 * 한국 날짜의 이번 달부터 여섯 달.
 * 이번 달 1일 이후인 시작일이 목록에 없으면 그 날 칸을 더한다.
 * 이번 달보다 앞인 시작일은 넣지 않는다. 그 달을 처음 값으로 주면 지난달 급여가 바뀐다.
 * 계약이 하나면 「처음부터」. 둘 이상이면 마지막 계약만 고치는 칸.
 * 그 칸이 시작일 칸과 하는 일이 같으면 시작일 칸만 남긴다.
 */
export function changeStartChoices(now = new Date(), ctx) {
  const today = koreaYmd(now);
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  const choices = [];
  for (let i = 0; i < 6; i += 1) {
    const dt = addMonths(y, m, i);
    const id = `${dt.y}-${pad2(dt.m)}`;
    choices.push({
      id,
      kind: 'month',
      effectiveFrom: `${id}-01`,
      label: `${dt.y}년 ${dt.m}월부터`,
    });
  }
  const { list, opened } = choiceContext(ctx);
  const start = opened?.effectiveFrom || null;
  const monthStart = `${today.slice(0, 7)}-01`;
  if (start && start >= monthStart && !choices.some((c) => c.effectiveFrom === start)) {
    const day = Number(start.slice(8, 10));
    const monthListed = choices.some((c) => c.id === start.slice(0, 7));
    if (day !== 1 || !monthListed) insertByDate(choices, dayChoice(start, today));
  }
  const begin = beginningChoice(list, today);
  const covered = Boolean(start) && choices.some((c) => c.effectiveFrom === start);
  if (list && list.length >= 2 && covered) {
    if (begin.warning) {
      const chip = choices.find((c) => c.effectiveFrom === start);
      if (chip) chip.warning = begin.warning;
    }
  } else {
    choices.push(begin);
  }
  return choices;
}

/** 아직 시작하지 않은 계약은 그 시작일. 이미 시작한 계약은 이번 달. */
export function defaultChangeStartId(now = new Date(), ctx) {
  const choices = changeStartChoices(now, ctx);
  const today = koreaYmd(now);
  const { opened } = choiceContext(ctx);
  const start = opened?.effectiveFrom || null;
  if (start && start > today) {
    const hit = choices.find((c) => c.kind !== 'beginning' && c.effectiveFrom === start);
    if (hit) return hit.id;
  }
  return choices.find((c) => c.kind === 'month')?.id || choices[0].id;
}

export function choiceWarning(choice) {
  if (!choice) return '';
  if (Object.hasOwn(choice, 'warning')) return choice.warning || '';
  if (choice.kind === 'beginning') return BEGINNING_WARNING;
  return '';
}

export function choiceFromId(id, now = new Date(), ctx) {
  if (id === 'beginning') return beginningChoice(choiceContext(ctx).list, koreaYmd(now));
  const found = changeStartChoices(now, ctx).find((c) => c.id === id);
  if (found) return found;
  if (/^\d{4}-\d{2}-\d{2}$/.test(id || '')) return dayChoice(id, koreaYmd(now));
  if (/^\d{4}-\d{2}$/.test(id || '')) {
    const year = Number(id.slice(0, 4));
    const month = Number(id.slice(5, 7));
    return { id, kind: 'month', effectiveFrom: `${id}-01`, label: `${year}년 ${month}월부터` };
  }
  return changeStartChoices(now, ctx)[0];
}

/** 계약 한 줄. 시작일이 없으면 「처음부터 10,320원」. */
export function contractStartText(c) {
  const wage = `${comma(Number(c?.hourlyWage) || 0)}원`;
  if (!c?.effectiveFrom) return `처음부터 ${wage}`;
  return `${String(c.effectiveFrom).replaceAll('-', '.')}부터 ${wage}`;
}

export function undoContractText(last, prev) {
  return `${contractStartText(last)} 계약을 지웁니다. ${contractStartText(prev)}이 다시 적용됩니다.`;
}

export function contractHistoryItems(contracts) {
  const list = sortContracts(contracts);
  if (list.length < 2) return [];
  return list.map((c) => contractStartText(c));
}

export function contractHistoryText(contracts) {
  return contractHistoryItems(contracts).join(' · ');
}

export function futureContractNote(contract, now = new Date()) {
  if (!contract?.effectiveFrom) return '';
  if (contract.effectiveFrom <= koreaYmd(now)) return '';
  const from = contract.effectiveFrom.replaceAll('-', '.');
  return `이 시급은 ${from}부터 적용돼요. 그 전 달은 앞 계약입니다.`;
}

export function laterContractNote(contracts, effectiveFrom) {
  if (!effectiveFrom) return '';
  const later = sortContracts(contracts).filter((c) => c.effectiveFrom && c.effectiveFrom > effectiveFrom);
  if (!later.length) return '';
  const bits = later.map((c) => contractStartText(c));
  return `이 날짜 뒤에 시작하는 계약은 지우지 않고 남아요: ${bits.join(' · ')}`;
}

/**
 * choice.kind = 'new' | 'month' | 'beginning'
 * 고른 날이 첫 계약의 시작일과 같거나 앞이면 첫 계약만 고친다.
 * 첫 계약의 시작일이 없으면 그 달 1일 계약을 더하고, 빈 계약은 그대로 둔다.
 * 그 날에 시작하는 계약이 있으면 그것만 고친다.
 * 아니면 그 날 계약을 더하고, 뒤에 있는 계약은 지우지 않는다.
 */
export function applyContractChange(contracts, draft, choice) {
  const list = sortContracts(contracts);
  if (!list.length || choice?.kind === 'new') {
    const from = choice?.effectiveFrom || draft?.effectiveFrom || null;
    return { contracts: [cleanContract(draft, from)], notice: '' };
  }
  if (choice?.kind === 'beginning') {
    const from = list[list.length - 1].effectiveFrom ?? null;
    list[list.length - 1] = cleanContract(draft, from);
    const notice = choice.warning != null ? choice.warning : BEGINNING_WARNING;
    return { contracts: list, notice };
  }
  const date = choice?.effectiveFrom;
  if (!date) return { contracts: list, notice: '' };
  const first = list[0];
  if (first.effectiveFrom && date <= first.effectiveFrom) {
    const from = first.effectiveFrom;
    list[0] = cleanContract(draft, from);
    return { contracts: list, notice: laterContractNote(list, from) };
  }
  const idx = list.findIndex((c) => c.effectiveFrom === date);
  if (idx >= 0) {
    list[idx] = cleanContract(draft, date);
    return { contracts: list, notice: laterContractNote(list, date) };
  }
  list.push(cleanContract(draft, date));
  const sorted = sortContracts(list);
  return { contracts: sorted, notice: laterContractNote(sorted, date) };
}

/** confirmed 가 아니면 지우지 않는다. 확인 뒤에는 시작일이 가장 늦은 계약만 뺀다. */
export function undoLastContract(contracts, { confirmed = false } = {}) {
  const list = sortContracts(contracts);
  if (!confirmed) return { ok: false, contracts: list, message: '확인이 필요합니다' };
  if (list.length < 2) return { ok: false, contracts: list, message: '되돌릴 나중 계약이 없어요' };
  const removed = list.pop();
  return { ok: true, contracts: list, removed };
}
