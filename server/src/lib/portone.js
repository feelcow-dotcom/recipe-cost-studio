import crypto from 'node:crypto';
import { config } from '../config.js';
import { ApiError, badRequest } from '../errors.js';

const PORTONE_API = 'https://api.portone.io';

export function portoneConfigured() {
  return Boolean(config.portone.apiSecret);
}

export async function getPortonePayment(paymentId) {
  if (!portoneConfigured()) {
    throw new ApiError(503, 'PORTONE_NOT_CONFIGURED', '포트원 API 시크릿이 설정되지 않았습니다.');
  }
  const res = await fetch(`${PORTONE_API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `PortOne ${config.portone.apiSecret}` },
    signal: AbortSignal.timeout(15000)
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(502, 'PORTONE_API_ERROR', payload?.message || '포트원 결제 조회에 실패했습니다.', {
      status: res.status
    });
  }
  return payload;
}

export function portoneTotalAmount(payment) {
  const total = payment?.amount?.total;
  return total === undefined ? null : Number(total);
}

/**
 * 포트원 V2 웹훅(Standard Webhooks) 서명 검증.
 * signed = HMAC-SHA256(base64decode(secret without whsec_), `${webhook-id}.${webhook-timestamp}.${body}`)
 * header = "v1,<base64>" (여러 개는 공백 또는 쉼표 구분)
 */
export function verifyPortoneWebhook({ rawBody, headers, secret = config.portone.webhookSecret, now = Date.now() }) {
  if (!secret) throw new ApiError(503, 'PORTONE_WEBHOOK_NOT_CONFIGURED', '포트원 웹훅 시크릿이 설정되지 않았습니다.');
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatureHeader = headers['webhook-signature'];
  if (!id || !timestamp || !signatureHeader) {
    throw badRequest('웹훅 서명 헤더가 없습니다.', 'WEBHOOK_SIGNATURE_MISSING');
  }

  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 5 * 60) {
    throw new ApiError(401, 'WEBHOOK_TIMESTAMP_INVALID', '웹훅 타임스탬프가 5분을 넘어 거부했습니다.');
  }

  const key = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64');
  const expected = crypto
    .createHmac('sha256', key)
    .update(`${id}.${timestamp}.${rawBody}`, 'utf8')
    .digest('base64');
  const expectedBuf = Buffer.from(expected, 'utf8');

  const entries = String(signatureHeader)
    .trim()
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const ok = entries.some((entry) => {
    // Standard Webhooks: "v1,<base64>" 토큰이 공백으로 여러 개 올 수 있습니다.
    const comma = entry.indexOf(',');
    const colon = entry.indexOf(':');
    const splitAt = comma >= 0 ? comma : colon;
    const version = splitAt >= 0 ? entry.slice(0, splitAt) : 'v1';
    const sig = splitAt >= 0 ? entry.slice(splitAt + 1) : entry;
    if (version !== 'v1' || !sig) return false;
    const buf = Buffer.from(sig, 'utf8');
    return buf.length === expectedBuf.length && crypto.timingSafeEqual(buf, expectedBuf);
  });

  if (!ok) throw new ApiError(401, 'WEBHOOK_SIGNATURE_INVALID', '웹훅 서명이 올바르지 않습니다.');
  return true;
}
