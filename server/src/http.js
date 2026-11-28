import crypto from 'node:crypto';
import { config } from './config.js';
import { badRequest, tooMany } from './errors.js';

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function idempotencyKey(req, { required = true } = {}) {
  const raw = req.get('idempotency-key');
  if (!raw) {
    if (required) {
      throw badRequest('Idempotency-Key 헤더가 필요합니다. 같은 조회를 재시도할 때 이중 차감을 막습니다.',
        'IDEMPOTENCY_KEY_REQUIRED');
    }
    return null;
  }
  const key = raw.trim();
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(key)) {
    throw badRequest('Idempotency-Key 는 8~128자의 영문·숫자·._:- 만 사용할 수 있습니다.',
      'IDEMPOTENCY_KEY_INVALID');
  }
  return key;
}

export function requestHash(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export function clientMeta(req) {
  const ip = req.ip || req.socket?.remoteAddress || '';
  return {
    sessionId: (req.get('x-session-id') || '').slice(0, 80) || null,
    ipHash: ip ? crypto.createHash('sha256').update(`${ip}|${config.jwtSecret}`).digest('hex').slice(0, 32) : null,
    userAgent: (req.get('user-agent') || '').slice(0, 300) || null
  };
}

export function publicUser(account) {
  if (!account) return null;
  const { user, profile, wallet } = account;
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    status: user.status,
    freeTrialsUsed: user.freeTrialsUsed,
    freeTrialLimit: user.freeTrialLimit,
    createdAt: user.createdAt,
    profile: profile
      ? {
          displayName: profile.displayName,
          businessName: profile.businessName,
          marketingOptIn: profile.marketingOptIn
        }
      : null,
    wallet: {
      balanceKrw: wallet.balanceKrw,
      lifetimeTopupKrw: wallet.lifetimeTopupKrw,
      lifetimeSpentKrw: wallet.lifetimeSpentKrw
    }
  };
}

export function upgradeInfo(balanceKrw, freeTrialsUsed = 0, freeTrialLimit = config.freeTrialLimit) {
  return {
    pricePerLookupKrw: config.pricePerLookupKrw,
    topupUnitKrw: config.topupUnitKrw,
    unitKrw: config.topupUnitKrw,
    minTopupKrw: config.minTopupKrw,
    maxTopupKrw: config.maxTopupKrw,
    balanceKrw,
    freeTrialsUsed,
    freeTrialLimit,
    ordersEndpoint: 'POST /api/payments/orders',
    message: '10,000원 단위로 충전하면 조회 1회당 500원으로 전체 데이터를 볼 수 있습니다.'
  };
}

/* 간단한 메모리 레이트 리미터 (단일 인스턴스 기준). 다중 인스턴스는 Redis 등으로 교체하세요. */
const buckets = new Map();
export function rateLimit({ windowMs, max, keyPrefix = 'rl', keyFn }) {
  return (req, res, next) => {
    const key = `${keyPrefix}:${keyFn ? keyFn(req) : req.ip}`;
    const now = Date.now();
    const list = (buckets.get(key) || []).filter((t) => t > now - windowMs);
    if (list.length >= max) return next(tooMany());
    list.push(now);
    buckets.set(key, list);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (!v.some((t) => t > now - windowMs)) buckets.delete(k);
      }
    }
    return next();
  };
}

export function validateUsername(username) {
  const value = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9_]{4,24}$/.test(value)) {
    throw badRequest('아이디는 영문 소문자·숫자·밑줄 4~24자여야 합니다.', 'INVALID_USERNAME');
  }
  return value;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8 || value.length > 128) {
    throw badRequest('비밀번호는 8~128자여야 합니다.', 'INVALID_PASSWORD');
  }
  return value;
}

export function parseAmount(value) {
  const n = Number(value);
  if (!Number.isInteger(n)) throw badRequest('금액은 정수여야 합니다.', 'INVALID_AMOUNT');
  return n;
}
