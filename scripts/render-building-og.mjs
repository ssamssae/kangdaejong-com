// 회사 건물 링크 미리보기(1200×630). 쪽은 그대로 두고, 찍을 때만 메뉴·제목·움직임을 숨긴다.
// 지문은 방 목록·얼굴·건물 꾸밈·간판 글꼴·본문 font 값·글꼴 주소만 센다. 제품 목록과 아래쪽 글은 넣지 않는다.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGE = 'public/building/index.html';
const PNG = 'public/building/og.png';
const STAMP = 'scripts/building-og.stamp';
const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net']);
const BUILDING_COLORS = ['--sky1', '--sky2', '--skyink', '--brick', '--brick2', '--sun', '--far', '--near'];

const CAPTURE_CSS = `
html,body{margin:0!important;width:1200px!important;height:630px!important;overflow:hidden!important;background:#6fc3cd!important}
#hills,nav,.txt,.street,main,footer,#who{display:none!important}
#top{height:630px!important;min-height:0!important;margin:0!important;padding:0!important;overflow:hidden!important;background:linear-gradient(var(--sky1),var(--sky2))!important}
#top>.in{max-width:none!important;width:auto!important;margin:0!important;padding:40px 130px 0!important}
.hero{display:block!important;grid-template-columns:none!important;gap:0!important;padding:0!important;margin:0!important}
.bld{width:100%!important;margin:0!important}
.wall{grid-template-columns:repeat(4,minmax(0,1fr))!important}
.wall button.half{grid-column:span 2!important}
.wall button.wide.dev{grid-column:span 3!important}
.wall button[aria-pressed=true]{outline:none!important}
.sign{font-size:46px!important;padding:13px 32px 11px!important}
.wall button span{font-size:22px!important}
.bob,.bob *{animation:none!important}
*,*::before,*::after{animation:none!important;transition:none!important}
`;

function part(html, start, end, label) {
  const from = html.indexOf(start);
  if (from < 0) throw new Error(`건물 그림 부분을 찾지 못했어요: ${label}`);
  const to = html.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`건물 그림 부분을 닫지 못했어요: ${label}`);
  return html.slice(from, to);
}

function rule(html, start, label) {
  const from = html.indexOf(start);
  if (from < 0) throw new Error(`건물 그림 부분을 찾지 못했어요: ${label}`);
  const to = html.indexOf('}', from);
  if (to < 0) throw new Error(`건물 그림 부분을 닫지 못했어요: ${label}`);
  return html.slice(from, to + 1);
}

function buildingColors(html) {
  const root = rule(html, ':root{', '색');
  return BUILDING_COLORS.map((name) => {
    const found = root.match(new RegExp(`${name}:([^;}]+)`));
    if (!found) throw new Error(`건물 그림 색을 찾지 못했어요: ${name}`);
    return `${name}:${found[1].trim()}`;
  }).join(';');
}

function cssDecl(block, prop, label) {
  const found = block.match(new RegExp(`(?:^|[{;])${prop}\\s*:\\s*([^;}]+)`));
  if (!found) throw new Error(`건물 그림 글꼴을 찾지 못했어요: ${label}`);
  return found[1].trim();
}

// 간판 줄(h1,h2,.sign,.n)의 font-family·font-weight·line-height 만. 그 줄의 margin 은 넣지 않는다.
function signFont(html) {
  const block = rule(html, 'h1,h2,.sign,.n{', '간판 글꼴');
  return [
    `font-family:${cssDecl(block, 'font-family', '간판 font-family')}`,
    `font-weight:${cssDecl(block, 'font-weight', '간판 font-weight')}`,
    `line-height:${cssDecl(block, 'line-height', '간판 line-height')}`,
  ].join(';');
}

// body 줄 전체가 아니라 font 값만. font-family 같은 다른 속성은 이 정규식에 안 걸린다.
function bodyFont(html) {
  const block = rule(html, 'body{', '본문 글꼴');
  return cssDecl(block, 'font', '본문 font');
}

function fontStylesheets(html) {
  const hosts = ['fonts.googleapis.com', 'cdn.jsdelivr.net'];
  return hosts.map((host) => {
    const re = new RegExp(`<link\\b[^>]*href=["'](https://${host.replaceAll('.', '\\.')}[^"']*)["']`, 'i');
    const found = html.match(re);
    if (!found) throw new Error(`건물 그림 글꼴 주소를 찾지 못했어요: ${host}`);
    return found[1];
  }).join('\n');
}

// 굽는 스크립트와 시험이 같이 쓴다. 제품 목록(const G= 이후)과 아래쪽 글은 범위 밖이다.
export function buildingPictureParts(html) {
  if (typeof html !== 'string') throw new Error('건물 쪽이 아닙니다.');
  return [
    ['색', buildingColors(html)],
    ['하늘', rule(html, '#top{', '하늘')],
    ['언덕', rule(html, '#hills{', '언덕')],
    ['간판', part(html, '<div class="sign">', '</div>', '간판') + '</div>'],
    ['건물꾸밈', part(html, '.bld{align-self:end}', '@media(min-width:1040px)', '건물 꾸밈')],
    ['얼굴', part(html, 'const eyes=', 'const desk=', '얼굴')],
    ['가구', part(html, 'const desk=', 'const ROOM=', '가구')],
    ['방목록', part(html, 'const ROOM=', 'const show=', '방 목록')],
    ['방붙이기', part(html, "$('#wall').innerHTML=", 'const G=', '방 붙이기')],
    ['간판글꼴', signFont(html)],
    ['본문글꼴', bodyFont(html)],
    ['글꼴주소', fontStylesheets(html)],
  ].map(([name, text]) => `${name}\n${text.trim()}`).join('\n');
}

export function buildingOgStamp(html) {
  return createHash('sha256').update(buildingPictureParts(html)).digest('hex');
}

export function assertBuildingOgFresh(html, stamp) {
  const actual = buildingOgStamp(html);
  const expected = String(stamp).trim();
  if (actual !== expected) {
    throw new Error('건물 그림 지문이 쪽과 다릅니다. node scripts/render-building-og.mjs 를 돌리세요');
  }
}

function pngSize(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(sig) || buf.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('구운 파일이 PNG 가 아닙니다.');
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function allowed(url) {
  let parsed;
  try { parsed = new URL(url); } catch { return false; }
  if (parsed.protocol === 'http:' && (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')) return true;
  return parsed.protocol === 'https:' && FONT_HOSTS.has(parsed.hostname);
}

function contentType(file) {
  const ext = path.extname(file);
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.woff2': 'font/woff2',
  };
  return types[ext] || 'application/octet-stream';
}

function startServer(root) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let name = decodeURIComponent(url.pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.normalize(path.join(base, name));
    if (!file.startsWith(base + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'content-type': contentType(file), 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function closeServer(server) {
  return new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
}

async function assertFonts(page, blocked) {
  const report = await page.evaluate(async () => {
    const sample = '마이너스베타스튜디오 대표실 사장실 전략기획실 품질검수실 개발팀 인턴실';
    async function tryLoad(spec) {
      try {
        await document.fonts.load(spec, sample);
        return true;
      } catch {
        return false;
      }
    }
    const doLoad = await tryLoad('400 30px "Do Hyeon"');
    const preBold = await tryLoad('700 14px Pretendard');
    const preReg = await tryLoad('400 16px Pretendard');
    try { await document.fonts.ready; } catch { /* 실패한 글꼴은 아래에서 못 받은 것으로 친다 */ }
    const faces = [...document.fonts].map((face) => ({
      family: face.family.replace(/["']/g, ''),
      weight: String(face.weight),
      status: face.status,
    }));
    const loaded = (family) => faces.some((face) => face.family === family && face.status === 'loaded');
    const check = (spec) => {
      try { return document.fonts.check(spec, sample); } catch { return false; }
    };
    return {
      doHyeon: doLoad && loaded('Do Hyeon') && check('400 30px "Do Hyeon"'),
      pretendard: preBold && preReg && loaded('Pretendard') && check('700 14px Pretendard'),
      families: [...new Set(faces.filter((face) => face.status === 'loaded').map((face) => face.family))],
    };
  });
  if (report.doHyeon && report.pretendard) return report;
  const missing = [
    report.doHyeon ? '' : 'Do Hyeon(fonts.googleapis.com, fonts.gstatic.com)',
    report.pretendard ? '' : 'Pretendard(cdn.jsdelivr.net)',
  ].filter(Boolean).join(', ');
  const blockedText = blocked.length ? `\n막힌 주소:\n${[...new Set(blocked)].slice(0, 12).join('\n')}` : '';
  throw new Error(`글꼴을 받지 못해서 건물 그림을 굽지 않습니다. 못 받은 글꼴: ${missing}${blockedText}`);
}

async function measure(page) {
  return page.evaluate(() => {
    const vw = 1200;
    const vh = 630;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const fully = (r) => r.top >= -0.5 && r.left >= -0.5 && r.right <= vw + 0.5 && r.bottom <= vh + 0.5 && r.width > 1 && r.height > 1;
    const reasons = [];
    const sign = document.querySelector('.sign');
    const buttons = [...document.querySelectorAll('#wall button')];
    if (!sign) reasons.push('간판 없음');
    else {
      if (!fully(box(sign))) reasons.push('간판이 화면 밖에 있음');
      if (sign.scrollWidth > sign.clientWidth + 1 || sign.scrollHeight > sign.clientHeight + 1) reasons.push('간판 글자가 잘림');
    }
    if (buttons.length < 5) reasons.push(`방이 ${buttons.length}개뿐`);
    const names = [];
    for (const button of buttons.slice(0, 4)) {
      const name = button.querySelector('span');
      const label = name ? name.textContent : '';
      names.push(label);
      if (!name || !fully(box(button))) reasons.push(`${label} 방이 다 보이지 않음`);
      if (!name || !fully(box(name))) reasons.push(`${label} 이름이 잘림`);
      if (name && name.scrollWidth > name.clientWidth + 1) reasons.push(`${label} 이름 글자가 잘림`);
    }
    const third = buttons[4];
    let thirdName = '';
    if (third) {
      thirdName = third.querySelector('span')?.textContent || '';
      const tb = box(third);
      if (!(tb.top < vh - 10 && tb.bottom > vh + 2)) reasons.push(`셋째 층 윗부분만 보여야 함 top=${tb.top.toFixed(1)} bottom=${tb.bottom.toFixed(1)}`);
    }
    return { ok: reasons.length === 0, reasons, sign: sign ? sign.textContent : '', names, thirdName };
  });
}

async function render() {
  const html = readFileSync(PAGE, 'utf8');
  const stamp = buildingOgStamp(html);
  const server = await startServer('public');
  const { port } = server.address();
  let browser;
  const blocked = [];
  try {
    const { chromium } = await import('@playwright/test');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      colorScheme: 'light',
      locale: 'ko-KR',
    });
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (allowed(url)) return route.continue();
      blocked.push(url);
      return route.abort();
    });
    const response = await page.goto(`http://127.0.0.1:${port}/building/index.html`, { waitUntil: 'load', timeout: 30000 });
    if (!response || !response.ok()) throw new Error(`건물 쪽을 열지 못했습니다 (${response ? response.status() : '응답 없음'}).`);
    await page.addStyleTag({ content: CAPTURE_CSS });
    const fonts = await assertFonts(page, blocked);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const layout = await measure(page);
    const bytes = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', scale: 'css' });
    if (!layout.ok) {
      writeFileSync('/tmp/building-og-debug.png', bytes);
      console.error(JSON.stringify(layout, null, 2));
      throw new Error('간판이나 위 두 층이 1200×630 안에 온전히 들어오지 않습니다. 디버그 그림은 /tmp/building-og-debug.png 입니다.');
    }
    const size = pngSize(bytes);
    if (size.width !== 1200 || size.height !== 630) throw new Error(`그림 크기가 ${size.width}×${size.height} 입니다.`);
    writeFileSync(PNG, bytes);
    writeFileSync(STAMP, `${stamp}\n`);
    console.log(`wrote ${PNG} ${size.width}x${size.height}`);
    console.log(`rooms ${layout.names.join(' ')} / ${layout.thirdName}`);
    console.log(`fonts ${fonts.families.filter((name) => name === 'Do Hyeon' || name === 'Pretendard').join(' ')}`);
    console.log(`sha256 ${createHash('sha256').update(bytes).digest('hex')}`);
    console.log(`stamp ${stamp}`);
  } finally {
    if (browser) await browser.close();
    await closeServer(server);
  }
}

const entry = process.argv[1] && path.resolve(process.argv[1]);
if (entry && fileURLToPath(import.meta.url) === entry) {
  render().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
