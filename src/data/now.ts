// T-261203-096: /now/ 「지금까지」 한눈 쪽 데이터 — 대종님이 준 글을 글자 그대로 옮겼다. 숫자·이름·문장을 바꾸지 않는다.
import { counts, nowGroups, nowDropped as catalogDropped } from '../lib/catalog.mjs';
import revenue from './revenue.json';

export const nowHead = {
  eyebrow: "지금까지",
  title: "해 본 것, 접은 것, 하는 중인 것.",
  lead: "강대종 혼자 운영하는 마이너스베타스튜디오의 지금까지를 한 장에 모았어요. AI 일꾼과 함께 작게 만들고, 직접 써 보고, 반응이 없으면 접어요. 매출도 그대로 적어요.",
  // 손글(지금 상태·배운 것) 기준일. 매출 기준일은 여기 적지 않고 revenue.json 의 최근 asOf 에서 읽는다(now.astro).
  asOf: "2026-12-03",
};

// T-261208-062 U3: 숫자 4개와 「하는 중」·「접은 것」 목록은 공용 제품 정본(public/brand/products/catalog.json)에서 자동으로 나온다 —
//   여기 손으로 늘리지 말고 catalog 를 고친다(접은 것 = status retired + retiredAt + retiredReason). 손글은 매출·지금 상태·배운 것만 남는다.
const c = counts();
export type NowStat = { value: string; label: string; hand?: boolean };
export const nowStats: NowStat[] = [
  { value: String(c.live), label: "운영 중인 제품" },
  { value: String(c.toss), label: "토스 미니앱" },
  { value: String(c.store), label: "스토어 앱" },
  { value: String(c.retired), label: "접은 제품·시도" },
  // T-261208-056: 9건 = 토스 미니앱 D1 결제 기록(토정 11행 − 시험 계정 2행 10/27 · 첫이름·글방·한줄일기 0행), 12/08 읽기 실측. 시험 결제는 세지 않는다. (손글 — 매출 칸과 같은 출처)
  { value: "9건", label: "토스 미니앱 누적 결제", hand: true },
];

export type NowItem = { id: string; name: string; line: string; status: string; href: string };
export type NowGroup = { key: string; title: string; items: NowItem[] };
export const nowActive: NowGroup[] = nowGroups();

export type NowDropped = { id: string; name: string; what: string; when: string; why: string };
export const nowDropped: NowDropped[] = catalogDropped();

export type NowRevenue = { period: string; amount: string; note: string };
// T-261226-111: 매출 쪽(/revenue/)에 합계가 있는 기간은 같은 자료(revenue.json)에서 읽는다. 여기에 손으로 다시 적으면 두 쪽이 어긋난다.
const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const revenueRow = (period: string): NowRevenue => {
  const entry = revenue.find((row) => row.period === period);
  if (!entry || entry.total.amountKrw === null) throw Error(`revenue.json 에 「${period}」 합계가 없어요`);
  const parts = entry.channels.flatMap(({ channel, amountKrw }) => (amountKrw ? [`${channel} ${won(amountKrw)}`] : []));
  return { period, amount: won(entry.total.amountKrw), note: `${parts.join(" + ")}. 외화로 받은 광고 수익은 넣지 않았어요.` };
};
export const nowRevenue: NowRevenue[] = [
  { period: "2026년 5월", amount: "9,846원", note: "앱스토어" },
  { period: "2026년 6월", amount: "15,262원", note: "앱스토어·구글 플레이" },
  { period: "2026년 4월~10월 12일 누적", amount: "30,800원 + 광고 2.34달러", note: "스토어 결제·애드몹" },
  revenueRow("2026년 11월"),
  { period: "2026년 12월 1~3일", amount: "0원", note: "토스 결제 0건, 쿠팡·라인 0원" },
  revenueRow("2026년 12월 1~22일"), // T-270101-041
];

export const nowState: string[] = [
  "토스 미니앱은 혜택탭 5원 프로모션을 켠 날 하루 1,200명쯤 오고, 끈 날은 1~12명이 와요.",
  "프로모션 손님은 거의 사지 않았어요. 사흘 동안 약 1만 8천 원을 써서 2,970원을 벌었어요.",
  "그래서 지금은 돈을 쓰지 않고 검색과 블로그로 손님을 데려오는 일에 힘을 모아요.",
];

export const nowLessons: string[] = [
  "만드는 것보다 손님을 데려오는 것이 어려워요.",
  "돈을 주고 데려온 손님은 사지 않을 수 있어요.",
  "비슷한 앱을 여러 개 내면 애플이 반려해요. 새 기능은 있는 앱에 넣어요.",
  "반응이 없으면 빨리 접고, 남는 것에 힘을 모아요.",
];
