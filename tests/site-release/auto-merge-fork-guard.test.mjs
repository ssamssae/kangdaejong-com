import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../../.github/workflows/auto-merge.yml', import.meta.url), 'utf8');
const guardedJobs = ['verify-shared-sources', 'auto-merge'];
const forkGuard = /(?<![\w.])github\.event\.pull_request\.head\.repo\.full_name\s*==\s*github\.repository(?![\w.])/;

function workflowLines(text) {
  return text.split(/\r?\n/).flatMap((source, index) => {
    const code = source.replace(/(?:^|[ \t]+)#.*$/, '').trimEnd();
    return code ? [{ code, index }] : [];
  });
}

// Read the workflow's block mappings by indentation, not arbitrary YAML.
function field(lines, indent, key) {
  const prefix = `${' '.repeat(indent)}${key}:`;
  const start = lines.findIndex(({ code }) => code === prefix || code.startsWith(`${prefix} `));
  if (start === -1) return { value: '', body: [] };

  const line = lines[start];
  const body = [];
  for (const child of lines.slice(start + 1)) {
    if (child.code.search(/\S/) <= indent) break;
    body.push(child);
  }
  return { line, value: line.code.slice(prefix.length).trim(), body };
}

function jobCondition(jobs, name) {
  const job = field(jobs, 2, name).body;
  return field(job, 4, 'if');
}

function checkAutoMerge(text) {
  const lines = workflowLines(text);
  const events = field(lines, 0, 'on').body.flatMap(({ code }) => {
    const event = /^ {2}([a-z_]+):(?:\s|$)/.exec(code);
    return event ? [event[1]] : [];
  });
  assert.deepEqual(events, ['pull_request_target'], 'top-level on must select only pull_request_target');

  const jobs = field(lines, 0, 'jobs').body;
  for (const name of guardedJobs) {
    const { value, body } = jobCondition(jobs, name);
    const expression = /^[>|][+-]?$/.test(value)
      ? body.map(({ code }) => code.trim()).join(' ')
      : value;
    assert.match(expression.replace(/'(?:[^']|'')*'/g, ''), forkGuard, `${name}: job if must contain the same-repository guard`);
  }
}

function withoutGuard(name, comment = false) {
  const jobs = field(workflowLines(workflow), 0, 'jobs').body;
  const { line, body } = jobCondition(jobs, name);
  const guardLine = [line, ...body].find(entry => entry && forkGuard.test(entry.code));
  // An already-missing guard is reported by the real-file test.
  if (!guardLine) return workflow;

  const { code, index } = guardLine;
  const guard = code.match(forkGuard)[0];
  const rest = code.replace(forkGuard, '').replace(/^(\s*(?:if:\s*)?)&&\s*/, '$1').trimEnd();
  const lines = workflow.split(/\r?\n/);
  if (comment) {
    const prefix = rest || ' '.repeat(code.search(/\S/));
    lines[index] = `${prefix} # ${guard}`;
  } else if (rest) {
    lines[index] = rest;
  } else {
    lines.splice(index, 1);
  }
  return lines.join('\n');
}

test('real auto-merge workflow selects pull_request_target and guards both jobs', () => {
  checkAutoMerge(workflow);
});

for (const name of guardedJobs) {
  test(`rejects a missing fork guard in ${name} even when the other job has it`, () => {
    assert.throws(() => checkAutoMerge(withoutGuard(name)), { message: `${name}: job if must contain the same-repository guard` });
  });
}

test('rejects pull_request as the top-level event', () => {
  const changed = workflow.replace(/^ {2}pull_request_target:/m, '  pull_request:');
  assert.throws(() => checkAutoMerge(changed), /top-level on must select only pull_request_target/);
});

test('rejects a fork guard left only in a comment', () => {
  assert.throws(() => checkAutoMerge(withoutGuard('verify-shared-sources', true)), /verify-shared-sources: job if/);
});

test('accepts a one-line job if but ignores a trailing comment and a step if', () => {
  const guard = 'github.event.pull_request.head.repo.full_name == github.repository';
  const source = `on:
  pull_request_target:
jobs:
  verify-shared-sources:
    if: \${{ ${guard} }}
  auto-merge:
    if: ${guard}
    steps:
      - name: A step with its own if
        if: ${guard}
`;
  checkAutoMerge(source);
  const changed = source.replace(`  auto-merge:\n    if: ${guard}`, `  auto-merge:\n    if: always() # ${guard}`);
  assert.throws(() => checkAutoMerge(changed), /auto-merge: job if/);
});
