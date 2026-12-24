// T-261213-065 · 회사 홈 모든 쪽 한국어/EN 전환. 대종님 12/13 「en 눌러도 다른 주소 클릭하면 한국어로 다시 돌아감」.
// 사전(i18n-en.json)은 크다 — 한국어로 볼 때는 받지 않는다. EN 을 고른 적이 있거나(localStorage mb-lang=en) EN 단추를 누를 때만 받아 시작한다.
// 시작 뒤 선택은 lang-toggle-core 가 기억하고, 다른 쪽으로 옮겨도 이 함수가 저장된 EN 을 읽어 다시 시작한다.
import { startLangToggle } from './lang-toggle-core.js';

export function bootSiteLang(extend = (dict) => dict) {
  let started = false;
  const boot = () => {
    if (started) return;
    started = true;
    import('../data/i18n-en.json').then((module) => startLangToggle(extend(module.default)));
  };
  let saved = null;
  try { saved = localStorage.getItem('mb-lang'); } catch { /* 저장 불가 환경은 한국어 */ }
  // 이 모듈이 늦게 와도 그 전에 누른 단추는 머리말의 lang 에 남는다 — 그것도 본다(앱 안내 쪽 시험 「delayed translation module」).
  const selected = document.querySelector('mb-header[lang-toggle]')?.getAttribute('lang');
  // T-261224-031: data-first-lang = 저장된 말이 없을 때 이 쪽이 처음 보일 말(SiteLayout 의 browserLang).
  if (saved === 'en' || selected === 'en' || document.documentElement.dataset.firstLang === 'en') boot();
  else document.addEventListener('mb-lang-change', boot, { once: true });
}
