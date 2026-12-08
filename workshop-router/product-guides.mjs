export const PRODUCT_BASE = '/product';
const COMPANY = 'https://kangdaejong.com';
const PUBLIC_ORIGIN = COMPANY + PRODUCT_BASE;
export const GUIDE_NAMES = ['claude','codex','cursor','grok'].map(engine => engine + '-telegram-bridge');
export const PRODUCT_PAGES = [PUBLIC_ORIGIN + '/', ...GUIDE_NAMES.map(name => PUBLIC_ORIGIN + '/' + name + '/')];
const UPSTREAM_ORIGIN = 'https://founder.kangdaejong.com';
const GUIDE_PATH = /^\/(claude|codex|cursor|grok)-telegram-bridge(?:\/|$)/;

function localResponse(request, body, status, extraHeaders = {}) {
  return new Response(request.method === 'HEAD' ? null : body, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': status === 200 ? 'public, max-age=300' : 'no-store',
      'x-content-type-options': 'nosniff',
      ...(status>=400?{'x-robots-tag':'noindex'}:{}),
      ...extraHeaders,
    },
  });
}

export function publicGuideLink(url) {
  const knownOrigin = [UPSTREAM_ORIGIN, 'https://ssamssae.github.io', 'https://product.kangdaejong.com'].includes(url.origin);
  return knownOrigin && GUIDE_PATH.test(url.pathname)
    ? PUBLIC_ORIGIN + url.pathname + url.search + url.hash
    : null;
}

export function rewriteProductHtml(html, url) {
  const canonical = url.origin + url.pathname.replace(/index\.html$/, '');
  return html.replace(
    /https:\/\/(?:ssamssae\.github\.io|founder\.kangdaejong\.com|product\.kangdaejong\.com)\/(claude|codex|cursor|grok)-telegram-bridge(?=[/?#"'\s<)]|$)/g,
    (_, engine) => `${PUBLIC_ORIGIN}/${engine}-telegram-bridge`,
  ).replace(
    /((?:href|src)=["'])\/(claude|codex|cursor|grok)-telegram-bridge(?=[/?#"'])/g,
    (_, attribute, engine) => `${attribute}${PRODUCT_BASE}/${engine}-telegram-bridge`,
  ).replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, '')
    .replace(/<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>/gi, '')
    .replace(/<\/head>/i, `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}"></head>`);
}

export async function handleProductRequest(request, fetchUpstream = fetch) {
  const url = new URL(request.url);
  if (url.origin !== COMPANY || !(url.pathname === PRODUCT_BASE || url.pathname.startsWith(PRODUCT_BASE + '/'))) return localResponse(request, 'Not found', 404);
  const path = url.pathname.slice(PRODUCT_BASE.length) || '/';
  if (!['GET', 'HEAD'].includes(request.method)) {
    return localResponse(request, 'Method not allowed', 405, { allow: 'GET, HEAD' });
  }
  if (url.pathname === PRODUCT_BASE || path === '/' || path === '/index.html') return Response.redirect(COMPANY + '/products/' + url.search, 301);
  if (path === '/sitemap.xml' || path === '/robots.txt') return Response.redirect(COMPANY + path, 301);
  if (!GUIDE_PATH.test(path)) {
    return localResponse(request, 'Not found', 404);
  }
  if (/^\/(claude|codex|cursor|grok)-telegram-bridge$/.test(path)) {
    return Response.redirect(PUBLIC_ORIGIN + path + '/' + url.search, 301);
  }
  if (/^\/(claude|codex|cursor|grok)-telegram-bridge\/index\.html$/.test(path)) return Response.redirect(PUBLIC_ORIGIN + path.replace(/index\.html$/, '') + url.search, 301);

  const upstreamUrl = UPSTREAM_ORIGIN + path + url.search;
  let upstream;
  try {
    // Construct a public read request; never forward visitor cookies or credentials.
    upstream = await fetchUpstream(upstreamUrl, {
      method: request.method,
      redirect: 'manual',
      headers: { accept: '*/*' },
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 300, '300-599': 0 } },
    });
  } catch {
    return localResponse(request, 'The guide is temporarily unavailable. Please try again.', 502);
  }

  if (upstream.status >= 300 && upstream.status < 400 && upstream.headers.has('location')) {
    let target;
    try {
      target = publicGuideLink(new URL(upstream.headers.get('location'), upstreamUrl));
    } catch { /* Malformed or off-site redirects must not escape the guide host. */ }
    return target
      ? new Response(null, { status: upstream.status, headers: { location: target, 'cache-control': 'no-store' } })
      : localResponse(request, 'The guide is temporarily unavailable. Please try again.', 502);
  }

  const headers = new Headers(upstream.headers);
  headers.delete('set-cookie');
  headers.set('cache-control', upstream.ok ? 'public, max-age=300' : 'no-store');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  const noBody = request.method === 'HEAD' || [204, 205, 304].includes(upstream.status);
  let body = noBody ? null : upstream.body;
  if (headers.get('content-type')?.includes('text/html')) {
    for (const header of ['content-length', 'content-encoding', 'etag', 'last-modified']) {
      headers.delete(header);
    }
    if (!noBody) {
      body = rewriteProductHtml(await upstream.text(), url);
    }
  }
  if (upstream.status === 404) headers.set('x-robots-tag', 'noindex');
  return new Response(body, { status: upstream.status, headers });
}

export default {
  fetch(request) {
    return handleProductRequest(request);
  },
};
