import express from 'express';
import { config } from '../config.js';
import { asyncHandler, clientMeta } from '../http.js';
import { ApiError, badRequest, notFound } from '../errors.js';

const router = express.Router();

function safeHttpUrl(raw) {
  try {
    const url = new URL(String(raw));
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/* 활성 DA 배너 조회 (+ 노출 집계) */
router.get('/', asyncHandler(async (req, res) => {
  const placement = req.query.placement ? String(req.query.placement) : null;
  if (placement && !['recipe_footer', 'cost_footer', 'manual_sidebar'].includes(placement)) {
    throw badRequest('placement 값이 올바르지 않습니다.', 'INVALID_PLACEMENT');
  }
  const limit = Math.min(4, Math.max(1, Number(req.query.limit) || 2));
  const store = req.app.locals.store;
  const banners = (await store.listActiveBanners(placement)).slice(0, limit);

  if (banners.length) {
    try {
      await store.recordBannerImpressions(
        banners.map((b) => b.id),
        { userId: req.user?.id || null, ...clientMeta(req) }
      );
    } catch (err) {
      console.warn('[banners] impression failed', err.message);
    }
  }

  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    placement,
    banners: banners.map((b) => ({
      id: b.id,
      title: b.title,
      description: b.description,
      advertiserName: b.advertiserName,
      imageUrl: b.imageUrl,
      landingUrl: b.landingUrl,
      placement: b.placement,
      sponsored: true,
      disclosure: '광고'
    })),
    adInquiryEmail: config.adInquiryEmail
  });
}));

/* 클릭 추적 — 클라이언트가 landingUrl 로 이동 */
router.post('/:id/click', asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const result = await store.recordBannerClick(req.params.id, {
    userId: req.user?.id || null,
    ...clientMeta(req)
  });
  if (result.status === 'inactive') {
    throw new ApiError(410, 'BANNER_INACTIVE', '종료되었거나 비활성인 배너입니다.');
  }
  const landingUrl = safeHttpUrl(result.landingUrl);
  if (!landingUrl) throw new ApiError(502, 'BANNER_URL_INVALID', '배너 랜딩 URL이 올바르지 않습니다.');
  res.json({ ok: true, bannerId: result.bannerId, landingUrl });
}));

/* 클릭 추적 + 302 리다이렉트 (광고 이미지/링크 직접 연결용) */
router.get('/:id/go', asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const result = await store.recordBannerClick(req.params.id, {
    userId: req.user?.id || null,
    ...clientMeta(req)
  });
  if (result.status === 'inactive') {
    throw new ApiError(410, 'BANNER_INACTIVE', '종료되었거나 비활성인 배너입니다.');
  }
  const landingUrl = safeHttpUrl(result.landingUrl);
  if (!landingUrl) throw new ApiError(502, 'BANNER_URL_INVALID', '배너 랜딩 URL이 올바르지 않습니다.');
  res.redirect(302, landingUrl);
}));

export default router;
export { safeHttpUrl };
