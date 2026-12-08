// 회사 홈 글자 링크 hover 밑줄과, 움직임 줄이기에서 공용 단추 눌림 축소가 풀리는지 확인한다.
// 공용 단추 hover 색 줄은 그대로여야 한다.
import { readFileSync } from 'node:fs';

const errors = [];

function mediaBodies(css, cond) {
  const bodies = [];
  const re = /@media\s*\(([^)]*)\)\s*\{/g;
  let match;
  while ((match = re.exec(css))) {
    if (!cond.test(match[1])) continue;
    let depth = 1;
    let i = match.index + match[0].length;
    const start = i;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') depth -= 1;
      i += 1;
    }
    bodies.push(css.slice(start, i - 1));
  }
  return bodies;
}

function rules(body) {
  return body.split('}').map((chunk) => {
    const cut = chunk.indexOf('{');
    if (cut < 0) return null;
    return { selector: chunk.slice(0, cut), decl: chunk.slice(cut + 1) };
  }).filter(Boolean);
}

const company = readFileSync('src/styles/company.css', 'utf8');
const home = readFileSync('src/styles/home-simple.css', 'utf8');
const tokens = readFileSync('public/brand/current/tokens.css', 'utf8');

const linkSelectors = [
  '.simple-home .p-actions a:not(.mb-btn):hover',
  '.simple-home .p-more:not(.mb-btn):hover',
  '.simple-home .stats-foot a:not(.mb-btn):hover',
  '.simple-home .support-body a:not(.mb-btn):hover',
  '.simple-home .service-sublinks a:not(.mb-btn):hover',
];

const hoverBodies = [
  ...mediaBodies(company, /hover\s*:\s*hover/),
  ...mediaBodies(home, /hover\s*:\s*hover/),
];

for (const selector of linkSelectors) {
  const body = hoverBodies.find((item) => item.includes(selector));
  if (!body) {
    errors.push(`① hover 밑줄 규칙 없음: ${selector}`);
    continue;
  }
  const rule = rules(body).find((item) => item.selector.includes(selector));
  if (!rule || !/text-decoration\s*:\s*underline/.test(rule.decl)) {
    errors.push(`① 밑줄 선언 없음: ${selector}`);
  } else if (/(^|[^-])color\s*:/.test(rule.decl)) {
    errors.push(`① hover 에서 색을 바꿈: ${selector}`);
  }
}

for (const body of hoverBodies) {
  for (const rule of rules(body)) {
    if (!/text-decoration\s*:\s*underline/.test(rule.decl)) continue;
    for (const one of rule.selector.split(',')) {
      if (!/:not\(\s*\.mb-btn\s*\)/.test(one)) {
        errors.push(`① 단추(.mb-btn)가 hover 밑줄에서 빠지지 않음: ${one.trim()}`);
      }
    }
  }
}

const reduceBodies = mediaBodies(tokens, /prefers-reduced-motion\s*:\s*reduce/);
const reduce = reduceBodies.join('\n');
if (!reduce) {
  errors.push('② prefers-reduced-motion: reduce 블록 없음');
} else {
  const btnRules = rules(reduce).filter((rule) => /(^|,)\s*\.mb-btn(?![\w-])/.test(rule.selector));
  const transitionOff = btnRules.some((rule) => /(^|,)\s*\.mb-btn\s*$/.test(rule.selector.trim()) && /transition\s*:\s*none/.test(rule.decl));
  const transformOff = btnRules.some((rule) => /\.mb-btn:active\b/.test(rule.selector) && /transform\s*:\s*none/.test(rule.decl));
  if (!transitionOff) errors.push('② reduced-motion 블록에 .mb-btn transition 풀기 없음');
  if (!transformOff) errors.push('② reduced-motion 블록에 .mb-btn:active transform 풀기 없음');
}

const expectedHoverLines = [
  '/* 첫이름처럼 올려도 색은 그대로이고, 누르는 동안만 눌린 파랑으로 바뀐다. */',
  '.mb-btn.mb-btn--primary, .mb-btn.mb-btn--primary:hover, .mb-btn.mb-btn--primary:focus-visible { background: var(--cta-bg); color: var(--cta-fg); }',
  '.mb-btn.mb-btn--primary:active { background: var(--accent-hover); }',
  '.mb-btn.mb-btn--secondary, .mb-btn.mb-btn--secondary:hover, .mb-btn.mb-btn--secondary:focus-visible { background: var(--bg-elev); color: var(--fg); }',
];
const tokenLines = tokens.split(/\r?\n/);
expectedHoverLines.forEach((line, index) => {
  const actual = tokenLines[175 + index];
  if (actual !== line) {
    errors.push(`③ 단추 hover 줄 ${176 + index} 이 바뀜: ${actual ?? '(없음)'}`);
  }
});

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`link-hover check failed: ${errors.length}`);
  process.exit(1);
}

console.log(`link-hover check passed: ${linkSelectors.length} text links underline on (hover: hover); .mb-btn press scale clears under reduced motion; button hover color lines 176-179 unchanged`);
