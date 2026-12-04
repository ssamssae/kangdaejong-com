import { test, expect } from '@playwright/test';

test('통역요 /privacy-tongyeokyo/ renders the on-device policy and ML Kit disclosure', async ({ page }) => {
  const response = await page.goto('/privacy-tongyeokyo/');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('통역요 개인정보 처리 안내');
  const main = page.locator('main');
  await expect(main).toContainText('운영자: 마이너스베타스튜디오 (대표 강대종)');
  // T-261204-099: 대상은 「1.0.0 이상」 꼴로 쓴다 — 「이상」 없는 낡은 판 표기(예: 「대상: Android 앱 1.0.0 (」)가 돌아오면 실패한다.
  await expect(main).toContainText('적용일: 2026년 11월 27일 · 고친 날: 2026년 12월 5일 · 대상: Android 앱 1.0.0 이상 (com.daejongkang.tongyeokyo)');
  await expect(main).not.toContainText(/대상: Android 앱 \d+\.\d+\.\d+(?!\d| 이상)/);
  await expect(main).toContainText('받아쓰기 모델과 번역 언어 모델이 폰에 없으면 처음 한 번 인터넷으로 받습니다.');
  await expect(main).toContainText('받기 전에 모바일 데이터로 받을지 먼저 묻습니다.');
  await expect(main).toContainText('앱 안 메뉴(⋯)의 「개인정보처리방침」을 누르면 바깥 브라우저로 이 안내가 열립니다.');
  // T-261204-113: 안내를 고치면 적용일은 두고 고친 날을 적는다 — 「적용일을 바꿉니다」가 돌아오면 실패한다.
  await expect(main).toContainText('앱 기능이나 정보 처리 방식이 바뀌면 이 안내를 고치고 고친 날을 적습니다.');
  await expect(main).not.toContainText('적용일을 바꿉니다');
  // T-261204-113: 구글 「ML Kit Android data disclosure」 표(모든 기능 공통)의 항목 — ML 하드웨어 가속기·API 설정·이벤트 종류·오류 코드 — 가 빠지면 실패한다.
  const diagnostics = main.locator('li').nth(1);
  await expect(diagnostics).toContainText('쓸 수 있는 ML 하드웨어 가속기');
  await expect(diagnostics).toContainText('API 설정');
  await expect(diagnostics).toContainText('그 일의 종류와 오류 코드를 기록합니다.');
  await expect(main).toContainText('대화의 소리와 글은 인터넷으로 보내지 않습니다.');
  await expect(main).toContainText('진단 기록에는 대화 글이 들어 있지 않습니다.');
  await expect(main).toContainText('앱은 안드로이드 자동 백업을 켜 두지 않습니다.');
  await expect(main.locator('h2')).toHaveText(['대화의 소리와 글', '번역 라이브러리가 보내는 정보', '기기에 저장하는 정보', '네트워크·광고·분석', '권한', '안내 변경', '문의']);
  await expect(main.locator('li')).toHaveCount(2);
  await expect(main.getByRole('link', { name: 'minusbetastudio@gmail.com' })).toHaveAttribute('href', 'mailto:minusbetastudio@gmail.com');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/privacy-tongyeokyo/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
