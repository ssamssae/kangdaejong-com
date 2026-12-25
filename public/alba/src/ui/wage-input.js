// 시급 칸. 치는 동안에는 글과 커서를 건드리지 않는다. 쉼표는 칸을 떠날 때만 붙인다.

import { comma } from '../engine/format.js';
import { lowWageNotice } from './view-model.js';

export const WAGE_UNREADABLE = '시급을 읽을 수 없어요. 10,700원 또는 1만700원처럼 적어 주세요.';
export const WAGE_ZERO = '시급 0원은 저장할 수 없어요.';

function fail() {
  return { ok: false, message: WAGE_UNREADABLE };
}

function parseKorean(compact) {
  let m = /^(\d+)만(?:(\d+)천)?(?:(\d+))?$/.exec(compact);
  if (m) {
    if (m[2] != null && m[2].length > 3) return fail();
    if (m[3] != null && m[3].length > (m[2] != null ? 3 : 4)) return fail();
    const value = Number(m[1]) * 10000 + (m[2] != null ? Number(m[2]) * 1000 : 0) + (m[3] != null ? Number(m[3]) : 0);
    if (!Number.isSafeInteger(value)) return fail();
    return { ok: true, value };
  }
  m = /^(\d+)천(?:(\d+))?$/.exec(compact);
  if (!m) return fail();
  if (m[2] != null && m[2].length > 3) return fail();
  const value = Number(m[1]) * 1000 + (m[2] != null ? Number(m[2]) : 0);
  if (!Number.isSafeInteger(value)) return fail();
  return { ok: true, value };
}

/** 시급 글 → { ok:true, value } 또는 { ok:false, message }. 못 읽으면 다른 수로 바꾸지 않는다. */
export function parseHourlyWage(raw) {
  if (raw == null) return fail();
  let s = String(raw).normalize('NFKC').trim().replace(/\s*원\s*$/u, '').trim();
  if (!s) return fail();
  if (/[만천]/.test(s)) {
    if (/\d\s+\d/u.test(s)) return fail();
    return parseKorean(s.replace(/\s+/gu, ''));
  }
  if (!/^[\d,]+$/.test(s)) return fail();
  if (s.includes(',') && !/^\d{1,3}(,\d{3})+$/.test(s)) return fail();
  const n = Number(s.replaceAll(',', ''));
  if (!Number.isSafeInteger(n) || n < 0) return fail();
  return { ok: true, value: n };
}

/** 한 글자 입력. input.value 와 선택 범위는 그대로 둔다. */
export function applyWageTyping(draft, input) {
  const value = String(input?.value ?? '');
  draft.wageText = value;
  const parsed = parseHourlyWage(value);
  if (parsed.ok) {
    draft.hourlyWage = parsed.value;
    draft.wageUnreadable = false;
  } else {
    draft.wageUnreadable = true;
  }
  return input?.value;
}

/** 칸을 떠날 때. 읽히는 양수면 쉼표를 붙이고, 못 읽는 글은 그대로 둔다. */
export function applyWageBlur(draft, input) {
  const parsed = parseHourlyWage(input?.value);
  if (!parsed.ok || parsed.value <= 0) return input?.value;
  const shown = comma(parsed.value);
  input.value = shown;
  draft.wageText = shown;
  draft.hourlyWage = parsed.value;
  draft.wageUnreadable = false;
  return shown;
}

export function wageSaveError(draft) {
  const text = draft?.wageText != null
    ? draft.wageText
    : (draft?.hourlyWage == null || draft.hourlyWage === '' ? '' : String(draft.hourlyWage));
  const parsed = parseHourlyWage(text);
  if (!parsed.ok) return parsed.message;
  if (parsed.value <= 0) return WAGE_ZERO;
  return null;
}

export function wageShown(draft) {
  if (draft?.wageText != null) return draft.wageText;
  const n = Number(draft?.hourlyWage);
  if (!Number.isFinite(n) || n <= 0) return '';
  return comma(n);
}

/** 칸 아래 안내. 못 읽거나 0원이면 그 안내, 최저시급보다 낮으면 경고, 아니면 빈 글. */
export function wageFieldMessage(draft, year) {
  if (draft?.wageText != null) {
    const parsed = parseHourlyWage(draft.wageText);
    if (!parsed.ok) return parsed.message;
    if (parsed.value <= 0) return WAGE_ZERO;
    return lowWageNotice(parsed.value, year);
  }
  return lowWageNotice(draft?.hourlyWage, year);
}
