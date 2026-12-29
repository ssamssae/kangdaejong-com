// T-261011-068 · 한국어/EN 즉시 전환.
// 마크업의 한국어가 정본이고, 영어는 src/data/i18n-en.json 에서 "한국어 문자열 → 영어" 로 찾는다.
// 새로고침 없이 본문·공용 헤더/푸터(shadow DOM)·aria-label 류 속성을 바꾸고, 선택은 localStorage 에 기억한다.
// T-261012-029: 사전을 인자로 받는 공용 함수로 분리했다 — 홈(i18n-en.json)·단백질(i18n-protein-en.json)이 각자 사전을 쓴다.
//   사전의 __title·__description·__intro_title_html 은 그 페이지 전용 키다(없으면 원문 유지).
// T-261229-066: 숫자 묶음은 글 조각을 나누므로, 사전을 찾기 전에 되돌리고 한국어로 돌아온 뒤에 다시 묶는다.
import { unwrapNumbers, wrapNumbers } from './keep-numbers.js';

export function startLangToggle(dict) {
  const STORAGE_KEY = 'mb-lang';
  const ATTRS = ['aria-label', 'alt', 'title', 'label', 'data-quote', 'data-scene', 'placeholder']; // placeholder: T-261012-029 (단백질 검색칸)
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  const originalHtml = new WeakMap();
  const appliedText = new WeakMap();
  const appliedAttrs = new WeakMap();
  // 영어 상태에서 페이지 스크립트가 새로 만든(바꾼) 텍스트·속성만 한국어 복귀 때 역사전을 쓴다. 처음부터 마크업에 있던
  // 영어(예: 단백질 카드의 'Glycine')는 사전 값과 같아도 그대로 둔다 (T-261012-029 — 종전엔 '글리신'으로 바뀌었다).
  const bornInEnglish = new WeakSet();
  const bornInEnglishAttrs = new WeakMap();
  const reverse = new Map(Object.entries(dict).filter(([key, value]) => !key.startsWith('__') && typeof value === 'string').map(([key, value]) => [value, key]));
  let current = 'ko';
  let applying = false;

  const norm = (text) => text.replace(/\s+/g, ' ').trim();
  // T-261213-061: 날짜(「2026년 12월 13일」)는 빌드·글마다 달라 사전에 못 넣는다 — 모양으로 바꾼다(「December 13, 2026」).
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const KO_DATE = /^(\d{4})년 (\d{1,2})월 (\d{1,2})일$/;
  const EN_DATE = new RegExp(`^(${MONTHS.join('|')}) (\\d{1,2}), (\\d{4})$`);
  const dateToEnglish = (text) => { const m = text.match(KO_DATE); return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : undefined; };
  const dateToKorean = (text) => { const m = text.match(EN_DATE); return m ? `${m[3]}년 ${MONTHS.indexOf(m[1]) + 1}월 ${Number(m[2])}일` : undefined; };
  const toEnglish = (text) => (Object.prototype.hasOwnProperty.call(dict, text) ? dict[text] : dateToEnglish(text));
  const toKorean = (text) => reverse.get(text) ?? dateToKorean(text);

  function roots() {
    const list = [document.body];
    for (const host of document.querySelectorAll('mb-header, mb-footer')) if (host.shadowRoot) list.push(host.shadowRoot);
    return list;
  }

  function convert(original) {
    const key = norm(original);
    if (!key) return original;
    const next = current === 'en' ? toEnglish(key) : toKorean(key);
    if (next === undefined) return current === 'en' ? original : original;
    const lead = original.match(/^\s*/)[0];
    const tail = original.match(/\s*$/)[0];
    return lead + next + tail;
  }

  function translateTextNode(node, created = false) {
    const parent = node.parentElement;
    if (!parent || SKIP.has(parent.tagName) || parent.closest('[data-i18n-skip]')) return;
    let original = originalText.get(node);
    const applied = appliedText.get(node);
    // 처음 보는 노드이거나, 마지막으로 이 스크립트가 쓴 값과 다르면 페이지가 바꾼 것이다 → 지금 값을 새 원문으로 (T-261012-029).
    if (original === undefined || (applied !== undefined && node.nodeValue !== applied)) {
      original = node.nodeValue;
      originalText.set(node, original);
      if (created && current === 'en') bornInEnglish.add(node);
      else bornInEnglish.delete(node);
    }
    // 한국어로 돌아갈 때는 저장해 둔 원문을 쓰고, 영어 상태에서 새로 생긴 노드는 역사전으로 되돌린다.
    const next = current === 'ko' ? (bornInEnglish.has(node) && toKorean(norm(original)) !== undefined ? convert(original) : original) : convert(original);
    if (node.nodeValue !== next) node.nodeValue = next;
    appliedText.set(node, next);
  }

  function translateElement(element, created = false) {
    if (SKIP.has(element.tagName) || element.closest('[data-i18n-skip]')) return;
    let saved = originalAttrs.get(element);
    for (const attr of ATTRS) {
      if (!element.hasAttribute(attr)) continue;
      if (!saved) {
        saved = {};
        originalAttrs.set(element, saved);
      }
      let applied = appliedAttrs.get(element);
      if (!applied) {
        applied = {};
        appliedAttrs.set(element, applied);
      }
      const value = element.getAttribute(attr);
      // 페이지 스크립트가 속성을 새로 바꿨으면(마지막으로 쓴 값과 다르면) 그 값을 새 원문으로 (T-261012-029, 3D 뷰어 aria-label).
      if (!(attr in saved) || (attr in applied && value !== applied[attr])) {
        saved[attr] = value;
        let born = bornInEnglishAttrs.get(element);
        if (!born) {
          born = new Set();
          bornInEnglishAttrs.set(element, born);
        }
        if (created && current === 'en') born.add(attr);
        else born.delete(attr);
      }
      const original = saved[attr];
      const bornEn = bornInEnglishAttrs.get(element)?.has(attr);
      const next = current === 'ko' ? (bornEn && toKorean(norm(original)) !== undefined ? convert(original) : original) : convert(original);
      if (value !== next) element.setAttribute(attr, next);
      applied[attr] = next;
    }
  }

  function walk(root, created = false) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const texts = [];
    const elements = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) texts.push(node);
      else elements.push(node);
    }
    for (const element of elements) translateElement(element, created);
    for (const text of texts) translateTextNode(text, created);
  }

  function applyDocumentBlocks() {
    const title = document.getElementById('intro-title');
    if (title && typeof dict.__intro_title_html === 'string') {
      if (!originalHtml.has(title)) originalHtml.set(title, title.innerHTML);
      const html = current === 'ko' ? originalHtml.get(title) : dict.__intro_title_html;
      if (title.innerHTML !== html) title.innerHTML = html;
    }
    const meta = document.querySelector('meta[name="description"]');
    if (!originalHtml.has(document)) originalHtml.set(document, { title: document.title, description: meta ? meta.content : '' });
    const saved = originalHtml.get(document);
    // T-261213-065: 한 사전을 모든 쪽이 같이 쓴다. __title·__description 은 __title_path 쪽(없으면 모든 쪽) 전용이고,
    //   나머지 쪽은 제목을 「 — 」 마디별로 사전에서 찾는다(「스튜디오 소개 — 마이너스베타스튜디오」).
    const own = dict.__title_path == null || dict.__title_path === location.pathname;
    const titleEn = () => {
      const whole = toEnglish(norm(saved.title));
      if (whole !== undefined) return whole;
      const parts = norm(saved.title).split(' — ').map((part) => toEnglish(part));
      return parts.every((part) => part !== undefined) ? parts.join(' — ') : saved.title;
    };
    document.title = current === 'ko' ? saved.title : ((own && dict.__title) || titleEn());
    if (meta) meta.content = current === 'ko' ? saved.description : ((own && dict.__description) || toEnglish(norm(saved.description)) || saved.description);
  }

  // T-261226-111: 브릿지 설명서(/product/<이름>/·founder 의 슬랙 설명서)는 다른 저장값을 쓰고, 주소의 ?lang= 을 먼저 본다. 여기서 고른 말을 그 주소에 붙인다.
  //   그록봇 설명서는 깃허브 글이라 말마다 파일이 다르다(README.md = 영어, README.ko.md = 한국어).
  const GUIDE_PATH = /^\/(?:product\/)?[a-z]+-(?:telegram|slack)-bridge\/$/;
  const GUIDE_README = /^(\/ssamssae\/[\w-]+\/blob\/main\/README)(?:\.ko)?\.md$/;
  function passLangToGuides() {
    for (const link of document.querySelectorAll('a[href*="-bridge/"]')) {
      const url = new URL(link.getAttribute('href'), location.href);
      if (/(^|\.)kangdaejong\.com$|^(127\.0\.0\.1|localhost)$/.test(url.hostname) && GUIDE_PATH.test(url.pathname)) url.searchParams.set('lang', current);
      else if (url.hostname === 'github.com' && GUIDE_README.test(url.pathname)) url.pathname = url.pathname.replace(GUIDE_README, current === 'en' ? '$1.md' : '$1.ko.md');
      else continue;
      link.setAttribute('href', url.origin === location.origin ? url.pathname + url.search + url.hash : url.href);
    }
  }

  function setLang(lang, { persist = true } = {}) {
    current = lang === 'en' ? 'en' : 'ko';
    applying = true;
    try {
      if (document.body) unwrapNumbers(document.body);
      document.documentElement.lang = current;
      applyDocumentBlocks();
      for (const root of roots()) walk(root);
      passLangToGuides();
      for (const host of document.querySelectorAll('mb-header')) host.setAttribute('lang', current);
      if (current === 'ko' && document.body) wrapNumbers(document.body);
    } finally {
      applying = false;
    }
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, current); } catch { /* 저장 불가 환경(시크릿 모드 등)은 무시 */ }
    }
  }

  const observer = new MutationObserver((records) => {
    if (applying || current === 'ko') return;
    applying = true;
    try {
      for (const record of records) {
        if (record.type === 'characterData') translateTextNode(record.target, true);
        else if (record.type === 'attributes') translateElement(record.target, true);
        else for (const node of record.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) translateTextNode(node, true);
          else if (node.nodeType === Node.ELEMENT_NODE) walk(node, true);
        }
      }
    } finally {
      applying = false;
    }
  });

  async function init() {
    if (window.customElements && !customElements.get('mb-header')) {
      await Promise.race([customElements.whenDefined('mb-header'), new Promise((resolve) => setTimeout(resolve, 3000))]);
    }
    // The header can be clicked before this module loads. Its explicit lang
    // records the latest choice; read it after waiting for the custom element.
    const selected = document.querySelector('mb-header[lang-toggle]')?.getAttribute('lang');
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    document.addEventListener('mb-lang-change', (event) => setLang(event.detail && event.detail.lang));
    for (const root of roots()) observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (selected === 'ko' || selected === 'en') setLang(selected);
    else if (saved === 'en' || (!saved && document.documentElement.dataset.firstLang === 'en')) setLang('en', { persist: false });
    else for (const host of document.querySelectorAll('mb-header')) host.setAttribute('lang', 'ko');
    delete document.documentElement.dataset.langWait; // 영어로 바꾼 뒤에 보여 준다(SiteLayout 의 browserLang)
  }

  init();
}
