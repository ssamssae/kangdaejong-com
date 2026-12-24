// T-261224-031: 브릿지 피드백 글 칸. 약속 = 지시서 brief.md 「정한 모양」(POST /api/reports).
// 실패하면 손님이 쓴 글을 지우지 않는다. 지우는 때는 201 을 받은 뒤 하나뿐이다.
const ENDPOINT = 'https://feedback.kangdaejong.com/api/reports';
const WAIT_MS = 15000;
const VERSION = /^\d{1,4}(?:\.\d{1,4}){1,3}$/;

const root = document.querySelector('[data-feedback]');
const find = (selector) => root.querySelector(selector);
const all = (selector) => [...root.querySelectorAll(selector)];
const form = find('form');
const text = find('[name="text"]');
const email = find('[name="email"]');
const submit = find('[type="submit"]');
let sending = false;

// 링크의 값. 정한 값이 아니면 보여 주지도 보내지도 않는다.
const link = new URLSearchParams(location.search);
for (const fact of all('[data-fact]')) {
  const value = link.get(fact.dataset.fact) ?? '';
  if (fact.dataset.fact === 'v') {
    if (!VERSION.test(value)) continue;
    fact.dataset.value = value;
    find('[data-version]').textContent = value;
  } else if (fact.dataset.value !== value) continue;
  fact.hidden = false;
  find('[data-facts]').hidden = false;
  fact.addEventListener('click', () => fact.setAttribute('aria-pressed', String(fact.getAttribute('aria-pressed') !== 'true')));
}
const factOf = (key) => all(`[data-fact="${key}"]`).find((fact) => !fact.hidden && fact.getAttribute('aria-pressed') === 'true')?.dataset.value ?? '';

function mark(input, wrong) {
  input.closest('.mb-field').classList.toggle('is-error', wrong);
  if (wrong) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function showFailure(name) {
  for (const line of all('[data-failed]')) line.hidden = line.dataset.failed !== name;
  find('[data-failed-mail]').hidden = !name;
}

function setSending(on) {
  sending = on;
  submit.disabled = on;
  find('[data-idle]').hidden = on;
  find('[data-busy]').hidden = !on;
}

function show(view) {
  for (const part of all('[data-view]')) part.hidden = part.dataset.view !== view;
  scrollTo(0, 0);
}

/** 보냈으면 빈 글, 못 보냈으면 까닭의 이름. */
async function send(report) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const { status } = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(report),
      signal: stop.signal,
    });
    return { 201: '', 400: 'refused', 403: 'forbidden', 429: 'limit' }[status] ?? 'down';
  } catch {
    return stop.signal.aborted ? 'silent' : 'down';
  } finally {
    clearTimeout(timer);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sending) return;
  showFailure('');
  const words = text.value.trim();
  mark(text, !words);
  mark(email, !email.validity.valid);
  const wrong = form.querySelector('[aria-invalid]');
  if (wrong) return wrong.focus();
  setSending(true);
  const failure = await send({
    text: words,
    email: email.value.trim(),
    v: factOf('v'),
    ai: factOf('ai'),
    m: factOf('m'),
    os: factOf('os'),
    lang: document.documentElement.lang === 'en' ? 'en' : 'ko',
    website: form.elements.website.value,
  });
  setSending(false);
  if (failure) {
    showFailure(failure);
    return submit.focus();
  }
  text.value = '';
  email.value = '';
  show('done');
  find('[data-view="done"]').focus();
});
for (const input of [text, email]) input.addEventListener('input', () => mark(input, false));
find('[data-again]').addEventListener('click', () => { show('write'); text.focus(); });
submit.disabled = false;
