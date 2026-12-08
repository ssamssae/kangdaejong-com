import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// T-261208-094: 글자 링크 hover 밑줄·움직임 줄이기 단추 축소 해제·공용 단추 hover 색 그대로(대종님 10/24 규칙)를
// 배포 전 시험 묶음에서 매번 다시 확인한다. 검사 본문은 scripts/verify-link-hover-261208-094.mjs 하나에 둔다.
const root=fileURLToPath(new URL('../../',import.meta.url));

test('link hover underline, reduced-motion button press and unchanged button hover colour',()=>{
  const run=spawnSync(process.execPath,['scripts/verify-link-hover-261208-094.mjs'],{cwd:root,encoding:'utf8'});
  assert.equal(run.status,0,`${run.stdout}${run.stderr}`);
  assert.match(run.stdout,/link-hover check passed/);
});
