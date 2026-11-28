import crypto from 'node:crypto';
import { config } from '../config.js';
import { ApiError, badRequest } from '../errors.js';

const TOSS_API = 'https://api.tosspayments.com';

export function tossConfigured() {
  return Boolean(config.toss.secretKey);
}

function authHeader() {
  return 'Basic ' + Buffer.from(`${config.toss.secretKey}:`, 'utf8').toString('base64');
}

async function tossFetch(path, options = {}) {
  const res = await fetch(TOSS_API + path, {
    ...options,
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      502,
      'TOSS_API_ERROR',
      payload?.message || '토스페이먼츠 API 호출에 실패했습니다.',
      { status: res.status, code: payload?.code || null }
    );
  }
  return payload;
}

export async function confirmTossPayment({ paymentKey, orderId, amountKrw }) {
  if (!tossConfigured()) {
    throw new ApiError(503, 'TOSS_NOT_CONFIGURED', '토스페이먼츠 시크릿 키가 설정되지 않았습니다.');
  }
  const payment = await tossFetch('/v1/payments/confirm', {
    method: 'POST',
    body: JSON.stringify({ paymentKey, orderId, amount: amountKrw })
  });
  if (payment.status !== 'DONE') {
    throw new ApiError(402, 'TOSS_NOT_PAID', `결제가 완료 상태가 아닙니다(${payment.status}).`, {
      status: payment.status
    });
  }
  if (Number(payment.totalAmount) !== Number(amountKrw) || payment.orderId !== orderId) {
    throw new ApiError(409, 'TOSS_AMOUNT_MISMATCH', '승인된 결제 금액·주문번호가 요청과 다릅니다.', {
      expectedAmountKrw: amountKrw,
      approvedAmountKrw: payment.totalAmount
    });
  }
  return payment;
}

export async function getTossPayment(paymentKey) {
  if (!tossConfigured()) {
    throw new ApiError(503, 'TOSS_NOT_CONFIGURED', '토스페이먼츠 시크릿 키가 설정되지 않았습니다.');
  }
  return tossFetch(`/v1/payments/${encodeURIComponent(paymentKey)}`);
}

/**
 * 토스 웹훅 서명 검증.
 * signed = HMAC-SHA256(secret, `${rawBody}:${transmissionTime}`) → base64
 * header = "v1:<base64>,v1:<base64>" (키 교체 중 2개 이상)
 */
export function verifyTossWebhook({ rawBody, transmissionTime, signatureHeader, secret = config.toss.webhookSecret, now = Date.now() }) {
  if (!secret) throw new ApiError(503, 'TOSS_WEBHOOK_NOT_CONFIGURED', '토스 웹훅 보안키가 설정되지 않았습니다.');
  if (!rawBody || !transmissionTime || !signatureHeader) throw badRequest('웹훅 서명 헤더가 없습니다.', 'WEBHOOK_SIGNATURE_MISSING');

  const sentAt = Date.parse(transmissionTime);
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > 5 * 60 * 1000) {
    throw new ApiError(401, 'WEBHOOK_TIMESTAMP_INVALID', '웹훅 전송 시각이 5분을 넘어 거부했습니다.');
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${rawBody}:${transmissionTime}`, 'utf8')
    .digest('base64');
  const expectedBuf = Buffer.from(expected, 'utf8');

  const signatures = String(signatureHeader)
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.replace(/^v1:/, ''));

  const ok = signatures.some((sig) => {
    const buf = Buffer.from(sig, 'utf8');
    return buf.length === expectedBuf.length && crypto.timingSafeEqual(buf, expectedBuf);
  });
  if (!ok) throw new ApiError(401, 'WEBHOOK_SIGNATURE_INVALID', '웹훅 서명이 올바르지 않습니다.');
  return true;
}
