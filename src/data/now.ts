// T-261203-096: /now/ 「지금까지」 한눈 쪽 데이터 — 대종님이 준 글을 글자 그대로 옮겼다. 숫자·이름·문장을 바꾸지 않는다.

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
export const nowActive: NowGroup[] = [
  {
    title: "토스 미니앱",
    items: [
      { name: "2027 신년 토정비결", line: "띠별 한 줄은 무료, 생일을 넣은 1년 풀이는 990원이에요.", status: "운영 중 · 누적 결제 9건", href: "https://tossminiapp.com/d/cheonwon-tojeong" },
      { name: "첫이름", line: "사주와 한자로 아기 이름을 고르고 풀이를 봐요.", status: "운영 중", href: "https://tossminiapp.com/d/cheotireum" },
      { name: "한줄일기", line: "하루 한 줄과 사진·기분을 남겨요.", status: "운영 중", href: "https://tossminiapp.com/d/hanjul" },
      { name: "메모요", line: "생각날 때 바로 적는 메모장이에요.", status: "운영 중", href: "https://tossminiapp.com/d/memoyo" },
      { name: "우리 결혼 지원금", line: "동네별 결혼 지원금을 모아 봐요.", status: "운영 중", href: "https://tossminiapp.com/d/woori-gyeolhon-jiwon" },
      { name: "우리 아기 지원금", line: "동네별 출산 지원금을 한눈에 봐요.", status: "운영 중", href: "https://tossminiapp.com/d/woori-agi-jiwon" },
      { name: "글방", line: "필요한 글을 골라 받아요.", status: "운영 중", href: "https://tossminiapp.com/d/geulbang" },
      // T-261208-061: 12/03 20:59 출시(20261203-9) — 토스 공개 상세 쪽 og:title 「퇴직금 계산기 세전액」 12/08 curl 200.
      { name: "퇴직금 계산기 세전액", line: "세전 월급으로 퇴직금을 미리 계산해요.", status: "운영 중", href: "https://tossminiapp.com/d/toejikgeum-miribogi" },
    ],
  },
  {
    title: "스토어 앱",
    items: [
      // T-261208-061: 링크 하나 — iPhone·Android 둘 다면 회사 홈 안 그 앱 쪽(두 스토어 단추가 있는 쪽), iPhone 만이면 App Store(홈 캠페인 표식), Android 묶음 칸은 홈 「생활에 가까운 앱」 모음. 살아있음은 지원 쪽에 받기 단추가 없어 App Store. 12/08 모두 curl 200.
      { name: "나눠요", line: "모임 비용을 나누고 사다리·룰렛으로 정해요.", status: "운영 중", href: "https://kangdaejong.com/apps/dutchpay/" },
      { name: "약먹자", line: "약 먹을 시간을 알려 줘요.", status: "운영 중", href: "https://kangdaejong.com/apps/yakmukja/" },
      { name: "심플 가계부", line: "가입 없이 기기 안에서 적는 가계부예요.", status: "운영 중", href: "https://kangdaejong.com/support-gagyebu/" },
      { name: "계산기알람", line: "계산 문제를 풀어야 꺼지는 알람이에요.", status: "운영 중", href: "https://kangdaejong.com/support-calcalarm/" },
      { name: "살아있음", line: "최대 5명과 하루 한 번 안부를 나눠요.", status: "운영 중", href: "https://apps.apple.com/kr/app/id6812609143?pt=128771490&ct=homepage&mt=8" },
      { name: "우리 사이", line: "사진·일기·기념일로 둘만의 일상을 남겨요.", status: "운영 중", href: "https://kangdaejong.com/our-sai/" },
      { name: "노래찾기", line: "단추 한 번으로 주변 음악 제목을 찾아요.", status: "운영 중 (iPhone)", href: "https://apps.apple.com/kr/app/id6820080312?pt=128771490&ct=homepage&mt=8" },
      { name: "할일요 · 모여요 · 통역요 · 말해줘", line: "할 일 정리 · 모임 장소 정하기 · 두 줄 자막 통역 · 대신 말해 주기.", status: "운영 중 (Android)", href: "https://kangdaejong.com/#products" },
    ],
  },
  {
    title: "무료 웹 도구",
    items: [
      { name: "연말정산 미리 계산기", line: "연봉과 지출로 환급액을 미리 계산해요.", status: "운영 중", href: "https://yeonmal.kangdaejong.com/" },
      { name: "퇴직금 계산기", line: "입사일과 세전 월급으로 퇴직금을 계산해요.", status: "운영 중", href: "https://toejik.kangdaejong.com/" },
      { name: "2027 달력 만들기", line: "공휴일·음력을 넣은 달력을 인쇄해요.", status: "운영 중", href: "https://calendar.kangdaejong.com/" },
      { name: "지방 만들기", line: "제사·차례용 지방을 실제 크기 PDF로 만들어요.", status: "운영 중", href: "https://jibang.kangdaejong.com/" },
      // T-261208-061: 두 도구가 한 칸이라 둘 다 있는 홈 「무료 웹 도구」 모음으로 보낸다(12/08 curl 200).
      { name: "신분증 가리개 · 우리 방 결산", line: "주민번호 뒷자리 가리기 · 단톡방 대화 결산.", status: "운영 중", href: "https://kangdaejong.com/#web-tools" },
    ],
  },
  {
    title: "공개 도구",
    items: [
      { name: "입타", line: "Mac·Windows용 한국어 음성 입력이에요. 받아쓰기는 내 컴퓨터에서 해요.", status: "공개", href: "https://github.com/ssamssae/ipta" },
      { name: "텔레그램 브릿지", line: "텔레그램에서 내 컴퓨터의 AI 도구를 불러 써요.", status: "공개", href: "https://github.com/ssamssae/claude-telegram-bridge" },
      // T-261208-061: 크롬 웹 스토어 주소 = product-facts.json 출처(12/08 curl 301 → 200, 「쉬운 글 검사기 - Chrome Web Store」).
      { name: "쉬운 글 검사기", line: "어려운 문장을 쉬운 한국어로 고치게 도와주는 크롬 확장이에요.", status: "공개", href: "https://chromewebstore.google.com/detail/annognjibpjomgopeakkbcnbabgpbpol" },
      // T-261208-056: 대종님 12/08 「맥손이랑 윈도우손은 왜없냐」 — 문장은 각 저장소 README 첫 단락에 맞췄다.
      { name: "맥 손", line: "클로드가 맥 앱 창을 보고 누르고 입력하게 해 주는 MCP 도구예요.", status: "공개", href: "https://github.com/ssamssae/mac-hands" },
      { name: "윈도 손", line: "클로드가 윈도 앱 창을 보고 누르고 입력하게 해 주는 MCP 도구예요.", status: "공개", href: "https://github.com/ssamssae/windows-hands" },
    ],
  },
  {
    title: "콘텐츠",
    items: [
      { name: "라인 스티커 「쉼이」", line: "쉬는 캐릭터 쉼이의 스티커와 이모지예요. 일본어판·한국어판이 있어요.", status: "1탄 판매 중 · 여러 세트 심사 중", href: "https://line.me/S/sticker/38396236" },
      // T-261208-056: 대종님 12/08 「노래도 링크가없고」 — 곡이 늘어도 주소가 그대로인 채널 영상 목록으로 보낸다.
      { name: "쉼표클럽", line: "AI로 만든 노래예요. 유튜브에서 들어요.", status: "무료 공개", href: "https://www.youtube.com/@쉼표클럽/videos" },
      { name: "블로그·뉴스레터", line: "만들며 배운 것을 적어요.", status: "운영 중", href: "https://blog.naver.com/ssamssae" },
      // T-261208-056: 대종님 12/08 「블로그 뉴스레터에 데스크랩은 없네」 — 블로그 주소 = 공개 RSS rss.blog.naver.com/desk-lab.xml 실측.
      { name: "데스크랩", line: "책상·장비를 직접 사서 써 보고 적는 블로그예요.", status: "운영 중", href: "https://blog.naver.com/desk-lab" },
    ],
  },
];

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
