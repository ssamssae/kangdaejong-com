// T-261226-166: 라인 이모티콘 목록 — 대종님 12/26 「라인 이모티콘도 따로 목록으로 빼서 그안에 일본판 한국판 전부 디테일하게 나열해주고」.
// 라인 공개 가게(만든이 6869237)에 실제로 올라 있는 묶음만 적는다. 이름·개수는 묶음의 가게 쪽에서 읽은 값이고, 일본판의 우리말 이름(ko)만 옮긴 것이다.
// 판매를 멈춘 묶음과 심사 중인 묶음은 넣지 않는다. 묶음이 늘거나 내려가면 여기와 CHECKED_AT, public/line-packs/ 그림을 같이 고친다.
// 그림 = public/line-packs/<img>.webp(대표) · <img>-set.webp(보기 여덟 개) · <img>-move.webp(움직이는 대표, move 가 있을 때만).
export const CHECKED_AT = '2026-12-26';
export const AUTHOR_URL = 'https://store.line.me/stickershop/author/6869237/ko';

const sticker = (id, who, count, ja, ko, more = {}) => ({ id, img: id, shop: 'stickershop', who, count, ja, ko, ...more });
const emoji = (id, who, count, ja, ko) => ({ id, img: id.slice(-8), shop: 'emojishop', who, count, ja, ko });

export const LINE_GROUPS = [
  {
    key: 'ko', title: '한국판', lead: '글자가 한국어예요.', locale: 'ko',
    packs: [
      sticker('38440310', '쉼이', 40, null, '쉼표 쉼이의 잠깐 쉼'),
      sticker('38440510', '쉼이', 40, null, '쉼표 쉼이의 연말연시'),
      sticker('38440518', '쉼이', 40, null, '쉼표 쉼이의 가족 톡'),
      sticker('38440530', '쉼이', 40, null, '쉼표 쉼이의 맞장구'),
      sticker('38440537', '쉼이', 40, null, '쉼표 쉼이의 존댓말 인사'),
      sticker('38440592', '쉼이', 40, null, '쉼표 쉼이의 회사 톡'),
      sticker('38440594', '쉼이', 40, null, '쉼표 쉼이의 응원 톡'),
      sticker('38440609', '쉼이', 40, null, '쉼표 쉼이의 밥 톡'),
      sticker('38842404', '몽글토끼', 16, null, '몽글토끼가 움직여요', { move: true }),
      sticker('38737152', '몽글토끼', 32, null, '몽글토끼 32개 모음'),
      sticker('38737178', '모찌냥', 32, null, '모찌냥 32개 모음'),
      sticker('38737163', '마루시바', 32, null, '마루시바 32개 모음'),
    ],
  },
  {
    key: 'ja', title: '일본판', lead: '글자가 일본어예요. 우리말 이름은 뜻을 옮긴 거예요.', locale: 'ja',
    packs: [
      sticker('38396236', '쉼이', 40, 'ひと休みコンマちゃん', '잠깐 쉬는 쉼이'),
      sticker('38410378', '쉼이', 40, '年末年始のコンマちゃん', '쉼이의 연말연시'),
      sticker('38426624', '쉼이', 40, '家族連絡コンマちゃん', '쉼이의 가족 연락'),
      sticker('38411916', '쉼이', 40, '相づちのコンマちゃん', '쉼이의 맞장구'),
      sticker('38411908', '쉼이', 40, '敬語のコンマちゃん', '쉼이의 존댓말'),
      sticker('38440618', '쉼이', 40, 'お仕事コンマちゃん', '쉼이의 회사 일'),
      sticker('38440474', '쉼이', 40, '推し活コンマちゃん', '쉼이의 최애 응원'),
      sticker('38440428', '쉼이', 40, 'ごはんのコンマちゃん', '쉼이의 밥 이야기'),
      sticker('38842413', '몽글토끼', 16, 'ふわうさ うごく毎日', '몽글토끼의 움직이는 하루하루', { move: true }),
      sticker('38737200', '몽글토끼', 32, 'ふわうさ 32個まとめ', '몽글토끼 서른두 개 모음'),
      sticker('38737180', '모찌냥', 32, 'もちねこ 32個まとめ', '모찌냥 서른두 개 모음'),
      sticker('38737170', '마루시바', 32, 'まるしば 32個まとめ', '마루시바 서른두 개 모음'),
    ],
  },
  {
    key: 'emoji', title: '이모지', lead: '글자가 없는 작은 그림이라 어느 나라 말에도 써요.', locale: 'ja',
    packs: [
      emoji('6b10d93a547d7a2c8eca441c', '쉼이', 16, 'コンマちゃん日常絵文字', '쉼이의 일상 이모지'),
      emoji('6b10dff0b3dfb500341a8889', '쉼이', 32, 'コンマちゃんの一日絵文字', '쉼이의 하루 이모지'),
    ],
  },
];

export const linePacks = LINE_GROUPS.flatMap((g) => g.packs.map((p) => ({ ...p, group: g.key, href: `https://store.line.me/${p.shop}/product/${p.id}/${g.locale}` })));
export const lineTotals = { packs: linePacks.length, pictures: linePacks.reduce((sum, p) => sum + p.count, 0) };
// 「움직이는 스티커 16개」·「스티커 40개」·「이모지 32개」
export const packKind = (p) => `${p.shop === 'emojishop' ? '이모지' : p.move ? '움직이는 스티커' : '스티커'} ${p.count}개`;
// 네 캐릭터 얼굴(홈 칸과 목록 쪽 머리 그림).
export const LINE_FACES = [{ who: '쉼이', img: '38440530' }, { who: '몽글토끼', img: '38737152' }, { who: '모찌냥', img: '38737178' }, { who: '마루시바', img: '38737163' }];
