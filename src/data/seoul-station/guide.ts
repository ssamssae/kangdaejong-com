// 역 안내 10쪽 — 화면용 데이터. 원고: 저장소 content/seoul-station-draft.md(2026-12-03 공식 안내 기준, 아테나 T-261203-121). 2027-01-02에 쪽마다 출처를 다시 열어 대조했다(T-270102-031).
// 원고에서 공식 안내로 확인하지 못했다고 적힌 문장·칸과 조사 기록 문장(주소 열림·바이트 수·칸 세기)은 넣지 않았다(T-261204-089).
// 사실은 원고 그대로이고 말투만 손님용 해요체로 바꿨다. 출처 링크와 「현장 안내가 바뀔 수 있어요」는 쪽마다 화면이 붙인다.

export type Source = { label: string; url: string };
export type GuidePage = {
  id: number;
  title: string;
  summary: string;
  steps: string[];
  tips: string[];
  sources: Source[];
};

export const GUIDE_CHECKED_AT = "2027-01-02";
export const SITE_CHANGE_NOTE = "현장 안내가 바뀔 수 있어요.";
// 역 안내 쪽 맨 아래 단추 — 누르면 역 안내 목록(route.ts backToGuideList).
export const GUIDE_LIST_LABEL = "목록으로";
export const GUIDE_INTRO = "2027-01-02에 연 공식 안내만 모았어요. 코레일 서울역 주소는 서울시 용산구 한강대로 405예요.";

const S = {
  korailStation: { label: "코레일 서울역 안내", url: "https://www.korail.com/com/userStation.do?mode=view&stationSeq=10279273" },
  korailLost: { label: "코레일 유실물센터", url: "https://www.korail.com/com/LostCenter.do" },
  korailTimetableInfo: { label: "코레일 열차시간표·노선도", url: "https://info.korail.com/info/contents.do?key=857" },
  korailTimetable: { label: "코레일 열차시간표", url: "https://www.korail.com/ticket/reserve/train-timeTable" },
  korailNotice: { label: "코레일 공지", url: "https://www.korail.com/ticket/guest/notice/22661" },
  arexService: { label: "공항철도 역 편의시설", url: "https://www.airportrailroad.com/train/normal/service" },
  arexMeeting: { label: "공항철도 회의실 위치", url: "https://www.airportrailroad.com/customer/meetingroom/location" },
  arexLost: { label: "공항철도 유실물센터", url: "https://www.airportrailroad.com/customer/lost" },
  arexShop: { label: "공항철도 매장 현황", url: "https://www.airportrailroad.com/train/normal/shop" },
  metro426: { label: "서울교통공사 4호선 서울역", url: "https://www.seoulmetro.co.kr/kr/getStationInfo.do?action=time&stationId=0426" },
  metroNursing: { label: "서울교통공사 수유실", url: "https://www.seoulmetro.co.kr/kr/page.do?menuIdx=588" },
  metroLost: { label: "서울교통공사 유실물센터", url: "https://www.seoulmetro.co.kr/kr/page.do?menuIdx=730" },
  seoulNoSmoking: { label: "서울시 금연구역 안내", url: "https://news.seoul.go.kr/welfare/archives/243465" },
} satisfies Record<string, Source>;

export const GUIDE_PAGES: GuidePage[] = [
  {
    id: 1,
    title: "공항철도와 KTX 사이 갈아타는 길",
    summary: "공항철도 승강장은 지하 7층이에요. 공항철도 지상 2층에서 15번 출구의 반대편이 KTX 타는 곳이라고 안내해요.",
    steps: [
      "공항철도 서울역 승강장 표기는 서울역(B7)이에요. 엘리베이터에 가까운 칸은 하행 4-1, 4-3이에요. 에스컬레이터에 가까운 칸은 상행 도착 기준 2-1, 5-1이에요.",
      "지하 3층은 지하철 1호선·4호선 갈아타는 곳과 연결돼요. 이 층에 고객안내센터와 화장실이 있어요.",
      "지하 2층은 도심공항터미널이에요. 이 층에도 고객안내센터와 화장실이 있어요.",
      "지상 2층은 15번 출구와 엘리베이터로 연결돼요. 안내 그림은 그 반대편을 KTX 타는 곳이라고 적어요.",
      "지상 2층에서 지상 1층으로는 에스컬레이터를 타고 내려와요. 코레일 안내는 서쪽 지하에 공항철도가 있다고 적어요.",
      "길이 헷갈리면 역에 묻거나 공항철도 1599-7788로 전화해요.",
    ],
    tips: [
      "코레일 안내는 동쪽 광장에 1호선·4호선·경의선이 있다고 적어요.",
      "공항철도 회의실은 월~금 09:00~18:00에 열어요. 주말과 공휴일은 쉬어요. 이 방은 대합실이 아니에요.",
      "지하 2층·지하 3층 승차권 발매기에서 교통카드를 충전할 수 있어요.",
    ],
    sources: [S.arexService, S.arexMeeting, S.korailStation],
  },
  {
    id: 2,
    title: "지하철 1·4호선 갈아타기와 KTX 가는 길",
    summary: "코레일은 1호선·4호선·경의선을 동쪽 광장에 둬요. 공항철도 지하 3층이 1호선·4호선과 연결돼요. KTX 쪽은 공항철도 지상 2층, 15번 출구 반대편이에요.",
    steps: [
      "코레일 서울역 안내는 동쪽 광장에 수도권 전철 1호선, 4호선, 경의선이 있다고 적어요.",
      "같은 안내는 서쪽 지하에 공항철도가 있다고 적어요. 공항철도 노선 안내도 서울역 환승으로 KTX, 1호선, 4호선, 경의선을 적어요.",
      "공항철도 지하 3층은 1호선·4호선 갈아타는 곳과 연결돼요. 이 층에 고객안내센터가 있어요.",
      "KTX로 이어지는 안내는 공항철도 지상 2층에 있어요. 15번 출구 반대편을 KTX 타는 곳이라고 적어요.",
      "코레일 종합안내는 지상 2층 맞이방 중앙이에요. 길을 물을 수 있는 곳이에요.",
    ],
    tips: [
      "4호선 서울역 안내 전화는 1577-1234예요.",
    ],
    sources: [S.korailStation, S.arexService, S.arexMeeting, S.metro426],
  },
  {
    id: 3,
    title: "수유실·기저귀 갈이",
    summary: "코레일 수유방은 지상 2층 매표소 옆이에요. 4호선 수유실은 지하 1층, 여자 화장실 옆이에요.",
    steps: [
      "코레일 시설 목록의 수유방은 지상 2층, 매표소 옆이에요.",
      "4호선 서울역 수유실은 지하 1층(B1), 여자 화장실 옆이에요.",
      "서울교통공사 수유실 목록의 4호선에 서울역이 있어요. 목록 앞 공통 안내는 수유 공간에 유아용 침대, 소파, 기저귀교환대, 전자레인지가 있다고 적어요.",
      "서울교통공사 1호선 수유실 목록에는 서울역이 없어요.",
    ],
    tips: [
      "4호선의 기저귀교환대 안내는 서울역만 따로 적은 문장이 아니에요. 서울교통공사 수유실 공통 안내예요.",
      "4호선 서울역 안내 전화는 1577-1234예요.",
    ],
    sources: [S.korailStation, S.metroNursing, S.metro426, S.arexService],
  },
  {
    id: 4,
    title: "흡연 구역",
    summary: "공항철도 안내는 서울역에 흡연실이 있다고 적어요. 지하철 출입구 사방 10m는 금연구역이에요. 코레일 시설 목록에는 흡연실 항목이 없어요.",
    steps: [
      "공항철도 편의시설 표의 서울역 줄에서 흡연실 칸은 O(있음)예요.",
      "같은 페이지는 자세한 위치를 해당 역이나 1599-7788에 물으라고 적어요.",
      "코레일 서울역 시설 목록에는 흡연실 항목이 없어요.",
      "서울시는 2016년 5월부터 서울시 안 모든 지하철 출입구 사방 10m를 금연구역으로 정했어요.",
    ],
    tips: [
      "서울시 안내는 가로변 버스정류소 주변 10m도 자치구 공통 금연구역으로 적어요.",
    ],
    sources: [S.arexService, S.korailStation, S.seoulNoSmoking],
  },
  {
    id: 5,
    title: "역 안 식당·카페 시간",
    summary: "공식 목록에 시각이 적힌 곳은 4층 구내식당이에요. 12:15부터 14:00까지예요.",
    steps: [
      "코레일 시설 목록의 구내식당은 4층 오른쪽 통로 안쪽이에요.",
      "구내식당 시간은 12:15~14:00이에요. 매월 둘째, 넷째 일요일은 쉬어요. 낮 식사 시간이에요.",
      "같은 목록의 지상 2층·지상 3층에 식당과 카페가 있어요.",
      "공항철도 매장 현황(2026.10.23 기준)에는 서울역 매장이 지상 2층, 지상 1층, 지하 2층, 지하 3층에 있어요.",
    ],
    tips: [
      "4층 기업인 라운지는 평일 09:00~22:00, 토요일 09:00~21:00이에요. 일요일·공휴일은 쉬어요. 식당 영업 안내가 아니에요.",
      "매장 이름은 공식 목록에 있어요. 순위나 맛 평가는 하지 않아요.",
      "역 둘레 음식점 목록은 「먹을 곳」 탭에서 볼 수 있어요.",
    ],
    sources: [S.korailStation, S.arexShop],
  },
  {
    id: 6,
    title: "KTX·일반열차 첫차·막차 확인하는 법",
    summary: "공식 입구는 코레일 열차시간표·노선도 페이지예요. 이 앱은 열차 시각표 숫자를 옮기지 않아요.",
    steps: [
      "한국철도공사 정보 누리집에서 열차시간표·노선도 페이지를 열어요. 주소는 아래 출처의 첫 번째 링크예요.",
      "그 페이지의 「열차시간표」 버튼을 누르면 코레일 시간표 화면으로 이어져요.",
      "같은 노선도 페이지의 그림 설명은 2025.1.1. 기준이에요. 오늘 시각으로 보지 마세요.",
      "서울역에서 타는 열차는 경부선 KTX, 강릉선 KTX, ITX-새마을, 무궁화, 경의선 전동열차예요.",
      "「열차 시간표」 탭의 단추로 코레일 공식 화면을 바로 열 수 있어요.",
    ],
    tips: [
      "코레일 고객센터는 1588-7788이에요. 이용료는 거는 사람이 내요.",
    ],
    sources: [S.korailTimetableInfo, S.korailTimetable, S.korailStation, S.korailNotice],
  },
  {
    id: 7,
    title: "택시·버스 타는 곳",
    summary: "택시·버스 타는 곳은 「교통」 탭에 서울시 공식 자료로 모았어요. 이 쪽에는 역 주소와 문의 전화를 적었어요.",
    steps: [
      "코레일 서울역 주소는 용산구 한강대로 405예요. 공항철도 15번 출구 주차장 주소는 용산구 청파로 378이에요. 두 주소는 버스 정류장 위치가 아니에요.",
      "택시 타는 곳과 서울역버스환승센터 정류소·노선은 「교통」 탭에서 볼 수 있어요.",
    ],
    tips: [
      "공항철도 고객 안내 전화는 1599-7788이에요.",
      "공식 안내에 없는 자리는 만들어 적지 않아요.",
    ],
    sources: [S.korailStation, S.arexService],
  },
  {
    id: 8,
    title: "분실물 찾는 곳",
    summary: "코레일 열차 물건은 서울역 지상 2층 유실물센터로 가요. 공항철도 물건은 검암역으로 가요. 지하철 1·2호선은 시청역, 3·4호선은 충무로역 센터로 가요.",
    steps: [
      "코레일 유실물센터는 지상 2층, 트래블센터 옆이에요.",
      "코레일 유실물센터 전화는 02-755-7108이에요.",
      "코레일 종합안내는 지상 2층 맞이방 중앙이에요.",
      "공항철도 유실물센터는 검암역 1번 출구 안 고객안내센터예요. 서울역 창구가 아니에요. 06시 30분부터 23시까지 운영해요.",
      "공항철도 물건은 본인이 찾아가서 받아요. 신분증이 필요해요. 전화는 1599-7788이에요. 2026년 1월 26일부터 LOST112는 경찰민원24로 바뀌었어요.",
      "지하철 물건은 서울역 안 센터가 아니에요. 1·2호선은 시청유실물센터(시청역), 3·4호선은 충무로유실물센터(충무로역)예요. 평일 09:00~18:00에 열고 토·일·공휴일은 쉬어요.",
    ],
    tips: [
      "지하철 처리 순서: 역에서 등록(경찰민원24) → 유실물센터 7일 이내 처리 → 경찰서 6개월 보관.",
      "시청유실물센터 02-6110-1122, 충무로유실물센터 02-6110-3344.",
    ],
    sources: [S.korailStation, S.korailLost, S.arexLost, S.metroLost],
  },
  {
    id: 9,
    title: "쉴 곳·충전할 곳",
    summary: "이름이 확인된 기다림 공간은 코레일 동부 맞이방·서부 맞이방이에요. 휴대폰은 유료 보조배터리 대여가 있어요.",
    steps: [
      "코레일 시설 목록에 동부 맞이방, 서부 맞이방, 맞이방 중앙이 나와요. 종합안내는 지상 2층 맞이방 중앙이에요.",
      "보조배터리 대여는 유료예요. 지상 2층 3번 출구 부근, 지상 2층 크리스피크림 도넛 자판기 옆, 지상 3층 맞이방 중앙에 있어요.",
      "공항철도 배려시설 표는 전동휠체어 급속충전기가 서울역 지하 3층에 있다고 적어요.",
    ],
    tips: [
      "공항철도 승차권 발매기는 교통카드를 충전해요. 휴대폰 충전이 아니에요.",
      "공항철도 회의실은 평일 낮 예약 공간이에요. 쉬는 대합실이 아니에요.",
    ],
    sources: [S.korailStation, S.arexService, S.arexMeeting],
  },
  {
    id: 10,
    title: "약국·편의점·현금지급기",
    summary: "약국은 코레일 지상 3층, 3층 화장실 옆 중앙약국이에요. 편의점은 지상 2층 출구 옆에 있어요.",
    steps: [
      "중앙약국은 지상 3층, 3층 화장실 옆이에요.",
      "스토리웨이 서부편의점은 지상 2층, 3번 출구 옆이에요.",
      "스토리웨이 중앙편의점은 지상 2층, 동부 타는 곳 부근이에요.",
      "GS25는 지상 2층, 2번 출구 옆이에요.",
      "공항철도 매장 현황(2026.10.23)에는 서울역 GS25가 지상 1층과 지하 3층에도 있어요.",
      "4호선 서울역 시설 목록에 현금지급기가 있어요.",
    ],
    tips: [
      "어느 가게가 더 나은지는 적지 않아요. 공식 목록의 위치만 적어요.",
      "공항철도 지하 2층 매장 이름에 SOL트래블라운지(신한은행)가 있어요.",
    ],
    sources: [S.korailStation, S.arexShop, S.metro426],
  },
];
