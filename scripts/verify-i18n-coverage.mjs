// T-261213-065 · 영어로 볼 때 한글이 남는 쪽을 배포 전에 막는다.
// 대종님 12/13 「en 눌러도 다른 주소 클릭하면 한국어로 다시 돌아감」·「비트코인으로 응원하기 영어로 안바뀜」.
// 빌드된 dist 의 모든 쪽을 읽어 ① 공용 머리말이 있으면 KO·EN 단추(lang-toggle)가 있는지,
// ② 화면 글·속성(aria-label 등)·탭 제목에 나오는 한글이 영어 사전에 다 있는지 본다. 하나라도 빠지면 실패(종료 코드 1).
// 머리말·꼬리말(shadow DOM, public/mb-components.js)과 스크립트가 나중에 쓰는 글은 여기서 못 본다 — 브라우저 확인 몫.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';

const dist = process.argv[2] || 'dist';
const load = (file) => JSON.parse(fs.readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const siteDict = load('i18n-en.json');
const proteinDict = load('i18n-protein-en.json');
const HANGUL = /[가-힣]/;
const ATTRS = ['aria-label', 'alt', 'title', 'label', 'data-quote', 'data-scene', 'placeholder']; // lang-toggle-core.js 와 같은 목록
const SKIP = new Set(['script', 'style', 'noscript', 'template']);
const KO_DATE = /^(\d{4})년 (\d{1,2})월 (\d{1,2})일$/; // lang-toggle-core.js 날짜 변환과 같은 모양
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const EMAIL_SPLIT = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const norm = (text) => text.replace(/\s+/g, ' ').trim();
const textOf = (node) => (node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textOf).join(''));

const files = [];
(function walkDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDir(full);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
})(dist);

const problems = [];
let checked = 0;
for (const file of files) {
  const pagePath = '/' + path.relative(dist, file).split(path.sep).join('/').replace(/index\.html$/, '');
  const doc = parse(fs.readFileSync(file, 'utf8'));
  let header = null;
  (function find(node) {
    if (!header && node.tagName === 'mb-header') header = node;
    for (const child of node.childNodes || []) find(child);
  })(doc);
  if (!header) continue; // 공용 머리말이 없는 단독 쪽(로고·사진 등)은 대상 아님
  checked += 1;
  if (!header.attrs.some((attr) => attr.name === 'lang-toggle')) {
    problems.push(`${pagePath}: 머리말에 KO·EN 단추(lang-toggle)가 없음`);
    continue;
  }
  const dict = pagePath === '/protein/' ? proteinDict : siteDict;
  const has = (text) => Object.prototype.hasOwnProperty.call(dict, text) || KO_DATE.test(text);
  const missing = new Set();
  const checkOne = (text, where) => {
    if (text && HANGUL.test(text) && !has(text)) missing.add(`${where}「${text.slice(0, 60)}」`);
  };
  const check = (raw, where) => {
    const text = norm(raw);
    checkOne(text, where);
    // T-261213-065: 실제 사이트는 Cloudflare 가 글 속 메일 주소를 링크로 바꿔 글을 둘로 쪼갠다(email obfuscation).
    //   쪼개진 앞뒤 조각도 사전에 있어야 영어로 바뀐다 — 실사이트 확인에서 개인정보 쪽 3곳이 「- 연락처:」로 남았다.
    if (!where && EMAIL.test(text)) for (const piece of text.split(EMAIL_SPLIT)) checkOne(norm(piece), '메일 주소 앞뒤 조각 ');
  };
  const generated = pagePath.startsWith('/apps/'); // 앱 안내 쪽은 제목·설명을 앱 이름으로 만든다(apps/[app]/index.astro)
  const own = (key) => typeof dict[key] === 'string' && (dict.__title_path == null || dict.__title_path === pagePath);
  (function walk(node, skip) {
    if (node.nodeName === '#text') {
      if (!skip) check(node.value, '');
      return;
    }
    if (node.tagName === 'title') {
      const title = norm(textOf(node));
      const ok = generated || own('__title') || has(title) || title.split(' — ').every((part) => has(part) || !HANGUL.test(part));
      if (!ok) missing.add(`탭 제목「${title.slice(0, 60)}」`);
      return;
    }
    if (node.tagName === 'meta' && node.attrs.some((attr) => attr.name === 'name' && attr.value === 'description')) {
      const content = node.attrs.find((attr) => attr.name === 'content');
      if (content && !generated && !own('__description')) check(content.value, '설명 ');
    }
    const skipHere = skip || SKIP.has(node.tagName) || (node.attrs || []).some((attr) => attr.name === 'data-i18n-skip');
    for (const attr of node.attrs || []) if (!skipHere && ATTRS.includes(attr.name)) check(attr.value, `[${attr.name}] `);
    for (const child of node.childNodes || []) walk(child, skipHere);
    if (node.content) walk(node.content, skipHere);
  })(doc, false);
  if (missing.size) problems.push(`${pagePath}: 영어 사전에 없는 한글 ${missing.size}개 — ${[...missing].slice(0, 5).join(' · ')}`);
}

if (problems.length) {
  console.error(`verify-i18n-coverage: 실패 — ${problems.length}쪽\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`verify-i18n-coverage: 통과 — 머리말 있는 ${checked}쪽 모두 KO·EN 단추와 영어 사전이 있어요`);
