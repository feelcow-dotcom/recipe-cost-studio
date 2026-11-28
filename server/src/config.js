import crypto from 'node:crypto';

function intEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) throw new Error(`${name} 값이 숫자가 아닙니다: ${raw}`);
  return n;
}

function boolEnv(name, fallback = false) {
  const raw = (process.env[name] || '').trim().toLowerCase();
  if (!raw) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw);
}

function listEnv(name) {
  return (process.env[name] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

let jwtSecret = process.env.JWT_SECRET || '';
if (!jwtSecret) {
  if (isProduction) {
    throw new Error('JWT_SECRET 이 없습니다. 운영 환경에서는 32자 이상의 무작위 값을 설정하세요.');
  }
  jwtSecret = crypto.randomBytes(48).toString('base64url');
  console.warn('[config] JWT_SECRET 미설정 — 개발용 임시 키를 생성했습니다. 재시작하면 기존 토큰이 무효화됩니다.');
}
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET 은 32자 이상이어야 합니다.');
}

const paymentsMock = boolEnv('PAYMENTS_MOCK');
if (paymentsMock && isProduction) {
  throw new Error('PAYMENTS_MOCK=1 은 운영(NODE_ENV=production)에서 사용할 수 없습니다.');
}

const pricePerLookupKrw = intEnv('PRICE_PER_LOOKUP_KRW', 500);
const topupUnitKrw = intEnv('TOPUP_UNIT_KRW', 10000);
const minTopupKrw = intEnv('MIN_TOPUP_KRW', 10000);
const maxTopupKrw = intEnv('MAX_TOPUP_KRW', 1000000);

if (pricePerLookupKrw <= 0) throw new Error('PRICE_PER_LOOKUP_KRW 는 1 이상이어야 합니다.');
if (topupUnitKrw <= 0) throw new Error('TOPUP_UNIT_KRW 는 1 이상이어야 합니다.');
if (minTopupKrw < topupUnitKrw || minTopupKrw % topupUnitKrw !== 0) {
  throw new Error('MIN_TOPUP_KRW 는 TOPUP_UNIT_KRW 의 배수여야 합니다.');
}
if (maxTopupKrw < minTopupKrw || maxTopupKrw % topupUnitKrw !== 0) {
  throw new Error('MAX_TOPUP_KRW 는 TOPUP_UNIT_KRW 의 배수여야 합니다.');
}

export const config = {
  nodeEnv,
  isProduction,
  port: intEnv('PORT', 8080),
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:8080',
  corsOrigins: listEnv('CORS_ORIGINS'),
  trustProxy: boolEnv('TRUST_PROXY', false),

  jwtSecret,
  jwtIssuer: 'recipe-cost-studio',
  jwtAudience: 'recipe-cost-studio-app',
  jwtTtlSeconds: 12 * 60 * 60,

  databaseUrl: process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',

  pricePerLookupKrw,
  topupUnitKrw,
  minTopupKrw,
  maxTopupKrw,
  freeTrialLimit: intEnv('FREE_TRIAL_LIMIT', 2),

  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || '',

  toss: {
    clientKey: process.env.TOSS_CLIENT_KEY || '',
    secretKey: process.env.TOSS_SECRET_KEY || '',
    webhookSecret: process.env.TOSS_WEBHOOK_SECRET || '',
    successUrl: process.env.TOSS_SUCCESS_URL || '',
    failUrl: process.env.TOSS_FAIL_URL || ''
  },
  portone: {
    storeId: process.env.PORTONE_STORE_ID || '',
    channelKey: process.env.PORTONE_CHANNEL_KEY || '',
    apiSecret: process.env.PORTONE_API_SECRET || '',
    webhookSecret: process.env.PORTONE_WEBHOOK_SECRET || ''
  },
  paymentsMock,

  coupang: {
    accessKey: process.env.COUPANG_PARTNERS_ACCESS_KEY || '',
    secretKey: process.env.COUPANG_PARTNERS_SECRET_KEY || '',
    subId: process.env.COUPANG_PARTNERS_SUB_ID || 'rcs',
    rateLimitPerHour: intEnv('COUPANG_RATE_LIMIT_PER_HOUR', 10)
  },

  adInquiryEmail: process.env.AD_INQUIRY_EMAIL || 'ad@example.com'
};

export function paymentMode() {
  if (config.paymentsMock) return 'mock';
  if (config.toss.secretKey) return 'toss';
  if (config.portone.apiSecret) return 'portone';
  return 'unconfigured';
}
