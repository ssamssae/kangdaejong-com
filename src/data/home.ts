import { productIcon } from '../lib/product-icons.mjs';
export const books = [
  {
    number: "01",
    name: "1인회사 AI자동화",
    price: "전자책 · 무료 공개",
    file: "/books/solo-company-ai-automation.pdf",
    pages: 69,
    description: "1인 비즈니스의 구조화부터 콘텐츠, 자동화, 판매까지 실제 작업 흐름을 정리했어요.",
  },
  {
    number: "02",
    name: "혼자서 AI팀",
    price: "전자책 · 무료 공개",
    file: "/books/solo-ai-team.pdf",
    pages: 72,
    description: "혼자 일하면서 여러 AI 역할을 팀처럼 구성하고 운영하는 방법을 정리했어요.",
  },
  {
    number: "03",
    name: "폰으로 내 컴퓨터 AI 부리기",
    price: "전자책 · 무료 공개",
    file: "/books/phone-controls-my-computer-ai.pdf",
    pages: 39,
    description: "텔레그램에 내 컴퓨터의 AI 도구를 연결하는 과정을 비개발자 눈높이로 정리한 안내서예요.",
  },
];

// icon/icon2x: 그록봇이 2026-10-11 만든 4칸 카드(tgbridges_card.jpg)를 브릿지별로 자른 타일, 48/96px WebP (T-261011-068).
export const tools = [
  {
    name: "Grok Telegram Bridge",
    ...productIcon('bridge-grok'),
    description: "텔레그램으로 자기 컴퓨터의 Grok 세션을 사용하는 공개 브릿지.",
    repo: "https://github.com/ssamssae/grok-telegram-bridge",
    release: "https://github.com/ssamssae/grok-telegram-bridge/releases",
  },
  {
    name: "Codex Telegram Bridge",
    ...productIcon('bridge-codex'),
    description: "Codex CLI 세션에 텍스트와 미디어를 전달하고 진행 상황을 받는 공개 브릿지.",
    repo: "https://github.com/ssamssae/codex-telegram-bridge",
    release: "https://github.com/ssamssae/codex-telegram-bridge/releases",
  },
  {
    name: "Claude Telegram Bridge",
    ...productIcon('bridge-claude'),
    description: "Claude Code 세션을 텔레그램에 연결하는 공개 브릿지.",
    repo: "https://github.com/ssamssae/claude-telegram-bridge",
    release: "https://github.com/ssamssae/claude-telegram-bridge/releases",
  },
  {
    name: "Cursor Telegram Bridge",
    ...productIcon('bridge-cursor'),
    description: "텔레그램으로 자기 컴퓨터의 Cursor 세션에 질문하고 답변을 받는 공개 브릿지.",
    repo: "https://github.com/ssamssae/cursor-telegram-bridge",
    release: "https://github.com/ssamssae/cursor-telegram-bridge/releases",
  },
  // T-261024-056: 웹 설명서(/product/…) 가 없어 설치 안내는 GitHub 설명서로 보낸다.
  // T-261130-005: 아이콘을 영문 글자 타일 → 한 글자 「봇」(그·코·클·커 와 같은 모양, 「그」는 Grok 과 겹쳐 「그록봇」의 「봇」).
  {
    name: "Grok Bot Telegram Bridge",
    ...productIcon('bridge-grokbot'),
    description: "텔레그램으로 그록봇 앱의 봇 하나와 대화하는 공개 브릿지.",
    repo: "https://github.com/ssamssae/grokbot-telegram-bridge",
    release: "https://github.com/ssamssae/grokbot-telegram-bridge/releases",
    guide: "https://github.com/ssamssae/grokbot-telegram-bridge/blob/main/README.ko.md",
  },
];


export const apps = [
  {
    "name": "한줄일기",
    ...productIcon('hanjul'),
    "description": "하루 한 줄과 사진으로 남기는 일기.",
    "appId": "6764308678",
    "package": "com.daejongkang.hanjul"
  },
  {
    "name": "메모요",
    ...productIcon('memoyo'),
    "description": "생각날 때 바로 적는 메모장.",
    "appId": "6762068073",
    "package": "com.daejongkang.simple_memo_app"
  },
  {
    "name": "나눠요",
    ...productIcon('dutchpay'),
    "description": "모임 비용을 나누고 룰렛·사다리·제비뽑기로 정해요.",
    "appId": "6762072499",
    "package": "com.daejongkang.dutchpay"
  },
  {
    "name": "약먹자",
    ...productIcon('yakmeokja'),
    "description": "약 먹을 시간을 알려드려요.",
    "appId": "6762100639",
    "package": "com.daejongkang.yakmukja"
  },
  {
    "name": "심플 가계부",
    ...productIcon('gagyebu'),
    "description": "수입과 지출을 가볍게 기록해요.",
    "appId": "6769037337",
    "package": "com.ssamssae.mini_expense",
    "support": "/support-gagyebu/"
  },
  {
    "name": "계산기알람",
    ...productIcon('calcalarm'),
    "description": "계산 문제를 풀며 잠에서 깨요.",
    "appId": "6811111727",
    "package": "com.daejongkang.ireonayo",
    "support": "/support-calcalarm/"
  },
  {
    "name": "살아있음",
    ...productIcon('stillhere'),
    "description": "최대 5명과 하루 한 번 서로의 안부를 나눠요.",
    "appId": "6812609143",
    "package": "com.daejongkang.stillhere",
    "support": "/support-stillhere/"
  },
  {
    "name": "우리 사이",
    ...productIcon('oursai'),
    "description": "사진과 일기, 기념일로 둘만의 일상을 남겨요.",
    "appId": "6816725770",
    "package": "com.woorisai.our_sai",
    "support": "/our-sai/"
  },
  {
    "name": "노래찾기",
    ...productIcon('noraechatgi'),
    "description": "버튼 한 번으로 주변 음악의 제목과 가수를 찾아요.",
    "appId": "6820080312",
    "support": "/support-noraechatgi/",
    "storeNote": "iPhone"
  },
  // T-261129-019: Google Play 에만 낸 앱 4개(iPhone 앱 없음). 설명 = 각 스토어 짧은 설명(2026-11-29 Play 쪽 200 실측). 그림은 공용 목록의 글자 표식 예외.
  // T-261129-041: 네 앱 모두 실제 앱 아이콘(각 저장소 원본)을 공용 목록 그림으로 등록했다 — 글자 표식 예외 끝.
  {
    ...productIcon('halilyo'),
    "name": "할일요",
    "description": "오늘과 예정, 프로젝트로 할 일을 정리해요.",
    "package": "com.daejongkang.halilyo",
    "storeNote": "Android"
  },
  {
    ...productIcon('moyeoyo'),
    "name": "모여요",
    "description": "모일 장소와 시간을 지도에서 함께 정해요.",
    "package": "com.daejongkang.moyeoyo",
    "storeNote": "Android"
  },
  {
    ...productIcon('tongyeokyo'),
    "name": "통역요",
    "description": "한국어와 영어·중국어·일본어·스페인어·러시아어 대화를 폰 안에서 두 줄 자막으로 보여 줘요.",
    "package": "com.daejongkang.tongyeokyo",
    "storeNote": "Android"
  },
  {
    ...productIcon('malhaejwo'),
    "name": "말해줘",
    "description": "글자로 쓰거나 작게 말하면, 폰 스피커가 크게 대신 말해 줘요.",
    "package": "com.ssamssae.malhaejwo",
    "storeNote": "Android"
  }
];

// T-261129-019: 토스 미니앱 칸. 이름·한 줄 설명은 각 미니앱 공개 상세 쪽(tossminiapp.com/d/<이름>)의 og:title·og:description 첫 문장이다(2026-11-29 curl 200 실측).
// 그림이 있는 제품(첫이름·메모요·한줄일기·모여요)은 공용 목록 그림을 쓰고, 나머지는 공용 목록의 글자 표식 예외로 첫 글자를 그린다.
// T-261129-030: 글자 표식도 폰 앱 아이콘처럼 그린다(대종님 11/29 「모바일앱처럼 글자1개로」) — 앱별 테마색 바탕 + 흰 굵은 첫 글자.
//   색 = 각 앱의 대표색: 토정 = 앱 --accent(회사 파랑과 같아 var), 결혼 #C2255C·아기 #D9480F = 앱 --accent, 글방 #0FB583 = 토스 콘솔 「글」 아이콘 바탕. 모여요는 T-261129-041 부터 실제 앱 아이콘(파란 「모」)을 쓴다.
// T-261129-055: CSS 글자 표식은 칸의 43~44% 라 그림 아이콘(58~59%)보다 작았다 → 토정·결혼·아기·글방도 같은 색 그대로 gen.py 그림(약먹자 「약」 비율)을 공용 목록에 등록했다. 이제 8칸 모두 그림이라 letterColor 는 쓰지 않는다.
export const miniApps = [
  { ...productIcon('tojeong'), name: '2027 신년 토정비결', description: '2027 정미년 한 해 풀이.', href: 'https://tossminiapp.com/d/cheonwon-tojeong' },
  { ...productIcon('cheotireum'), name: '첫이름', description: '사주와 한자로 고른 아기 이름.', href: 'https://tossminiapp.com/d/cheotireum' },
  { ...productIcon('memoyo'), name: '메모요', description: '빠르게 적고 쉽게 정리하는 메모장.', href: 'https://tossminiapp.com/d/memoyo' },
  { ...productIcon('hanjul'), name: '한줄일기', description: '하루 한 줄과 기분을 남겨요.', href: 'https://tossminiapp.com/d/hanjul' },
  { ...productIcon('marriage-benefit'), name: '우리 결혼 지원금', description: '우리 동네 결혼 축하금 모아 보기.', href: 'https://tossminiapp.com/d/woori-gyeolhon-jiwon' },
  { ...productIcon('baby-benefit'), name: '우리 아기 지원금', description: '우리 동네 출산 지원금 한눈에 보기.', href: 'https://tossminiapp.com/d/woori-agi-jiwon' },
  { ...productIcon('geulbang'), name: '글방', description: '필요한 글을 골라 받아요.', href: 'https://tossminiapp.com/d/geulbang' },
  { ...productIcon('moyeoyo'), name: '모여요', description: '모일 곳과 시간을 같이 정해요.', href: 'https://tossminiapp.com/d/ssot-seongji' },
];

// T-261201-069: 도구마다 새 안내 쪽(guides) 링크 — 주소 끝 src=kdj-guides 로 유입을 센다(라이브 제목 12/01 22:4x 실측).
// T-261129-019: 무료 웹 도구 칸. 이름 = 각 사이트 <title> 앞부분, 한 줄 설명 = description 메타(2026-11-29 curl 200 실측). 주소 끝 src=kdj-tools 로 유입을 센다.
export const webTools = [
  { id: 'yeonmal', name: '연말정산 미리 계산기 2026', description: '연봉과 올해 쓴 돈을 넣으면 2027년 1월 연말정산 환급·추가 납부를 미리 계산해요.', href: 'https://yeonmal.kangdaejong.com/?src=kdj-tools', guides: [{ name: '놓친 공제 돌려받기', href: 'https://yeonmal.kangdaejong.com/guide/claim-correction/?src=kdj-guides' }, { name: '환급금 들어오는 날', href: 'https://yeonmal.kangdaejong.com/guide/refund-date/?src=kdj-guides' }, { name: '맞벌이 공제 몰아주기', href: 'https://yeonmal.kangdaejong.com/guide/dual-income/?src=kdj-guides' }] },
  { id: 'toejik', name: '퇴직금 계산기 2026', description: '입사일과 최근 3개월 세전 월급을 넣으면 예상 퇴직금을 계산해요.', href: 'https://toejik.kangdaejong.com/?src=kdj-tools', guides: [{ name: '알바·일용직 퇴직금', href: 'https://toejik.kangdaejong.com/guide/part-time/?src=kdj-guides' }, { name: '1년 미만 퇴직금', href: 'https://toejik.kangdaejong.com/guide/under-one-year/?src=kdj-guides' }, { name: '퇴직금 세금 계산', href: 'https://toejik.kangdaejong.com/guide/tax/?src=kdj-guides' }] },
  { id: 'calendar', name: '2027 달력 만들기', description: '공휴일·대체공휴일·음력을 넣은 2027년 달력을 A4·탁상 크기 그림이나 PDF로 받아 인쇄해요.', href: 'https://calendar.kangdaejong.com/?src=kdj-tools', guides: [{ name: '2027 연휴 계산', href: 'https://calendar.kangdaejong.com/yeonhyu/?src=kdj-guides' }, { name: '2027 월급날 달력', href: 'https://calendar.kangdaejong.com/payday/?src=kdj-guides' }, { name: '음력 생일 양력 날짜', href: 'https://calendar.kangdaejong.com/eumnyeok/?src=kdj-guides' }] },
  { id: 'jibang', name: '지방 만들기', description: '관계와 본관·성씨만 고르면 제사·차례에 쓰는 지방을 실제 크기 PDF로 만들어요.', href: 'https://jibang.kangdaejong.com/?src=kdj-tools', guides: [{ name: '제삿날 양력 날짜', href: 'https://jibang.kangdaejong.com/giil/?src=kdj-guides' }, { name: '제사·차례 순서', href: 'https://jibang.kangdaejong.com/sunseo/?src=kdj-guides' }, { name: '세뱃돈 봉투 쓰기', href: 'https://jibang.kangdaejong.com/sebae/?src=kdj-guides' }] },
  { id: 'docbox', name: '신분증 가리개', description: '신분증·등본 사진의 주민번호 뒷자리를 가리고 「제출용」 표시를 넣어 저장해요.', href: 'https://docbox.kangdaejong.com/?src=kdj-tools' },
  { id: 'talkyear', name: '우리 방 결산', description: '카톡 대화 파일을 넣으면 사람별 말 수·자주 쓴 말·시간대를 보여 주고 올해 결산 카드를 만들어요.', href: 'https://talkyear.kangdaejong.com/?src=kdj-tools', guides: [{ name: '대화 내보내기 방법', href: 'https://talkyear.kangdaejong.com/export/?src=kdj-guides' }] },
];
