import express from 'express';
import { requireAuth } from '../auth.js';
import { asyncHandler, rateLimit } from '../http.js';
import { badRequest } from '../errors.js';
import { COUPANG_DISCLOSURE, coupangConfigured, coupangRateStatus, createDeepLinks } from '../lib/coupang.js';

const router = express.Router();
router.use(requireAuth);

const linkLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyPrefix: 'coupang-link',
  keyFn: (req) => req.user?.id || req.ip
});

router.get('/coupang/status', (req, res) => {
  const rate = coupangRateStatus();
  res.json({
    ok: true,
    configured: coupangConfigured(),
    rateLimit: { used: rate.used, limit: rate.limit, remaining: rate.remaining },
    disclosure: COUPANG_DISCLOSURE,
    fallback: '키 미설정·호출 한도 초과·API 오류 시 일반 쿠팡 URL 을 그대로 반환합니다.'
  });
});

router.post('/coupang', linkLimiter, asyncHandler(async (req, res) => {
  const urls = req.body?.urls;
  if (!Array.isArray(urls)) {
    throw badRequest('urls 배열을 보내세요.', 'URLS_REQUIRED');
  }
  const subId = req.body?.subId ? String(req.body.subId) : undefined;
  const result = await createDeepLinks(urls, { subId });
  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    ...result,
    disclosure: COUPANG_DISCLOSURE
  });
}));

export default router;
