/* 마이너스베타스튜디오 공통 헤더/푸터 — 회사 홈과 founder가 함께 쓰는 정본.
   T-261025-009: 4면이 같이 쓰는 작은 동작 두 가지(메일 주소 복사 + 토스트, 스크롤 리빌)도 여기 둔다 — 모양은 tokens.css 의 .mb-toast·[data-mb-reveal]. */
(function () {
  const BADGE = 'https://kangdaejong.com/brand/current/logo.svg';
  const BRAND_HREF = 'https://kangdaejong.com/';

  // active = home|products|now|organization|workshop|notice|revenue|catalog|miniapps|apps|web-tools|tools|founder|system|worklog|newsletter|timeline|work-system|lab|protein
  // T-261208-062 U4: 새 메뉴 = 제품 · 지금까지 · 회사 · 기록(대종님 「갈아엎기」, 사장 결정 12/08). 제품 목록은 회사 홈 /products/ 한 쪽이 맡는다.
  const NAV_PRIMARY = [
    { key: 'products', label: '제품', href: 'https://kangdaejong.com/products/' },
    { key: 'now', label: '지금까지', href: 'https://kangdaejong.com/now/' },
    { key: 'organization', label: '회사', href: 'https://kangdaejong.com/organization/' },
    { key: 'workshop', label: '기록', href: 'https://kangdaejong.com/work/' },
    // T-261213-061: 대종님 12/13 「사장 반성문이랑 오늘공지 모아서 볼 수 있는 공지 탭이 없어」 → 머리 메뉴 끝에 「공지」.
    { key: 'notice', label: '공지', href: 'https://kangdaejong.com/notice/' },
    // T-261221-107: 대종님 12/21 「헤더에 매출버튼 하나 만들어줘」 → 머리 메뉴 끝에 「매출」(/revenue/).
    { key: 'revenue', label: '매출', href: 'https://kangdaejong.com/revenue/' },
  ];
  const NAV_GROUPS = [
    { label: '제품', items: [
      // T-261222-102: 제품은 큰 것 다섯과 잡탕 모음뿐이다(kangdaejong-com src/lib/catalog.mjs 의 MAIN·GROUPS).
      { key: 'terran', label: '듬뿍', href: 'https://kangdaejong.com/terran/' },
      { key: 'bridge', label: '브릿지', href: 'https://kangdaejong.com/bridge/' },
      { key: 'ipta', label: '입타', href: 'https://kangdaejong.com/ipta/' },
      { key: 'tojeong', label: '토정비결', href: 'https://kangdaejong.com/tojeong/' },
      { key: 'cheotireum', label: '첫이름', href: 'https://kangdaejong.com/cheotireum/' },
      { key: 'misc', label: '잡탕 모음', href: 'https://kangdaejong.com/products/#misc' },
    ] },
    { label: '회사', items: [
      { key: 'organization', label: '스튜디오 소개', description: '조직도와 책임지는 사람', href: 'https://kangdaejong.com/organization/' },
      { key: 'founder', label: '대표 소개', description: '만드는 사람, 강대종', href: 'https://kangdaejong.com/founder/' },
      { key: 'system', label: '만드는 방식', description: '기획부터 출시까지의 원칙', href: 'https://kangdaejong.com/system/' },
      { key: 'now', label: '지금까지', description: '해 본 것, 접은 것, 매출', href: 'https://kangdaejong.com/now/' },
      { key: 'notice', label: '공지', description: '회사 방향을 바꾼 결정과 반성문', href: 'https://kangdaejong.com/notice/' },
      { key: 'revenue', label: '매출 공개', description: '기간과 판매처별로 확인한 매출', href: 'https://kangdaejong.com/revenue/' },
    ] },
    { label: '기록', items: [
      { key: 'workshop', label: '작업장', description: '최근 작업과 이야기 한눈에', href: 'https://kangdaejong.com/work/' },
      { key: 'worklog', label: '작업일지', description: '날마다 만든 것과 고친 것', href: 'https://kangdaejong.com/work/worklog/' },
      { key: 'newsletter', label: '뉴스레터', description: '과정에서 건진 이야기', href: 'https://kangdaejong.com/work/newsletter/' },
      { key: 'timeline', label: '타임라인', description: '처음부터 지금까지의 변화', href: 'https://kangdaejong.com/work/timeline/' },
    ] },
    { label: '시스템과 실험', items: [
      { key: 'work-system', label: '개발·운영 시스템', description: '작업을 지탱하는 도구와 구조', href: 'https://kangdaejong.com/work/system/' },
      { key: 'lab', label: '실험실', description: '시험해 본 것과 배운 점', href: 'https://kangdaejong.com/work/lab/' },
      { key: 'protein', label: '단백질', description: '아미노산 구조를 살펴보는 실험', href: 'https://kangdaejong.com/protein/' },
    ] },
  ];
  // T-261208-062 U4: 미리보기 주소(<가지>.kangdaejong-com.pages.dev)·로컬에서는 이 저장소가 만드는 회사 쪽 링크를 같은 사이트 경로로 연다 —
  //   미리보기에서 메뉴를 눌러도 운영 사이트로 빠지지 않게. 다른 원본(/work·/founder·/product)은 운영 주소 그대로 둔다.
  const LOCAL_HOSTS = /(^|\.)kangdaejong-com\.pages\.dev$|^(127\.0\.0\.1|localhost)$/;
  const localHref = (href) => {
    if (!LOCAL_HOSTS.test(location.hostname) || !href.startsWith(BRAND_HREF)) return href;
    const path = href.slice(BRAND_HREF.length - 1);
    return /^\/(work|founder|product)(\/|$)/.test(path) ? href : path;
  };

  const PALETTE_DEFAULT = `
    --mb-bg:var(--mb-host-bg); --mb-elev:var(--mb-host-elev); --mb-fg:var(--mb-host-fg); --mb-dim:var(--mb-host-dim); --mb-mute:var(--mb-host-mute);
    --mb-border:var(--mb-host-border); --mb-soft:var(--mb-host-soft); --mb-accent:var(--mb-host-accent);
    --mb-cta-bg:var(--mb-host-cta-bg); --mb-cta-fg:var(--cta-fg); --mb-shadow:var(--mb-host-shadow);
    --mb-mono:'JetBrains Mono','SF Mono',Menlo,Consolas,monospace;
    --mb-sans:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif;
    --mb-serif:'Noto Serif KR','Iropke Batang',Georgia,serif;
  `;
  // T-261011-068: studio tone follows the host page's --mb-host-* variables from the shared tokens.css
  // (every company site loads it). T-261024-050: 모양·글자 크기도 같은 파일의 --tone-* 를 그대로 읽는다 —
  // 회사 홈은 <html data-theme="light"> 라 라이트 값, 작업장·대표소개는 기기 설정을 따른다.
  const PALETTE_STUDIO = `
    --mb-bg:var(--mb-host-bg); --mb-elev:var(--mb-host-elev); --mb-fg:var(--mb-host-fg); --mb-dim:var(--mb-host-dim); --mb-mute:var(--mb-host-mute);
    --mb-border:var(--mb-host-border); --mb-soft:var(--mb-host-soft); --mb-accent:var(--mb-host-accent);
    --mb-cta-bg:var(--mb-host-cta-bg); --mb-cta-fg:var(--cta-fg); --mb-shadow:var(--mb-host-shadow);
    --mb-mono:'JetBrains Mono','SF Mono',Menlo,Consolas,monospace;
    --mb-sans:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif;
    --mb-serif:'Noto Serif KR','Iropke Batang',Georgia,serif;
  `;
  const hostTone = (element) => element.getAttribute('tone') || element.dataset.tone || '';
  const hostPalette = (element) => hostTone(element) === 'studio' ? PALETTE_STUDIO : PALETTE_DEFAULT;

  // T-261223-064: 머리말이 넘치거나 겹치던 너비를 글 길이에 맞춘다(영어 폰에서 「Revenue」 47px 넘침, 768px 에서 메뉴가 상호·둘러보기와 46px 겹침).
  //   한 줄에 다 들어가는 너비 = 한국어 700px, 영어 900px. 그보다 좁으면 두 줄이다. 영어 화면은 host 의 lang="en" 으로 가린다.
  const EN = ':host([lang="en"])';
  // 첫이름 휴대전화 헤더처럼 두 줄: 상호·둘러보기 줄, 그 아래 메뉴 줄. 그래도 안 들어가면(글자 확대·320px 영어) 메뉴가 다음 줄로 넘어간다.
  // T-261226-111: 글자를 두 배로 키우면 상호와 단추 묶음도 한 줄에 안 들어간다. 그때는 단추 묶음이 상호 아래 줄로 내려간다.
  const twoLines = (host = '') => `
            ${host} .inner { width:calc(100% - 40px); min-height:0; padding-block:var(--tone-space-1); display:flex; flex-wrap:wrap; justify-content:space-between; gap:0 var(--tone-space-2); }
            ${host} .brand { margin-right:auto; }
            ${host} .brand small { display:none; }
            ${host} .links { order:3; flex:1 0 100%; flex-wrap:wrap; justify-content:flex-start; gap:0; margin-left:calc(var(--tone-space-1) * -1); }`;
  const smallBrand = (host = '') => `
            ${host} .brand { gap:var(--tone-space-1); font-size:var(--tone-label-size); line-height:var(--tone-label-line); }
            ${host} .brand img { width:24px; height:24px; } /* tone:fixed: 미세 간격(의장) */
            ${host} .lang-button { padding:0 var(--tone-space-1); }
            ${host} .more-button { padding:0 4px; } /* tone:fixed: 미세 간격(의장) */`;

  class MbHeader extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      let active = this.getAttribute('active') || '';
      const mountedWork = location.hostname === 'kangdaejong.com' && (location.pathname === '/work' || location.pathname.startsWith('/work/'));
      const path = mountedWork ? location.pathname.slice('/work'.length) || '/' : location.pathname;
      if (mountedWork || location.hostname === 'work.kangdaejong.com') {
        if (path.startsWith('/products')) active = new URLSearchParams(location.search).get('category') === 'tool' ? 'tools' : 'products';
        else if (path.startsWith('/lab')) active = 'lab';
        else if (path.startsWith('/timeline')) active = 'timeline';
        else if (active === 'system') active = 'work-system';
      }
      const localHome = location.pathname === '/' && location.hostname !== 'work.kangdaejong.com' && (location.hostname === 'kangdaejong.com' || location.hostname === '127.0.0.1' || location.hostname === 'localhost');
      const makeLink = (item) => `<a href="${localHome && item.href.startsWith(BRAND_HREF + '#') ? item.href.slice(BRAND_HREF.length) : localHref(item.href)}"${item.newWindow ? ' target="_blank" rel="noopener noreferrer"' : ''}${item.key === active ? ' class="active" aria-current="page"' : ''}><span class="link-title">${item.label}${item.newWindow ? '<span class="external-arrow" aria-hidden="true">↗</span>' : ''}${item.key === active ? '<span class="current">현재 위치</span>' : ''}</span>${item.description ? `<small>${item.description}</small>` : ''}</a>`;
      // 머리 메뉴에 있는 자리(제품·지금까지·회사·기록·공지·매출)는 머리 메뉴만 칠한다 — 둘러보기 단추까지 같이 칠하지 않는다.
      const moreActive = !NAV_PRIMARY.some(item => item.key === active) && NAV_GROUPS.some(group => group.items.some(item => item.key === active));
      // T-261024-062: 실제 헤더 높이를 문서 변수 --mb-header-block 으로 알린다 — 고정 헤더 아래로 앵커·초점이 숨지 않게 호스트 문서(studio-page.css 등)가 scroll-padding 에 쓴다.
      //   휴대전화 두 줄 헤더·언어 버튼처럼 폭에 따라 높이가 달라져도 CSS 식 대신 실측값이 들어간다(ResizeObserver 가 첫 관측부터 알린다).
      const publishHeight = () => document.documentElement.style.setProperty('--mb-header-block', `${this.offsetHeight}px`);
      if (typeof ResizeObserver === 'function') new ResizeObserver(publishHeight).observe(this); else requestAnimationFrame(publishHeight);
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          /* T-261024-062: 대종님 「헤더가 아래로 내려가면 안보이는데 틀고정 효과로 헤더가 항상 위로 보이게」 — 호스트를 sticky 로 화면 위에 붙인다.
             4면(회사 홈·작업장·대표소개·단백질)이 이 파일을 실행 시점에 읽으므로 여기 한 곳이면 된다. 둘러보기 판은 .header 기준 absolute 라 같이 따라온다.
             앵커 이동이 헤더에 가려지지 않게 studio-page.css 가 html scroll-padding-top 을 헤더 높이로 둔다. */
          :host { ${hostPalette(this)} display:block; position:sticky; top:0; z-index:70; line-height:1.5; letter-spacing:normal; }
          * { box-sizing:border-box; }
          /* T-261024-050: 첫이름(토스 톤) 헤더 — 높이·글자·간격·모서리는 호스트 문서가 읽는 공용 톤 파일(--tone-*)의 이름만 쓴다. 숫자를 여기 다시 적지 않는다. */
          .header { position:relative; z-index:70; border-bottom:1px solid var(--mb-border); background:var(--mb-bg); font-family:var(--tone-font); }
          .inner { width:min(calc(100% - var(--tone-gutter) * 2),var(--mb-max)); min-height:var(--tone-header-height); margin:0 auto; display:grid; grid-template-columns:1fr auto auto; align-items:center; gap:var(--tone-space-3); }
          .brand { display:inline-flex; align-items:center; gap:var(--tone-space-2); min-height:var(--tone-tap-height); color:var(--mb-fg); font:var(--tone-weight-bold) var(--tone-subtitle-size)/var(--tone-subtitle-line) var(--tone-font); letter-spacing:var(--tone-tracking-title); text-decoration:none; white-space:nowrap; }
          .brand img { width:32px; height:32px; display:block; border-radius:25%; } /* tone:fixed: T-261215-219 로고 모서리 = 회사 건물 아티팩트와 같은 비율(36px 에 9px). 24px 로 줄어도 같은 모양 */
          @media(hover:hover) { .brand:hover img { outline:var(--tone-focus-width) solid var(--mb-accent); outline-offset:var(--tone-focus-offset); } } /* T-261222-098: 로고에 마우스를 대면 외곽선 */
          .brand small { display:block; color:var(--mb-dim); font:var(--tone-weight) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); letter-spacing:normal; }
          .links { display:flex; justify-content:center; align-items:center; gap:var(--tone-space-1); min-width:0; white-space:nowrap; }
          .links a { display:inline-flex; align-items:center; min-height:var(--tone-tap-height); padding:0 var(--tone-space-1); color:var(--mb-fg); font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); text-decoration:none; }
          .links a:hover,.links a.active { color:var(--mb-accent); }
          .links .current { display:none; }
          .actions { display:flex; align-items:center; gap:var(--tone-space-1); }
          .more-button,.panel-close { display:inline-flex; align-items:center; justify-content:center; min-height:var(--tone-tap-height); padding:0 var(--tone-space-1); border:0; border-radius:var(--tone-radius-control); background:transparent; color:var(--mb-fg); cursor:pointer; font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); }
          .more-button:hover,.more-button.active,.more.open .more-button { color:var(--mb-accent); }
          .panel-close { min-width:58px; padding:0 var(--tone-space-2); background:var(--mb-soft); }
          .chevron { display:inline-block; margin-left:var(--tone-space-1); font-size:var(--tone-caption-size); transition:transform .16s ease; }
          .more.open .chevron { transform:rotate(180deg); }
          .more-panel { position:absolute; right:max(var(--tone-gutter),calc((100% - var(--mb-max))/2)); top:calc(100% + var(--tone-space-1)); width:min(780px,calc(100% - var(--tone-gutter) * 2)); padding:var(--tone-card-padding); border:1px solid var(--mb-border); background:var(--mb-bg); border-radius:var(--tone-radius-sheet); box-shadow:0 18px 55px var(--mb-shadow); max-height:calc(100dvh - var(--tone-header-height) * 2); overflow-y:auto; overscroll-behavior:contain; }
          .more-panel[hidden] { display:none; }
          .panel-heading { display:flex; justify-content:space-between; align-items:center; gap:var(--tone-space-3); padding-bottom:var(--tone-space-3); border-bottom:1px solid var(--mb-border); }
          .panel-heading strong { font:var(--tone-weight-bold) var(--tone-subtitle-size)/var(--tone-subtitle-line) var(--tone-font); letter-spacing:var(--tone-tracking-title); }
          .panel-heading p { margin:4px 0 0; color:var(--mb-dim); font:var(--tone-weight) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); } /* tone:fixed: 미세 간격(의장) */
          .menu-groups { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:var(--tone-space-4) var(--tone-space-3); padding-top:var(--tone-space-3); }
          .menu-group h2 { margin:0 var(--tone-space-2) var(--tone-space-1); color:var(--mb-dim); font:var(--tone-weight-bold) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); letter-spacing:normal; }
          .menu-group a { display:block; min-height:var(--tone-control-height); padding:var(--tone-space-2); border-radius:var(--tone-radius-control); color:var(--mb-fg); text-decoration:none; }
          .menu-group a:hover,.menu-group a.active { background:var(--mb-soft); }
          .menu-group a.active .link-title { color:var(--mb-accent); }
          .link-title { display:flex; align-items:center; gap:var(--tone-space-1); font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); }
          .menu-group small { display:block; margin-top:2px; color:var(--mb-dim); font:var(--tone-weight) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); word-break:keep-all; } /* tone:fixed: 미세 간격(의장) */
          .external-arrow { color:var(--mb-mute); }
          .current { margin-left:auto; color:var(--mb-accent); font:var(--tone-weight-bold) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); white-space:nowrap; }
          .contact { display:inline-flex; min-height:var(--tone-tap-height); align-items:center; justify-content:center; padding:0 var(--tone-space-3); border:0; border-radius:var(--tone-radius-control); background:var(--mb-soft); color:var(--mb-fg); font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); text-decoration:none; }
          .contact:hover { color:var(--mb-accent); }
          .lang { display:inline-flex; align-items:center; gap:2px; padding:3px; border:0; border-radius:var(--tone-radius-pill); background:var(--mb-soft); } /* tone:fixed: 미세 간격(의장) */
          .lang-button { white-space:nowrap; min-height:38px; padding:0 var(--tone-space-2); border:0; border-radius:var(--tone-radius-pill); background:transparent; color:var(--mb-dim); cursor:pointer; font:var(--tone-weight-bold) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); } /* tone:fixed: 언어 단추 높이 — 휴대폰 머리글 105px 자리(studio-page.css)에 맞춤(의장) */
          .lang-button:hover { color:var(--mb-accent); }
          .lang-button[aria-pressed="true"] { background:var(--mb-bg); color:var(--mb-accent); }
          :where(a,button):focus-visible { outline:var(--tone-focus-width) solid var(--mb-accent); outline-offset:var(--tone-focus-offset); }
          @media(max-width:699px) {${twoLines()}
          }
          @media(max-width:899px) {${twoLines(EN)}
          }
          @media(max-width:650px) {
            .more-panel { right:var(--tone-space-2); width:calc(100% - var(--tone-space-4)); padding:var(--tone-space-3); }
            .menu-groups { gap:var(--tone-space-3) var(--tone-space-1); }.menu-group a { padding:var(--tone-space-1); }.current { display:none; }
          }
          @media(max-width:460px) {
            /* 영어 메뉴 여섯 개는 작은 글자로 줄 폭에 고르게 나눈다(360px 까지 한 줄). */
            ${EN} .links { justify-content:space-between; margin-left:0; }
            ${EN} .links a { padding:0; }
            ${EN} .links .link-title { font-size:var(--tone-caption-size); line-height:var(--tone-caption-line); }
          }
          @media(max-width:380px) {${smallBrand()}
          }
          @media(max-width:411px) {${smallBrand(EN)}
          }
          @media(max-width:339px) {
            /* 폭 320 영어: 상호·단추 묶음과 메뉴 여섯 개가 저마다 한 줄에 들어가게 양옆 빈칸을 줄인다(T-261226-111). */
            ${EN} .inner { width:calc(100% - 20px); gap:0 var(--tone-space-1); } /* tone:fixed: 폭 320 양옆 10px */
          }
          @media(prefers-reduced-motion:reduce) { .chevron { transition:none; } }
        </style>
        <header class="header">
          <div class="inner">
            <a class="brand" href="${localHref(BRAND_HREF)}" aria-label="강대종 홈"><img src="${BADGE}" alt="" width="32" height="32"/><span>강대종<small>마이너스베타스튜디오</small></span></a>
            <nav class="links" aria-label="주요 메뉴">${NAV_PRIMARY.map(makeLink).join('')}</nav>
            <div class="actions">
              ${this.hasAttribute('lang-toggle') ? `<div class="lang" role="group" aria-label="언어 선택"><button class="lang-button" type="button" data-lang="ko" lang="ko" aria-label="한국어" aria-pressed="true" data-i18n-skip>KO</button><button class="lang-button" type="button" data-lang="en" lang="en" aria-pressed="false" data-i18n-skip>EN</button></div>` : ''}
              <div class="more">
                <button class="more-button${moreActive ? ' active' : ''}" type="button" aria-expanded="false" aria-controls="studio-navigation">둘러보기<span class="chevron" aria-hidden="true">⌄</span></button>
                <nav class="more-panel" id="studio-navigation" aria-label="스튜디오 둘러보기" hidden>
                  <div class="panel-heading"><div><strong>스튜디오 둘러보기</strong><p>만드는 사람부터 작업 과정까지.</p></div><button class="panel-close" type="button" aria-label="둘러보기 닫기">닫기 ×</button></div>
                  <div class="menu-groups">${NAV_GROUPS.map(group => `<section class="menu-group"><h2>${group.label}</h2>${group.items.map(makeLink).join('')}</section>`).join('')}</div>
                </nav>
              </div>

            </div>
          </div>
        </header>`;
      const more = root.querySelector('.more');
      const button = root.querySelector('.more-button');
      const menu = root.querySelector('.more-panel');
      const closeMenu = (restoreFocus = false) => {
        menu.hidden = true;
        more.classList.remove('open');
        button.setAttribute('aria-expanded', 'false');
        if (restoreFocus) button.focus();
      };
      const openMenu = () => {
        menu.hidden = false;
        more.classList.add('open');
        button.setAttribute('aria-expanded', 'true');
      };
      button.addEventListener('click', () => menu.hidden ? openMenu() : closeMenu());
      button.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); openMenu(); menu.querySelector('a').focus(); }
      });
      root.querySelector('.panel-close').addEventListener('click', () => closeMenu(true));
      menu.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
      root.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); closeMenu(true); }
      });
      root.addEventListener('focusout', event => { if (event.relatedTarget && !more.contains(event.relatedTarget)) closeMenu(); });
      this._outsideClick = event => { if (!event.composedPath().includes(this)) closeMenu(); };
      this._outsideFocus = event => { if (!event.composedPath().includes(this)) closeMenu(); };
      document.addEventListener('click', this._outsideClick);
      document.addEventListener('focusin', this._outsideFocus);
      // T-261011-068: optional 한국어/EN toggle. The host page listens for mb-lang-change and swaps its copy.
      const langGroup = root.querySelector('.lang');
      if (langGroup) {
        this._paintLang = () => {
          const current = this.getAttribute('lang') || 'ko';
          langGroup.querySelectorAll('.lang-button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === current)));
        };
        langGroup.addEventListener('click', event => {
          const button = event.target.closest('.lang-button');
          if (!button) return;
          this.setAttribute('lang', button.dataset.lang);
          this.dispatchEvent(new CustomEvent('mb-lang-change', { detail: { lang: button.dataset.lang }, bubbles: true, composed: true }));
        });
        this._paintLang();
      }
    }
    static get observedAttributes() { return ['lang']; }
    attributeChangedCallback() { if (this._paintLang) this._paintLang(); }
    disconnectedCallback() {
      document.removeEventListener('click', this._outsideClick);
      document.removeEventListener('focusin', this._outsideFocus);
    }
  }

  // T-261120-015: 바깥 서비스 아이콘 경로. simple-icons 16.38.0 (CC0). LinkedIn 은 그 판에 없어서 13.21.0 linkedin.svg 의 path 를 옮겼다.
  const FOOTER_SNS = [
    { name: "GitHub", href: "https://github.com/ssamssae", path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" },
    { name: "Instagram", href: "https://www.instagram.com/minusbetastudio/", path: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" },
    { name: "Threads", href: "https://www.threads.com/@minusbetastudio", path: "M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z" },
    { name: "X", href: "https://x.com/minusbetastudio", path: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" },
    { name: "YouTube", href: "https://www.youtube.com/channel/UCp92-I0U8c-R2KT8u7gbIXQ", path: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
    { name: "LinkedIn", href: "https://www.linkedin.com/in/minusbetastudio", path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
    { name: "Facebook", href: "https://www.facebook.com/share/1EKA4ufA3o/", path: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" },
    { name: "네이버 블로그", href: "https://blog.naver.com/ssamssae", path: "M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845Z" },
    { name: "Substack", href: "https://minusbetastudio.substack.com", path: "M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z" },
  ];

  class MbFooter extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      // 첫 열 맨 위 = 「전체 제품」(/products/). 나머지는 둘러보기 묶음을 그대로 쓴다(복사하지 않는다).
      const projectLink = NAV_PRIMARY.find((item) => item.key === 'products') && { key: 'catalog', label: '전체 제품', href: 'https://kangdaejong.com/products/' };
      const localHome = location.pathname === '/' && location.hostname !== 'work.kangdaejong.com' && (location.hostname === 'kangdaejong.com' || location.hostname === '127.0.0.1' || location.hostname === 'localhost');
      const hrefFor = (href) => localHome && href.startsWith(BRAND_HREF + '#') ? href.slice(BRAND_HREF.length) : localHref(href);
      const columns = NAV_GROUPS.map((group, index) => {
        const items = index === 0 && projectLink ? [projectLink, ...group.items] : group.items;
        return `<section><h2>${group.label}</h2>${items.map((item) => `<a href="${hrefFor(item.href)}">${item.label}</a>`).join('')}</section>`;
      }).join('');
      const icons = FOOTER_SNS.map((item) => `<a href="${item.href}" target="_blank" rel="noopener noreferrer" aria-label="${item.name} (새 탭)"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${item.path}"/></svg></a>`).join('');
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host { ${hostPalette(this)} display:block; }
          * { box-sizing:border-box; }
          /* T-261120-015: 왼쪽 소개·아이콘, 오른쪽 사이트맵 4열, 맨 아래 사업자 정보. 색·크기는 --mb-*·--tone-* 이름만. */
          footer { width:min(calc(100% - var(--tone-gutter) * 2),var(--mb-max)); margin:var(--tone-section-gap) auto 0; padding:var(--tone-space-4) 0 var(--tone-space-6); border-top:1px solid var(--mb-border); color:var(--mb-dim); font:var(--tone-weight) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); overflow-wrap:anywhere; }
          .top { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,2fr); align-items:start; gap:var(--tone-space-5); }
          .intro-col,.sitemap,.sitemap section { min-width:0; }
          .intro-col strong { display:block; color:var(--mb-fg); font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); }
          .blurb { margin:var(--tone-space-2) 0 0; }
          .mail { display:inline-flex; align-items:center; max-width:100%; min-height:var(--tone-tap-height); color:var(--mb-fg); font:var(--tone-weight-bold) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); text-decoration:none; overflow-wrap:anywhere; }
          .mail:hover,.sns a:hover,.sitemap a:hover { color:var(--mb-accent); }
          .sns { display:flex; flex-wrap:wrap; gap:var(--tone-space-1); margin-top:var(--tone-space-1); }
          .sns a { display:inline-flex; align-items:center; justify-content:center; min-width:var(--tone-tap-height); min-height:var(--tone-tap-height); color:var(--mb-fg); text-decoration:none; }
          .sns svg { width:var(--tone-label-size); height:var(--tone-label-size); display:block; }
          .sitemap { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:var(--tone-space-4) var(--tone-space-3); }
          .sitemap h2 { margin:0 0 var(--tone-space-2); color:var(--mb-dim); font:var(--tone-weight-bold) var(--tone-caption-size)/var(--tone-caption-line) var(--tone-font); }
          .sitemap a { display:block; padding-block:var(--tone-space-1); color:var(--mb-fg); font:var(--tone-weight) var(--tone-label-size)/var(--tone-label-line) var(--tone-font); text-decoration:none; }
          .biz { display:flex; flex-wrap:wrap; gap:var(--tone-space-1) var(--tone-space-3); margin-top:var(--tone-space-5); }
          .copy { margin-top:var(--tone-space-3); color:var(--mb-mute); }
          :where(a):focus-visible { outline:var(--tone-focus-width) solid var(--mb-accent); outline-offset:var(--tone-focus-offset); }
          @media (max-width:640px) {
            .top { display:block; }
            .sitemap { grid-template-columns:repeat(2,minmax(0,1fr)); margin-top:var(--tone-space-4); }
            .sns { flex-wrap:wrap; }
            .biz { display:grid; gap:var(--tone-space-1); }
          }
        </style>
        <footer>
          <div class="top">
            <div class="intro-col">
              <strong>마이너스베타스튜디오</strong>
              <p class="blurb">직접 만들어 쓰는 것들을 이곳에 모았어요.</p>
              <a class="mail" href="mailto:minusbetastudio@gmail.com">minusbetastudio@gmail.com</a>
              <nav class="sns" aria-label="SNS">${icons}</nav>
            </div>
            <nav class="sitemap" aria-label="사이트맵">${columns}</nav>
          </div>
          <div class="biz">
            <span>마이너스베타스튜디오 · 대표 강대종</span>
            <span>사업자등록번호 878-21-02478</span>
            <span>호스팅 서비스 제공자 Cloudflare, Inc.</span>
            <span>통신판매업신고번호 제 2026-서울마포-1177 호</span>
            <span>서울특별시 마포구 만리재로10길 4 (공덕동)</span>
            <span>정보통신업 / 응용 소프트웨어 개발 및 공급업</span>
          </div>
          <div class="copy">© 마이너스베타스튜디오. All rights reserved.</div>
        </footer>`;
    }
  }

  if (!customElements.get('mb-header')) customElements.define('mb-header', MbHeader);
  if (!customElements.get('mb-footer')) customElements.define('mb-footer', MbFooter);

  // T-261025-009 ① 메일 주소 복사 + 토스트 — 페이지는 <button data-mb-copy-email="메일 링크 선택자"> 만 단다.
  //   주소는 그 링크의 href 에서 읽는다. Cloudflare 가 공개 페이지의 mailto 를 /cdn-cgi/l/email-protection#… 으로 가리면 같은 규칙(첫 바이트와 XOR)으로 푼다.
  //   토스트 글은 한국어로 넣는다 — 영어 화면에서는 각 사이트의 언어 전환(lang-toggle)이 새로 생긴 글을 사전으로 바꾼다.
  const COPY_DONE = '메일 주소를 복사했어요';
  const COPY_FAILED = '복사하지 못했어요. 이메일 보내기를 눌러 주세요';
  const TOAST_MS = 3000;
  const emailFromHref = (href) => {
    if (href.startsWith('mailto:')) return decodeURIComponent(href.slice('mailto:'.length).split('?')[0]);
    const hex = href.split('/cdn-cgi/l/email-protection#')[1] || '';
    if (!/^(?:[0-9a-f]{2}){2,}$/i.test(hex)) return '';
    const key = parseInt(hex.slice(0, 2), 16);
    let email = '';
    for (let i = 2; i < hex.length; i += 2) email += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
    return email;
  };
  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* 권한이 없거나 http 면 옛 방식으로 */ }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    area.remove();
    return copied;
  };
  let toast = null;
  let toastTimer = 0;
  const toneMs = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const showToast = (message) => {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'mb-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.hidden = true;
      document.body.append(toast);
    }
    clearTimeout(toastTimer);
    toast.classList.add('is-leaving');
    toast.hidden = false;
    toast.textContent = message;
    void toast.offsetWidth; // 숨김 → 보임 사이에 한 번 그려야 올라오는 전환이 보인다.
    toast.classList.remove('is-leaving');
    toastTimer = setTimeout(() => {
      toast.classList.add('is-leaving');
      toastTimer = setTimeout(() => { toast.hidden = true; }, toneMs('--tone-reveal-ms'));
    }, TOAST_MS);
  };
  document.addEventListener('click', async (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-mb-copy-email]') : null;
    if (!button) return;
    let email = '';
    try { email = emailFromHref(document.querySelector(button.getAttribute('data-mb-copy-email'))?.getAttribute('href') || ''); } catch { email = ''; }
    showToast(email && await copyText(email) ? COPY_DONE : COPY_FAILED);
  });

  // T-261025-009 ② 스크롤 리빌 + 스태거 — 묶음에 data-mb-reveal 을 달면 그 안의 카드가 화면에 들어올 때 차례로 나타난다.
  //   첫 화면에 이미 보이는 카드는 그대로 둔다(.is-static). 동작 줄이기 설정·IntersectionObserver 가 없는 브라우저·
  //   자동화 브라우저(navigator.webdriver — 배포 뒤 화면 검사·전체 화면 캡처가 화면 밖 카드를 빈 칸으로 찍지 않게)에서는 아무것도 숨기지 않는다.
  const REVEAL_STEPS = 5; // 한 번에 들어온 카드가 많아도 마지막 카드가 너무 늦게 나오지 않게 시간차는 다섯 칸까지.
  const startReveal = () => {
    try {
      const groups = document.querySelectorAll('[data-mb-reveal]');
      if (!groups.length || navigator.webdriver || typeof IntersectionObserver !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const observer = new IntersectionObserver((entries) => {
        entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
          .forEach((item, index) => {
            item.style.setProperty('--mb-reveal-index', String(Math.min(index, REVEAL_STEPS)));
            item.classList.add('is-revealed');
            observer.unobserve(item);
          });
      }, { rootMargin: '0px 0px -8% 0px' });
      for (const group of groups) for (const item of group.children) {
        if (item.getBoundingClientRect().top < innerHeight) item.classList.add('is-static');
        else observer.observe(item);
      }
      document.documentElement.classList.add('mb-reveal-on');
    } catch { /* 리빌이 실패해도 카드는 그대로 보인다 — 숨기는 class(mb-reveal-on)는 마지막에 붙는다. */ }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startReveal, { once: true });
  else startReveal();
})();
