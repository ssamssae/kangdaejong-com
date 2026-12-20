// 먹을 곳 목록 거르기 — 화면이 쓰는 순수 함수(테스트가 바로 부른다). 자료는 content/food.json 하나다.
export type FoodItem = { name: string; category: string; type: string; address: string };
export type FoodCategory = "전체" | "일반음식점" | "휴게음식점";
export const FOOD_CATEGORIES: readonly FoodCategory[] = ["전체", "일반음식점", "휴게음식점"];

// 한 번에 그리는 가게 수. 「더 보기」를 누를 때마다 이만큼 더 그린다(T-261207-082).
export const FOOD_PAGE_SIZE = 30;
export const FOOD_MORE_LABEL = "더 보기";
export const FOOD_EMPTY_NOTE = "찾는 가게가 없어요. 다른 말로 찾아보세요.";

// 한글이 하나도 없는 가게 이름(인허가 자료 그대로) 옆에 붙이는 한글. 로마자 표기를 되읽을 수 있는 것만 적는다
// (Mallijae = 만리재, Manri = 만리 — 둘 다 만리재로에 있다). 읽기를 모르는 이름은 업종을 붙인다. 지어낸 한글 이름은 넣지 않는다.
const KOREAN_READING: Readonly<Record<string, string>> = {
  "Mallijae Bistro": "만리재 비스트로",
  "Manri 199": "만리 199",
};
const HANGUL = /[가-힣]/;

// 화면에 보이는 가게 이름. 한글이 있으면 그대로, 없으면 「이름(한글 읽기)」, 읽기를 모르면 「이름(업종)」.
export function foodDisplayName(it: FoodItem): string {
  if (HANGUL.test(it.name)) return it.name;
  return `${it.name}(${KOREAN_READING[it.name] ?? (it.type || it.category)})`;
}

// 가나다순 열쇠 — 이름 앞의 법인 표기((주)·㈜·주식회사)를 떼고 견준다. 화면의 이름은 인허가 자료 그대로 둔다.
const CORP_PREFIX = /^\s*(?:\(주\)|㈜|주식회사)\s*/;
export const foodSortKey = (name: string): string => name.replace(CORP_PREFIX, "");

// 법인 표기를 뗀 이름의 글자 순서(자료 파일과 같은 견줌)로 늘어놓는다. 같은 열쇠는 자료 순서를 지킨다.
export function sortFood(items: readonly FoodItem[]): FoodItem[] {
  return items
    .map((it) => ({ it, key: foodSortKey(it.name) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(({ it }) => it);
}

export function filterFood(items: readonly FoodItem[], category: FoodCategory, query: string): FoodItem[] {
  const q = query.trim().replace(/\s+/g, "").toLowerCase();
  return items.filter((it) => {
    if (category !== "전체" && it.category !== category) return false;
    if (q === "") return true;
    return `${foodDisplayName(it)}${it.type}${it.address}`.replace(/\s+/g, "").toLowerCase().includes(q);
  });
}

// 거른 결과 가운데 지금 그릴 몫. pages 는 1부터(처음 30곳), 「더 보기」를 누를 때마다 1씩 는다.
export function pageFood(items: readonly FoodItem[], pages: number): { visible: FoodItem[]; hasMore: boolean } {
  const end = Math.max(1, Math.floor(pages)) * FOOD_PAGE_SIZE;
  return { visible: items.slice(0, end), hasMore: items.length > end };
}
