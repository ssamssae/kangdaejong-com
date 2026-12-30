import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/pages/organization.astro", import.meta.url), "utf8");
const footer = readFileSync(new URL("../public/mb-components.js", import.meta.url), "utf8").split("class MbFooter")[1] || "";
const checks = [
  ["owner and contact remain explicit", source.includes('representative: "강대종"') && source.includes('minusbetastudio@gmail.com')],
  ["verified business facts remain", ['2026년 5월 4일', '878-21-02478', '2026-서울마포-1177'].every(value => source.includes(value))],
  ["current work is described without a coming-soon placeholder", source.includes('작은 도구를 만들어 운영하고 있어요') && !/새로운 서비스를 준비하고 있(습니다|어요)/.test(source)],
  // T-261208-062 U4: 꼬리말 첫 열 맨 위 = 「전체 제품」(/products/) — 옛 홈 #projects 자리를 잇는다.
  ["projects remain reachable from the footer", source.includes('<mb-footer tone="studio"') && footer.includes('https://kangdaejong.com/products/')],
  // T-261229-040: 호칭은 한 사람에 하나. 볼칸 사장 · 아폴론 이사 · 아테나 반장 · 제우스 팀장(대종님 12/29). 직급을 겹쳐 붙이거나 직급 사다리를 되살리면 막는다.
  ["each person has exactly one title", source.includes('볼칸 사장') && [["아폴론", "이사"], ["아테나", "반장"], ["제우스", "팀장"]].every(([name, title]) => source.includes(`{ name: "${name}", title: "${title}"`)) && !/(전무|상무|차장|직급은|const ranks)/.test(source.replace(/^\/\/.*$/gm, ""))],
  ["internal operation identifiers stay off the visitor page", !/(헤르메스|LEGAL OWNER|r-owner-map)/.test(source)],
];

const failures = checks.filter(([, ok]) => !ok);
if (failures.length) {
  console.error("organization responsibility verification failed:");
  failures.forEach(([label]) => console.error(`- ${label}`));
  process.exit(1);
}
console.log("organization responsibility verification passed");
