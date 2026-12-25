// 사업소득 원천징수. 세율은 일한 달이 아니라 지급일(YYYY-MM-DD)로 고른다.
// 2027-01-01 앞 = 소득세 3%, 그날부터 = 2%. 지방소득세는 소득세의 10%. 각각 10원 미만 절사.
// 소득세법 제129조 제1항 제3호(법률 제22151호, 시행 2027. 1. 1.) 부칙 제16조.
// 지방세법 제103조의13 제1항(원천징수 소득세의 100분의 10). 의료보건·보험모집·방문판매의 3% 는 가리지 않는다.

export const BUSINESS_WITHHOLDING_CHANGE = '2027-01-01';

/** 지급일의 소득세 세율(퍼센트). 2027-01-01 앞은 3, 그날부터 2. */
export function incomeTaxPercent(payOn) {
  if (typeof payOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(payOn)) {
    throw new Error(`지급일은 YYYY-MM-DD 여야 합니다: ${payOn}`);
  }
  return payOn < BUSINESS_WITHHOLDING_CHANGE ? 3 : 2;
}

/** 그 지급일에 화면·엑셀·명세서가 같이 쓸 세율 글자. */
export function taxFace(payOn) {
  const percent = incomeTaxPercent(payOn);
  const combined = percent === 3 ? '3.3' : '2.2';
  return {
    percent,
    combined,
    excelRate: percent === 3 ? '0.03' : '0.02',
    incomeLabel: `소득세 ${percent}% (10원 미만 절사)`,
    netLabel: `세금 ${combined}% 공제 후 실수령`,
    footer: `시급제 · 세금은 사업소득 ${combined}% 원천징수 기준`,
    kpi: `세금 ${combined}%`,
    column: `세금 ${combined}%(원)`,
    flag: `세금 ${combined}% 공제 (예/아니오)`,
    incomeRow: `소득세 ${percent}% (10원 미만 절사) · 세금 ${combined}% 공제가 "예"일 때`,
    rule: `· 세금 ${combined}% = 소득세 ${percent}%(10원 미만 절사) + 지방소득세(소득세의 10%, 10원 미만 절사). 근무자 시트 K3이 "아니오"면 공제하지 않음. 초록 글씨는 다른 시트에서 가져온 값, 이체 확인 칸은 ☑로 바꿔 체크.`,
    footnote: `* 세금은 사업소득 ${combined}% 원천징수 기준(4대보험 가입 시 보험료·근로소득세 공제로 대체) · 수식은 5인 미만 사업장 기준(연장·휴일 가산 없음) · 주휴수당 = min(주 소정근로, 40h) ÷ 40 × 8h × 시급, 주 15h 이상 + 소정근로일 개근 + 그 주 실제 근무 1일 이상 · 휴게 급여처리는 임금 보전일 뿐 휴게 미부여 자체는 위반 소지 · 참고용 계산이며 지급 전 노무사 확인을 권합니다`,
  };
}

export function withholding(gross, on = true, payOn) {
  if (!on || gross <= 0) return { incomeTax: 0, localTax: 0 };
  const percent = incomeTaxPercent(payOn);
  const incomeTax = Math.floor((gross * percent) / 1000) * 10;
  const localTax = Math.floor(incomeTax / 100) * 10;
  return { incomeTax, localTax };
}
