// T-261226-166: 쉼표클럽 노래 목록 — 대종님 12/26 「홈페이지에 쉼표클럽 전곡 플레이리스트 배너는 왜없냐」·「쉼표클럽도 따로 목록으로 빼줘」.
// 곡·길이·주소는 유튜브 @쉼표클럽 의 재생목록 「쉼표클럽 전곡」에서 읽은 값이다. 앨범 묶음과 앨범 안 곡 순서는 음원 유통에 낸 신청서와 같다.
// 음원 서비스(스포티파이 등)는 일곱 장 모두 심사 중이다. 나오면 그 앨범에 들을 수 있는 곳을 더하고 STREAMING_PENDING 을 고친다.
export const CHECKED_AT = '2026-12-27';
const list = (id) => `https://www.youtube.com/playlist?list=${id}`;
export const PLAYLIST_ALL = list('PLTwQJQtt5sKQ');
export const CHANNEL_URL = 'https://www.youtube.com/@쉼표클럽';
export const STREAMING_PENDING = true;

export const ALBUMS = [
  { key: 'rest', title: '오늘은 쉼표', artist: '쉼표클럽', note: '퇴근하고 쉴 때 듣는 노래', songs: [
    ['q6D3vjxI4-M', '야식은 죄가 없어', '2:34'], ['5xpjbZhcoy4', '충전 중', '2:12'], ['FAzdCHKxmqE', '다음 생엔 고양이', '2:18']] },
  { key: 'year', title: '올해도 수고했어', artist: '쉼표클럽', note: '일하는 한 해를 담은 노래', songs: [
    ['DgX1GHijNdk', '먼저 일어나 보겠습니다', '2:36'], ['VQr8HcINkZU', '전기장판 크리스마스', '2:47'], ['VeVXpssVg50', '사흘마다 새해', '2:14'], ['JwddF4BWhso', '월급이 왔다 갔다', '3:04'], ['5GgUEhJobgQ', '내 월요일은 수요일', '2:32']] },
  { key: 'beta', title: '베타 버전', artist: '패치노트', note: '힙합', songs: [
    ['zaRLXIWNVi4', '베타 버전', '1:57'], ['-yxsySPff5I', '현관문은 DLC', '1:28'], ['2IwJmOxBXwk', '알림 0개', '2:09']] },
  { key: 'curious', title: '하나도 안 궁금해', artist: '새침데기', note: '댄스', songs: [
    ['DK4D89f1FMY', '하나도 안 궁금해', '2:09'], ['SijYc9_ZSwU', '1도 안 서운해', '2:32']] },
  { key: 'ctrl', title: 'Ctrl + Party', artist: 'Hotkey Friday', note: '영어 노래', songs: [['Aai_Css5Kis', 'Ctrl + Party', '2:43']] },
  { key: 'zeroichi', title: 'ゼロイチの恋 (0과 1의 사랑)', artist: 'イチレイ', note: '일본어 노래', songs: [['eZ_iLu7jBEA', 'ゼロイチの恋 (0과 1의 사랑)', '3:26']] },
  { key: 'adventure', title: '모험의 시작', artist: '작은 모험 악단', note: '가사 없는 연주곡', songs: [
    ['L5pjte72E7Q', '모험의 시작', '1:59'], ['uvhX17p2dio', '지도를 펼치면', '2:00'], ['ZcYIz6U5DtE', '성 아래 마을', '2:00'], ['h-Qn3nMLC3Q', '첫 번째 전투', '1:59'], ['T41Ao8QJ3Yg', '얼음 성의 마지막 문', '2:00']] },
].map((a) => ({ ...a, songs: a.songs.map(([id, title, length]) => ({ id, title, length, href: `https://www.youtube.com/watch?v=${id}` })) }));

export const songCount = ALBUMS.reduce((sum, a) => sum + a.songs.length, 0);
export const MORE_LISTS = [
  { title: '일하는 우리를 위한 노래', count: 5, href: list('PLdy1fpq8hiSs') },
  { title: '「오늘은 쉼표」 뮤직비디오', count: 5, href: list('PLahw8FkRzeQ8') },
  { title: '가사 영상 모음', count: 4, href: list('PLDCs9YaNQVtc') },
];
