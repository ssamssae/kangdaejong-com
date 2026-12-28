// T-261228-026: 클라우드플레어 요금제는 주소 뒤 ? 를 기록하지 않는다.
// src 가 규칙 안이면 같은 주소의 /in/<src> 를 한 번 불러 경로 기록에 남긴다.
const SRC_VALUE = /^[A-Za-z0-9_-]{1,32}$/;

export function srcPath(search) {
  if (typeof search !== 'string') return null;
  const values = new URLSearchParams(search).getAll('src');
  if (values.length !== 1) return null;
  const raw = values[0];
  if (!SRC_VALUE.test(raw)) return null;
  return `/in/${raw.toLowerCase()}`;
}

export function pingSrc({ search, fetchFn } = {}) {
  const path = srcPath(search);
  if (!path) return Promise.resolve();
  const send = fetchFn ?? globalThis.fetch;
  try {
    return Promise.resolve(send(path, {
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      keepalive: true,
    })).then(() => undefined, () => undefined);
  } catch {
    return Promise.resolve();
  }
}
