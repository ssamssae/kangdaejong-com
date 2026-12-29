import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/pages/organization.astro", import.meta.url), "utf8");
const building = readFileSync(new URL("../public/building/index.html", import.meta.url), "utf8");
const footer = readFileSync(new URL("../public/mb-components.js", import.meta.url), "utf8").split("class MbFooter")[1] || "";
const checks = [
  ["owner and contact remain explicit", source.includes('representative: "강대종"') && source.includes('minusbetastudio@gmail.com')],
  ["verified business facts remain", ['2026년 5월 4일', '878-21-02478', '2026-서울마포-1177'].every(value => source.includes(value))],
  ["current work is described without a coming-soon placeholder", source.includes('작은 도구를 만들어 운영하고 있어요') && !/새로운 서비스를 준비하고 있(습니다|어요)/.test(source)],
  // T-261208-062 U4: 꼬리말 첫 열 맨 위 = 「전체 제품」(/products/) — 옛 홈 #projects 자리를 잇는다.
  ["projects remain reachable from the footer", source.includes('<mb-footer tone="studio"') && footer.includes('https://kangdaejong.com/products/')],
  // T-261208-058: 대종님이 사장 임명(직책·직급)을 조직도에 그려 공개하라고 해서 노드 이름(볼칸·아테나 등)은 허용한다. 내부 운영 식별자만 막는다.
  ["appointed titles and the full rank ladder are published", ['대표이사', '사장(운영 총괄) · 전무', '전략기획실장 · 이사', '팀장 · 차장'].every(value => source.includes(value)) && /const ranks = \["인턴", "사원", "대리", "과장", "차장", "부장", "이사", "상무", "전무", "대표이사"\]/.test(source)],
  // T-261229-038: 아테나 호칭은 조직도·건물 쪽 모두 「반장」 하나다.
  ["Athena carries the single title 반장", /title: "반장", name: "아테나 클로드"/.test(source) && building.includes("'아테나 클로드','반장',") && !/품질검수실장/.test(source + building)],
  ["internal operation identifiers stay off the visitor page", !/(헤르메스|LEGAL OWNER|r-owner-map)/.test(source)],
];

const failures = checks.filter(([, ok]) => !ok);
if (failures.length) {
  console.error("organization responsibility verification failed:");
  failures.forEach(([label]) => console.error(`- ${label}`));
  process.exit(1);
}
console.log("organization responsibility verification passed");
