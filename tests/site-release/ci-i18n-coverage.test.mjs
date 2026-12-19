// T-261220-035: 배포(scripts/site-release/deploy.sh)는 verify:i18n-coverage 에서 멈추는데
// 머지 전 CI 는 그 검사를 돌리지 않아, 영어가 빠진 한글 문구가 main 에 들어간 뒤에야 배포가 실패했다.
// 이 시험은 CI 가 빌드 뒤에 영어 문구 검사를 돌리는지 고정한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../../.github/workflows/site-release.yml', import.meta.url), 'utf8');
const check = /^npm run verify:i18n-coverage(?:\s|&&|$)|&&\s*npm run verify:i18n-coverage(?:\s|&&|$)/;

// 주석을 뺀 각 step 의 run 명령을 순서대로 모은다(한 줄 run 만 쓰는 이 워크플로 모양 기준).
function runSteps(text) {
  const runs = [];
  for (const source of text.split(/\r?\n/)) {
    const code = source.replace(/(?:^|[ \t]+)#.*$/, '').trimEnd();
    const m = /^\s*(?:-\s+)?run:\s*(.+)$/.exec(code);
    if (m) runs.push(m[1].trim());
  }
  return runs;
}

function checkSiteRelease(text) {
  assert.match(text, /^\s{2}pull_request:/m, 'site-release must run on pull_request');
  const runs = runSteps(text);
  const build = runs.findIndex((r) => /^npm run build(?:\s|$)/.test(r));
  assert.ok(build !== -1, 'site-release must build the site');
  const i18n = runs.findIndex((r) => check.test(r));
  assert.ok(i18n !== -1, 'site-release must run npm run verify:i18n-coverage');
  assert.ok(i18n > build, 'verify:i18n-coverage must run after npm run build (it reads dist)');
}

test('real site-release workflow runs the English coverage check after the build', () => {
  checkSiteRelease(workflow);
});

test('rejects a workflow without the English coverage step', () => {
  const changed = workflow.split(/\r?\n/).filter((l) => !/verify:i18n-coverage/.test(l)).join('\n');
  assert.throws(() => checkSiteRelease(changed), /must run npm run verify:i18n-coverage/);
});

test('rejects the step left only in a comment', () => {
  const changed = workflow.replace(/^(\s*)- run: npm run verify:i18n-coverage/m, '$1# - run: npm run verify:i18n-coverage');
  assert.notEqual(changed, workflow);
  assert.throws(() => checkSiteRelease(changed), /must run npm run verify:i18n-coverage/);
});

test('rejects the step placed before the build', () => {
  const lines = workflow.split(/\r?\n/).filter((l) => !/^\s*- run: npm run verify:i18n-coverage/.test(l));
  const at = lines.findIndex((l) => /^\s*- run: npm ci/.test(l));
  lines.splice(at + 1, 0, '      - run: npm run verify:i18n-coverage');
  assert.throws(() => checkSiteRelease(lines.join('\n')), /must run after npm run build/);
});

test('accepts the check chained after another verify command', () => {
  const changed = workflow
    .split(/\r?\n/).filter((l) => !/^\s*- run: npm run verify:i18n-coverage/.test(l)).join('\n')
    .replace('npm run verify:tone-pairs', 'npm run verify:tone-pairs && npm run verify:i18n-coverage');
  checkSiteRelease(changed);
});
