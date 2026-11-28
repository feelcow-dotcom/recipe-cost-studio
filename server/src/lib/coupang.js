import crypto from 'node:crypto';
import { config } from '../config.js';
import { ApiError, badRequest } from '../errors.js';

export const COUPANG_DISCLOSURE =
  '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

export const COUPANG_DEEPLINK_PATH = '/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink';
const COUPANG_API_HOST = 'https://api-gateway.coupang.com';
const ALLOWED_HOSTS = new Set(['www.coupang.com', 'm.coupang.com', 'link.coupang.com', 'coupang.com']);

export function coupangConfigured() {
  return Boolean(config.coupang.accessKey && config.coupang.secretKey);
}

/** 쿠팡 오픈API CEA 서명 (UTC yyMMdd'T'HHmmss'Z') */
export function buildAuthorization({ method, path, query = '', accessKey, secretKey, now = new Date() }) {
  const pad = (n) => String(n).padStart(2, '0');
  const datetime = pad(now.getUTCFullYear() % 100) + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) +
    'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
  const message = datetime + method.toUpperCase() + path + query;
  const signature = crypto.createHmac('sha256', secretKey).update(message).digest('hex');
  return {
    datetime,
    signature,
    header: `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`
  };
}

export function normalizeCoupangUrl(raw) {
  let url;
  try {
    url = new URL(String(raw).trim());
  } catch {
    throw badRequest('쿠팡 URL 형식이 올바르지 않습니다.', 'INVALID_COUPANG_URL', { url: raw });
  }
  if (url.protocol !== 'https:') {
    throw badRequest('쿠팡 URL 은 https 여야 합니다.', 'INVALID_COUPANG_URL', { url: raw });
  }
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) {
    throw badRequest('쿠팡 도메인만 딥링크로 변환할 수 있습니다.', 'COUPANG_HOST_NOT_ALLOWED', {
      host: url.hostname
    });
  }
  url.hash = '';
  return url.toString();
}

/* 아웃바운드 호출 제한 — 파트너스 초기 계정은 시간당 호출 수가 매우 적습니다. */
const callTimes = [];
export function coupangRateStatus(now = Date.now()) {
  const windowStart = now - 60 * 60 * 1000;
  while (callTimes.length && callTimes[0] <= windowStart) callTimes.shift();
  return {
    used: callTimes.length,
    limit: config.coupang.rateLimitPerHour,
    remaining: Math.max(0, config.coupang.rateLimitPerHour - callTimes.length)
  };
}

function fallbackItems(urls, reason) {
  return urls.map((originalUrl) => ({
    originalUrl,
    landingUrl: originalUrl,
    shortenUrl: null,
    tracked: false,
    reason
  }));
}

/**
 * 쿠팡 상품/검색 URL → 파트너스 딥링크.
 * 키 미설정/호출 제한/API 오류 시 일반 링크로 폴백하고, 응답에 대가성 문구를 항상 포함합니다.
 */
export async function createDeepLinks(urls, { subId } = {}) {
  if (!Array.isArray(urls) || urls.length === 0) {
    throw badRequest('변환할 쿠팡 URL 을 1개 이상 보내세요.', 'URLS_REQUIRED');
  }
  if (urls.length > 20) {
    throw badRequest('한 번에 최대 20개 URL 까지 변환할 수 있습니다.', 'TOO_MANY_URLS');
  }

  const normalized = urls.map(normalizeCoupangUrl);

  if (!coupangConfigured()) {
    return {
      partner: false,
      degraded: true,
      reason: 'COUPANG_KEYS_NOT_CONFIGURED',
      items: fallbackItems(normalized, 'COUPANG_KEYS_NOT_CONFIGURED'),
      disclosure: COUPANG_DISCLOSURE,
      note: '쿠팡 파트너스 키가 설정되지 않아 일반 링크로 반환했습니다. 수수료는 발생하지 않습니다.'
    };
  }

  const rate = coupangRateStatus();
  if (rate.remaining <= 0) {
    return {
      partner: false,
      degraded: true,
      reason: 'COUPANG_RATE_LIMITED',
      items: fallbackItems(normalized, 'COUPANG_RATE_LIMITED'),
      disclosure: COUPANG_DISCLOSURE,
      note: `시간당 호출 한도(${rate.limit}회)에 도달해 일반 링크로 반환했습니다.`
    };
  }

  const cleanSubId = String(subId || config.coupang.subId || 'rcs')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 40) || 'rcs';

  const { header } = buildAuthorization({
    method: 'POST',
    path: COUPANG_DEEPLINK_PATH,
    accessKey: config.coupang.accessKey,
    secretKey: config.coupang.secretKey
  });

  callTimes.push(Date.now());

  let response;
  let payload;
  try {
    response = await fetch(COUPANG_API_HOST + COUPANG_DEEPLINK_PATH, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        Authorization: header
      },
      body: JSON.stringify({ coupangUrls: normalized, subId: cleanSubId }),
      signal: AbortSignal.timeout(15000)
    });
    payload = await response.json().catch(() => ({}));
  } catch (err) {
    return {
      partner: false,
      degraded: true,
      reason: 'COUPANG_API_UNAVAILABLE',
      items: fallbackItems(normalized, 'COUPANG_API_UNAVAILABLE'),
      disclosure: COUPANG_DISCLOSURE,
      note: '쿠팡 파트너스 API 호출에 실패해 일반 링크로 반환했습니다.'
    };
  }

  const rCode = String(payload?.rCode ?? '0');
  if (!response.ok || rCode !== '0') {
    return {
      partner: false,
      degraded: true,
      reason: 'COUPANG_API_ERROR',
      items: fallbackItems(normalized, 'COUPANG_API_ERROR'),
      disclosure: COUPANG_DISCLOSURE,
      note: `쿠팡 파트너스 API 오류(${response.status}/${rCode})로 일반 링크로 반환했습니다.`,
      upstreamMessage: payload?.rMessage || null
    };
  }

  const data = Array.isArray(payload.data) ? payload.data : [];
  const items = normalized.map((originalUrl, index) => {
    const hit = data.find((d) => d.originalUrl === originalUrl) || data[index];
    if (!hit) {
      return { originalUrl, landingUrl: originalUrl, shortenUrl: null, tracked: false, reason: 'NO_LINK_RETURNED' };
    }
    return {
      originalUrl,
      landingUrl: hit.shortenUrl || hit.landingUrl || originalUrl,
      shortenUrl: hit.shortenUrl || null,
      tracked: Boolean(hit.shortenUrl || hit.landingUrl)
    };
  });

  return {
    partner: true,
    degraded: false,
    reason: null,
    items,
    disclosure: COUPANG_DISCLOSURE,
    subId: cleanSubId
  };
}

export function assertCoupangResponseSafe(result) {
  if (!result || !Array.isArray(result.items)) {
    throw new ApiError(502, 'COUPANG_BAD_RESPONSE', '쿠팡 응답을 해석할 수 없습니다.');
  }
  return result;
}
