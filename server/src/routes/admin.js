import express from 'express';
import { requireAdmin } from '../auth.js';
import { asyncHandler } from '../http.js';
import { badRequest } from '../errors.js';
import { safeHttpUrl } from './banners.js';

const router = express.Router();
router.use(requireAdmin);

router.get('/banners', asyncHandler(async (req, res) => {
  const banners = await req.app.locals.store.listAllBanners();
  res.json({
    ok: true,
    banners: banners.map((b) => ({
      ...b,
      ctr: b.impressionsCount ? Math.round((b.clicksCount / b.impressionsCount) * 10000) / 100 : 0
    }))
  });
}));

router.post('/banners', asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.landingUrl) {
    throw badRequest('title 과 landingUrl 은 필수입니다.', 'BANNER_FIELDS_REQUIRED');
  }
  const landingUrl = safeHttpUrl(body.landingUrl);
  if (!landingUrl) throw badRequest('landingUrl 은 http(s) 주소여야 합니다.', 'INVALID_LANDING_URL');
  const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
  if (imageUrl && !imageUrl.startsWith('/') && !safeHttpUrl(imageUrl)) {
    throw badRequest('imageUrl 은 / 경로 또는 http(s) 주소여야 합니다.', 'INVALID_IMAGE_URL');
  }
  const placement = body.placement || 'recipe_footer';
  if (!['recipe_footer', 'cost_footer', 'manual_sidebar'].includes(placement)) {
    throw badRequest('placement 값이 올바르지 않습니다.', 'INVALID_PLACEMENT');
  }

  const banner = await req.app.locals.store.createBanner({
    title: String(body.title).slice(0, 120),
    description: body.description ? String(body.description).slice(0, 300) : null,
    advertiserName: body.advertiserName ? String(body.advertiserName).slice(0, 80) : null,
    imageUrl,
    landingUrl,
    placement,
    isActive: body.isActive !== false,
    weight: Number.isFinite(Number(body.weight)) ? Number(body.weight) : 100,
    startsAt: body.startsAt || null,
    endsAt: body.endsAt || null
  });
  res.status(201).json({ ok: true, banner });
}));

export default router;
