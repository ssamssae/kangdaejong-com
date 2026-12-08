// T-261203-096: /now/ 「지금까지」 한눈 쪽 데이터 — 대종님이 준 글을 글자 그대로 옮겼다. 숫자·이름·문장을 바꾸지 않는다.
import { nowActiveFromCatalog } from '../lib/catalog.mjs';

export const nowHead = {
  eyebrow: "지금까지",
  title: "해 본 것, 접은 것, 하는 중인 것.",
  lead: "강대종 혼자 운영하는 마이너스베타스튜디오의 지금까지를 한 장에 모았어요. AI 일꾼과 함께 작게 만들고, 직접 써 보고, 반응이 없으면 접어요. 매출도 그대로 적어요.",
  asOf: "2026년 12월 3일 기준",
};

export type NowStat = { value: string; label: string };
export const nowStats: NowStat[] = [
  { value: "22", label: "운영 중인 제품" },
  { value: "13", label: "스토어 앱" },
  { value: "8", label: "토스 미니앱" },
  { value: "23", label: "접은 제품·시도" },
  // T-261208-056: 9건 = 토스 미니앱 D1 결제 기록(토정 11행 − 시험 계정 2행 10/27 · 첫이름·글방·한줄일기 0행), 12/08 읽기 실측. 시험 결제는 세지 않는다.
  { value: "9건", label: "토스 미니앱 누적 결제" },
];

export type NowItem = { name: string; line: string; status: string; href: string };
export type NowGroup = { title: string; items: NowItem[] };
// T-261208-062 U1: 「하는 중」 목록은 공용 제품 정본(public/brand/products/catalog.json)의 show.now 에서 만든다 — 여기 손으로 늘리지 말고 catalog 를 고친다.
export const nowActive: NowGroup[] = nowActiveFromCatalog();

export type NowDropped = { name: string; what: string; when: string; why: string };
export const nowDropped: NowDropped[] = [
  { name: "한컵 · 행운번호 생성기 · 포모도로 · 단어요", what: "작은 무료 앱 4개", when: "2026년 10월", why: "10월 3일에 한 번에 정리했어요." },
  { name: "한장궁합 · 한장택일", what: "19,900원 웹 리포트", when: "2026년 10월", why: "10월 3일에 서비스를 끝냈어요." },
  { name: "Callta · 문의노트", what: "공개 서비스", when: "2026년 10월", why: "10월 3일에 서비스를 끝냈어요." },
  { name: "전자책 3권 판매", what: "AI 자동화 전자책", when: "2026년 10월", why: "판매를 접고 무료로 공개했어요." },
  { name: "첫이름 (첫 판)", what: "사주 작명 앱·웹", when: "2026년 10월", why: "쓰는 사람이 없어 접었어요. 11월에 토스 미니앱으로 다시 열었어요." },
  { name: "첫운세 (iOS)", what: "운세 앱", when: "2026년 10월", why: "애플 심사에서 반려됐어요(4.3)." },
  { name: "사다리요 (iOS)", what: "사다리타기 앱", when: "2026년 12월", why: "애플 심사에서 반려됐어요(4.3). 사다리는 나눠요 안에 있어요." },
  { name: "말해줘 (iOS)", what: "대신 말해 주는 앱", when: "2026년 11월", why: "애플 심사에서 반려돼 Android만 남겼어요." },
  { name: "통역요 (iOS)", what: "두 줄 자막 통역 앱", when: "2026년 11월", why: "애플 반려가 이어져 iOS는 내지 않기로 했어요." },
  { name: "Jarvis Mac", what: "음성 비서 실험", when: "2026년 11월", why: "실험을 끝냈어요." },
  { name: "복붙 정리기", what: "웹 글 정리 도구", when: "2026년 11월", why: "홈에서 내렸어요." },
  { name: "한장상호", what: "19,900원 가게 이름 짓기", when: "2026년 11월", why: "새 결제를 닫았어요." },
  { name: "밥먹자", what: "밥 약속 잡는 토스 미니앱", when: "2026년 11월", why: "모르는 사람 연결은 법인이 필요한 분류라 멈췄어요." },
  { name: "스마트안경 앱", what: "스마트안경용 앱", when: "2026년 11월", why: "개발 도구가 아직 초기 단계였어요." },
  { name: "퍼스널컬러", what: "퍼스널컬러 진단", when: "2026년 11월", why: "만들다 접었어요." },
  { name: "로또 알림장", what: "당첨 확인 토스 미니앱", when: "2026년 11월", why: "조사만 하고 보류했어요." },
  { name: "모의주식 게임", what: "가짜 돈 주식 게임", when: "2026년 11월", why: "토스 미니앱 증권 분야 정책에 걸려 접었어요." },
  { name: "턴제 전략 게임", what: "작은 전략 게임", when: "2026년 11월", why: "게임은 여기서 접었어요." },
];

export type NowRevenue = { period: string; amount: string; note: string };
export const nowRevenue: NowRevenue[] = [
  { period: "2026년 5월", amount: "9,846원", note: "앱스토어" },
  { period: "2026년 6월", amount: "15,262원", note: "앱스토어·구글 플레이" },
  { period: "2026년 4월~10월 12일 누적", amount: "30,800원 + 광고 2.34달러", note: "스토어 결제·애드몹" },
  { period: "2026년 11월", amount: "약 1만 7천 원", note: "쿠팡 파트너스 10,304원 + 토스 미니앱 결제 7건(약 7천 원). 스토어·광고는 아직 안 셌어요." },
  { period: "2026년 12월 1~3일", amount: "0원", note: "토스 결제 0건, 쿠팡·라인 0원" },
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
