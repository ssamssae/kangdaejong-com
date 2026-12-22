// T-261222-102: 회사 건물 쪽(public/building/index.html)이 읽는 제품 목록. 정본(catalog.json)에서 빌드 때 만든다.
//   예전에는 12/20 목록과 그림이 그 쪽 안에 박혀 있어 테란이 빠지고 숫자가 달랐다.
import { groups, groupItems, publicHref, statusLabel } from '../../lib/catalog.mjs';

const live = new Map();
for (const group of groups()) {
  if (group.key === 'retired') continue;
  for (const p of group.items) {
    if (!live.has(p.id)) live.set(p.id, { n: p.name, d: p.oneLine, p: [statusLabel(p) === '준비 중' ? '준비 중' : '', p.price].filter(Boolean).join(' · '), u: publicHref(p), g: [], i: (p.icon2x || p.icon || '').replace('https://kangdaejong.com', '') });
    live.get(p.id).g.push(group.key);
  }
}
const retired = groupItems('retired').map((p) => ({ n: p.name, m: p.retiredAt, r: p.retiredReason }));
const asOf = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());

export const GET = () => new Response(JSON.stringify({ asOf, live: [...live.values()], retired }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
