// 교통 탭 — 서울역 지하철 첫차·막차, 버스·택시 타는 곳. 운영기관 공식 안내 페이지나 신청 없이 받는 공개 파일에서 확인한 것만 넣는다(T-261204-089).
// 확인 날짜 2027-01-02(모든 줄을 다시 대조했고 바뀐 시각은 없었다, T-270102-031). 시각은 공식 표에 적힌 그대로(초 단위 포함)다. 1·4호선·경의중앙선은 행선지별 표에서 방향마다 가장 이른 첫차·가장 늦은 막차를 골랐다
// (00:00:00 표기는 빈칸일 수 있어 막차 고르기에서 뺐다). 고른 방법과 원본 위치는 저장소 content/sources.md 에 적었다.
import type { Source } from "./guide.ts";

export type TrainTimeRow = { direction: string; day: string; first: string; last: string; firstTo?: string; lastTo?: string };
export type LineTimes = { line: string; operator: string; checkedAt: string; rows: TrainTimeRow[]; note: string; source: Source };
export type PlaceInfo = { title: string; text: string; checkedAt: string; source: Source };
export type BusStop = { name: string; arsId: string; routes: string[] };
export type BusStops = { checkedAt: string; fileDate: string; source: Source; stops: BusStop[] };

export const TRANSPORT_NOTE = "첫차·막차는 요일과 방향마다 달라요. 타기 전에 역 안내를 한 번 더 보세요.";

export const LINE_TIMES: LineTimes[] = [
  {
    "line": "1호선",
    "operator": "서울교통공사",
    "checkedAt": "2027-01-02",
    "rows": [
      {
        "direction": "상행",
        "day": "평일",
        "first": "05:20:30",
        "firstTo": "동두천행",
        "last": "00:48:00",
        "lastTo": "동묘앞행"
      },
      {
        "direction": "하행",
        "day": "평일",
        "first": "05:19:00",
        "firstTo": "서동탄행",
        "last": "00:12:30",
        "lastTo": "구로행"
      },
      {
        "direction": "상행",
        "day": "토요일·공휴일",
        "first": "05:20:30",
        "firstTo": "동두천행",
        "last": "23:48:00",
        "lastTo": "동묘앞행"
      },
      {
        "direction": "하행",
        "day": "토요일·공휴일",
        "first": "05:20:00",
        "firstTo": "서동탄행",
        "last": "00:07:30",
        "lastTo": "구로행"
      }
    ],
    "note": "서울교통공사 표의 행선지별 첫차·막차 가운데 가장 이른 첫차와 가장 늦은 막차예요. 출발 기준이고, 열차 운행 상황에 따라 바뀔 수 있어요.",
    "source": {
      "label": "서울교통공사 1호선 서울역 시간표",
      "url": "https://www.seoulmetro.co.kr/kr/getStationInfo.do?action=time&stationId=0150"
    }
  },
  {
    "line": "4호선",
    "operator": "서울교통공사",
    "checkedAt": "2027-01-02",
    "rows": [
      {
        "direction": "상행",
        "day": "평일",
        "first": "05:30:00",
        "firstTo": "진접행",
        "last": "00:47:00",
        "lastTo": "한성대입구행"
      },
      {
        "direction": "하행",
        "day": "평일",
        "first": "05:47:00",
        "firstTo": "오이도행",
        "last": "00:42:00",
        "lastTo": "사당행"
      },
      {
        "direction": "상행",
        "day": "토요일·공휴일",
        "first": "05:30:00",
        "firstTo": "진접행",
        "last": "23:44:30",
        "lastTo": "한성대입구행"
      },
      {
        "direction": "하행",
        "day": "토요일·공휴일",
        "first": "05:50:30",
        "firstTo": "오이도행",
        "last": "23:44:00",
        "lastTo": "산본행"
      }
    ],
    "note": "서울교통공사 표의 행선지별 첫차·막차 가운데 가장 이른 첫차와 가장 늦은 막차예요. 출발 기준이고, 열차 운행 상황에 따라 바뀔 수 있어요.",
    "source": {
      "label": "서울교통공사 4호선 서울역 시간표",
      "url": "https://www.seoulmetro.co.kr/kr/getStationInfo.do?action=time&stationId=0426"
    }
  },
  {
    "line": "공항철도",
    "operator": "공항철도(주)",
    "checkedAt": "2027-01-02",
    "rows": [
      {
        "direction": "인천공항2터미널행 일반열차",
        "day": "평일",
        "first": "05:20",
        "last": "23:40"
      },
      {
        "direction": "검암행 일반열차",
        "day": "평일",
        "first": "06:48",
        "last": "24:00"
      },
      {
        "direction": "직통열차",
        "day": "평일",
        "first": "06:00",
        "last": "23:00"
      },
      {
        "direction": "인천공항2터미널행 일반열차",
        "day": "휴일",
        "first": "05:20",
        "last": "23:40"
      },
      {
        "direction": "검암행 일반열차",
        "day": "휴일",
        "first": "07:51",
        "last": "24:00"
      },
      {
        "direction": "직통열차",
        "day": "휴일",
        "first": "06:00",
        "last": "23:00"
      }
    ],
    "note": "공항철도 공식 시각표의 서울역 출발 첫 칸·끝 칸이에요. 서울역은 출발역이라 인천공항2터미널 방면만 있어요. 24:00은 밤 12시예요.",
    "source": {
      "label": "공항철도 서울역 열차시각표",
      "url": "https://www.airportrailroad.com/train/normal/info/010/0"
    }
  },
  {
    "line": "경의중앙선",
    "operator": "한국철도공사(코레일)",
    "checkedAt": "2027-01-02",
    "rows": [
      {
        "direction": "하행",
        "day": "평일",
        "first": "05:43:00",
        "firstTo": "문산행",
        "last": "23:37:00",
        "lastTo": "문산행"
      },
      {
        "direction": "하행",
        "day": "토요일·공휴일",
        "first": "05:30:00",
        "firstTo": "문산행",
        "last": "23:38:00",
        "lastTo": "문산행"
      }
    ],
    "note": "코레일 노선이에요. 시각은 서울교통공사 사이버스테이션의 서울역(경의·중앙선) 화면에서 읽었어요. 출발 기준이에요.",
    "source": {
      "label": "서울교통공사 사이버스테이션 서울역(경의·중앙선) 시간표",
      "url": "https://www.seoulmetro.co.kr/kr/getStationInfo.do?action=time&stationId=1251"
    }
  }
];

export const PLACES: PlaceInfo[] = [
  {
    "title": "택시 타는 곳",
    "text": "서울시 택시승차대 목록(2026-11-10 파일)에 「서울역환승센터 1번, 2번 승강장」(한강대로 405)과 「서부역(서울역 공항철도 15번 출구앞)」(청파로 378) 택시승차대가 있어요.",
    "checkedAt": "2027-01-02",
    "source": {
      "label": "서울 열린데이터광장 서울시 택시승차대 현황",
      "url": "https://data.seoul.go.kr/dataList/OA-22228/F/1/datasetView.do"
    }
  },
  {
    "title": "택시 승차장과 하차장",
    "text": "서울시 교통 안내는 서울역 택시승강장을 승차장과 하차장이 따로 있는 곳으로 소개해요.",
    "checkedAt": "2027-01-02",
    "source": {
      "label": "서울시 교통 안내(택시 정차 질서)",
      "url": "https://news.seoul.go.kr/traffic/archives/34713"
    }
  },
  {
    "title": "서울역 버스환승센터",
    "text": "서울시 기사(2016-05-20)는 서울역 버스환승센터가 서울역 앞 광장을 활용해 흩어져 있던 버스 정류소를 한곳으로 모은 곳이라고 적어요.",
    "checkedAt": "2027-01-02",
    "source": {
      "label": "서울시 내 손안에 서울 기사(2016-05-20)",
      "url": "https://mediahub.seoul.go.kr/archives/986869"
    }
  }
];

export const BUS_STOPS: BusStops = {
  "checkedAt": "2027-01-02",
  "fileDate": "2026-11-02",
  "source": {
    "label": "서울 열린데이터광장 서울시 버스노선별 정류소 정보",
    "url": "https://data.seoul.go.kr/dataList/OA-1095/L/1/datasetView.do"
  },
  "stops": [
    {
      "name": "서울역버스환승센터",
      "arsId": "02003",
      "routes": [
        "1711",
        "6001",
        "7016"
      ]
    },
    {
      "name": "서울역버스환승센터",
      "arsId": "02004",
      "routes": [
        "N15",
        "N75",
        "100",
        "150",
        "151",
        "152",
        "162",
        "202",
        "421",
        "500",
        "501",
        "502",
        "503",
        "504",
        "새벽A504",
        "505",
        "506",
        "507",
        "742",
        "750A",
        "750B",
        "752"
      ]
    },
    {
      "name": "서울역버스환승센터",
      "arsId": "02005",
      "routes": [
        "N16",
        "N30",
        "104",
        "401",
        "402",
        "406",
        "463",
        "604",
        "701",
        "7011",
        "7013A",
        "7013B",
        "9401"
      ]
    },
    {
      "name": "서울역버스환승센터",
      "arsId": "02006",
      "routes": [
        "103",
        "173",
        "201",
        "261",
        "262",
        "603",
        "701",
        "702A",
        "702B",
        "704",
        "708",
        "709",
        "7017",
        "7021",
        "7022",
        "7024"
      ]
    },
    {
      "name": "서울역버스환승센터.강우규의거터",
      "arsId": "02007",
      "routes": [
        "N15",
        "N75",
        "100",
        "150",
        "151",
        "152",
        "162",
        "500",
        "501",
        "502",
        "504",
        "새벽A504",
        "506",
        "1711",
        "7016"
      ]
    }
  ]
};
