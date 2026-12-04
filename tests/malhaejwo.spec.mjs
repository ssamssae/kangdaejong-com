import { test, expect } from '@playwright/test';

test('말해줘 /privacy-malhaejwo/ renders the on-device, speech and ads policy', async ({ page }) => {
  const response = await page.goto('/privacy-malhaejwo/');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('말해줘 개인정보 처리 안내');
  const main = page.locator('main');
  await expect(main).toContainText('운영자는 개인정보를 수집하지 않습니다.');
  await expect(main).toContainText('최근에 말한 문장 20개');
  await expect(main).toContainText('안드로이드의 음성 인식 서비스');
  await expect(main).toContainText('Google AdMob 배너 광고');
  await expect(main).toContainText('광고 제거 구매와 구매 복원은 Google Play가 처리합니다.');
  await expect(main).not.toContainText('iPhone');
  await expect(main).not.toContainText('iCloud');
  await expect(main).not.toContainText('App Store');
  await expect(main).toContainText('마이크와 음성 인식 권한은 마이크 버튼을 처음 누를 때만 요청합니다.');
  await expect(main).toContainText('운영자: 마이너스베타스튜디오 (대표 강대종)');
  // T-261204-099: 대상은 「1.0.0 이상」 꼴로 쓴다 — 「이상」 없는 낡은 판 표기가 돌아오면 실패한다.
  await expect(main).toContainText('적용일: 2026년 11월 1일 · 고친 날: 2026년 12월 5일 · 대상: Android 앱 1.0.0 이상 (com.ssamssae.malhaejwo)');
  await expect(main).not.toContainText(/대상: Android 앱 \d+\.\d+\.\d+(?!\d| 이상)/);
  await expect(main).toContainText('설치 뒤 광고를 쉬는 72시간을 재는 앱 설치 시각(1.0.1부터)');
  await expect(main).toContainText('1.0.1부터는 설치하고 처음 72시간 동안 광고를 요청하지 않습니다.');
  await expect(main).toContainText('설정의 ‘개인정보처리방침’은 바깥 브라우저로 이 안내를 엽니다.');
  // T-261204-113: 안내를 고치면 적용일은 두고 고친 날을 적는다 — 「적용일을 바꿉니다」가 돌아오면 실패한다.
  await expect(main).toContainText('앱 기능이나 정보 처리 방식이 바뀌면 이 안내를 고치고 고친 날을 적습니다.');
  await expect(main).not.toContainText('적용일을 바꿉니다');
  // T-261204-113: ‘리뷰 남기기’는 앱 코드에서 openStoreListing(스토어 앱 소개 화면)이다 — 평가 화면이라고 쓰면 실패한다.
  await expect(main).toContainText('설정의 ‘리뷰 남기기’는 스토어 앱의 말해줘 소개 화면을 열고,');
  await expect(main).not.toContainText('스토어의 평가 화면');
  await expect(main.getByRole('link', { name: 'minusbetastudio@gmail.com' })).toHaveAttribute('href', 'mailto:minusbetastudio@gmail.com');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kangdaejong.com/privacy-malhaejwo/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
