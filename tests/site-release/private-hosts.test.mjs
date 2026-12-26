import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

// 집 안에서만 쓰는 주소는 공개 명단(public/brand/sites.json)에 적지 않는다. 배포하는 컴퓨터의 개인 파일에 이유와 함께 적는다.
const run=(list,hosts)=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'private-hosts-')),file=path.join(dir,'private-hosts.json');
  if(list!==null)fs.writeFileSync(file,typeof list==='string'?list:JSON.stringify(list));
  const code=`import sys,json;sys.path.insert(0,'scripts/site-release');import discover;print(json.dumps(discover.drop_private(json.loads(sys.argv[1]),sys.argv[2])))`;
  const targets=hosts.map(h=>({url:`https://${h}/`,source:'cloudflare-dns'}));
  return spawnSync('python3',['-B','-c',code,JSON.stringify(targets),file],{encoding:'utf8'});
};
const urls=r=>JSON.parse(r.stdout.trim().split('\n').pop()).map(t=>t.url);

test('a private host with a reason is left out and its name is not printed', () => {
  const r=run({'cam.kangdaejong.com':'집에서만 쓰는 주소'},['cam.kangdaejong.com','work.kangdaejong.com']);
  assert.equal(r.status,0,r.stderr);
  assert.deepEqual(urls(r),['https://work.kangdaejong.com/']);
  assert.match(r.stderr,/1 private/);
  assert.doesNotMatch(r.stderr,/cam\./);
});
test('without the file every host is still checked', () => {
  assert.deepEqual(urls(run(null,['cam.kangdaejong.com'])),['https://cam.kangdaejong.com/']);
});
test('only the exact host is left out', () => {
  assert.deepEqual(urls(run({'cam.kangdaejong.com':'이유'},['cam2.kangdaejong.com','a.cam.kangdaejong.com'])),['https://cam2.kangdaejong.com/','https://a.cam.kangdaejong.com/']);
});
test('a missing reason or a broken file stops the release', () => {
  assert.notEqual(run({'cam.kangdaejong.com':' '},['cam.kangdaejong.com']).status,0);
  assert.notEqual(run('{',['cam.kangdaejong.com']).status,0);
});
