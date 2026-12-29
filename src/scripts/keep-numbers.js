// T-261229-066 · 쉼표·점이 든 숫자가 아이폰에서 「2,」와 「000원」으로 갈라지지 않게 한 덩어리로 묶는다.
// 덩어리 규칙은 재는 도구와 같다: 숫자(쉼표·점 포함, 두 자리 이상)와 뒤의 억·만·천·원·%.
// 언어 전환은 글 조각을 통째로 사전에서 찾는다. EN으로 옮기기 전에 unwrapNumbers로 묶기 전 글 조각에 되돌린다.
// 기록은 전역에 둔다. SiteLayout 묶음과 언어 전환 묶음이 나뉘어도 같은 기록을 쓴다.
const NUMBER = /\d[\d.,]*\d(?:억|만|천)?[원%]?/g;
const NUM_STYLE = 'white-space:nowrap;display:inline;color:inherit;font:inherit;letter-spacing:inherit;font-weight:inherit;text-decoration:inherit;background:none;border:0;padding:0;margin:0';
const RECORDS = '__keepNumberRecords';

// 스크립트·스타일·입력·코드·그림 글, 머리말·꼬리말, 그리고 스크립트가 글을 다시 쓰는 칸.
// 머리말·꼬리말의 안쪽은 shadow DOM이라 본문 순회에 안 들어온다. 여기 선택자는 그 호스트의 가벼운 자식까지 뺀다.
// 다시 쓰는 칸: 단백질 3D 제목·상태·무대, 그림 확대 대화상자, 검색 개수, 서울역 음식 개수, 브릿지 판 번호, 초대·양식 복사 상태.
// 회사 노래는 유튜브 프레임이라 본문 글 조각을 스크립트가 다시 쓰지 않는다. 로고꾸러미는 SiteLayout을 쓰지 않는 종료 쪽이라 이 스크립트가 안 붙는다.
// 회사 건물(/building/)도 SiteLayout이 아니다. public/building/index.html 스크립트가 가격을 #list·#mon에 다시 쓴다. 쪽 파일은 이번 허용 경로 밖이라 여기서 묶지 못한다.
const SKIP_SELECTOR = [
  'script', 'style', 'noscript', 'template', 'textarea', 'code', 'pre', 'svg',
  'input', 'select', 'option',
  '[contenteditable]:not([contenteditable="false"])',
  'mb-header', 'mb-footer',
  '[data-keep-num]',
  '#molecule-title', '#molecule-status', '#molecule-stage',
  '#protein-image-dialog',
  '#match-count',
  '[data-food-count-num]',
  '[data-version]',
  '[data-join-copied]',
  '.copy-status',
].join(',');

function records() {
  if (!globalThis[RECORDS]) globalThis[RECORDS] = [];
  return globalThis[RECORDS];
}

function shouldSkip(node) {
  const parent = node.parentElement;
  if (!parent || typeof parent.closest !== 'function') return true;
  return Boolean(parent.closest(SKIP_SELECTOR));
}

function partsOf(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(NUMBER)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ num: match[0] });
    last = match.index + match[0].length;
  }
  if (last === 0) return null;
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function numberSpan(doc, value) {
  const span = doc.createElement('span');
  span.setAttribute('data-keep-num', '');
  span.setAttribute('style', NUM_STYLE);
  span.textContent = value;
  return span;
}

function flexOrGrid(element) {
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  const display = view.getComputedStyle(element).display;
  return display === 'flex' || display === 'inline-flex' || display === 'grid' || display === 'inline-grid';
}

export function wrapNumbers(root) {
  if (!root || typeof root.ownerDocument === 'undefined') return;
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) nodes.push(node);
  for (const textNode of nodes) {
    if (shouldSkip(textNode)) continue;
    const parts = partsOf(textNode.nodeValue);
    if (!parts) continue;
    const parent = textNode.parentNode;
    const made = parts.map((part) => (typeof part === 'string' ? doc.createTextNode(part) : numberSpan(doc, part.num)));
    let pieces = made;
    if (flexOrGrid(parent)) {
      const outer = doc.createElement('span');
      outer.setAttribute('style', 'display:inline;color:inherit;font:inherit');
      for (const piece of made) outer.append(piece);
      pieces = [outer];
    }
    const next = textNode.nextSibling;
    for (const piece of pieces) parent.insertBefore(piece, next);
    textNode.remove();
    records().push({ parent, original: textNode, pieces });
  }
}

function groupInside(group, root) {
  return group.parent === root || (typeof root.contains === 'function' && root.contains(group.parent));
}

export function unwrapNumbers(root) {
  if (!root) return;
  const list = records();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const group = list[i];
    if (!group.parent.isConnected) {
      list.splice(i, 1);
      continue;
    }
    if (!groupInside(group, root)) continue;
    const { parent, original, pieces } = group;
    const intact = pieces.every((piece, index) => piece.parentNode === parent && (index === pieces.length - 1 || piece.nextSibling === pieces[index + 1]));
    list.splice(i, 1);
    if (!intact) continue;
    parent.insertBefore(original, pieces[0]);
    for (const piece of pieces) piece.remove();
  }
}

function pageLang() {
  let saved = null;
  try { saved = localStorage.getItem('mb-lang'); } catch { /* 저장이 막히면 한국어로 본다 */ }
  const selected = document.querySelector('mb-header[lang-toggle]')?.getAttribute('lang');
  if (selected === 'en' || selected === 'ko') return selected;
  if (saved === 'en') return 'en';
  if (!saved && document.documentElement.dataset.firstLang === 'en') return 'en';
  return 'ko';
}

export function installKeepNumbers() {
  if (globalThis.__keepNumbersInstalled) return;
  globalThis.__keepNumbersInstalled = true;
  const run = () => {
    if (document.body && pageLang() === 'ko') wrapNumbers(document.body);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
}
