// T-261011-068 · 한국어/EN 즉시 전환. 공용 로직은 lang-toggle-core.js (T-261012-029 분리).
// T-261213-065: 사전은 lang-toggle-site.js 가 필요할 때만 받는다. 회사 홈 쪽들은 SiteLayout 이 이 파일을 부른다.
import { bootSiteLang } from './lang-toggle-site.js';

if (document.body?.dataset.siteLang === 'on') bootSiteLang();
