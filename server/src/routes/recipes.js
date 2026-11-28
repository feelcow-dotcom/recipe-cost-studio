import express from 'express';
import { config } from '../config.js';
import { requireAuth } from '../auth.js';
import {
  buildCatalog,
  buildFullPayload,
  buildTeaserPayload,
  parseRecipeQuery
} from '../access.js';
import { asyncHandler, idempotencyKey, requestHash, upgradeInfo } from '../http.js';
import { ApiError, badRequest, conflict, notFound } from '../errors.js';

const router = express.Router();
router.use(requireAuth);

function accessBase(extra) {
  return {
    pricePerLookupKrw: config.pricePerLookupKrw,
    topupUnitKrw: config.topupUnitKrw,
    ...extra
  };
}

function setAccessHeaders(res, access) {
  res.set('X-Access-Mode', access.mode);
  const chargedNow = access.chargedNowKrw !== undefined ? access.chargedNowKrw : access.chargedKrw;
  res.set('X-Charged-KRW', String(chargedNow || 0));
  if (access.balanceKrw !== null && access.balanceKrw !== undefined) {
    res.set('X-Credit-Balance', String(access.balanceKrw));
  }
  if (access.freeTrialsUsed !== undefined) {
    res.set('X-Free-Trials-Used', String(access.freeTrialsUsed));
  }
  if (access.replayed) res.set('Idempotency-Replayed', 'true');
}

function paymentRequired(res, code, message, wallet, user) {
  return res.status(402).json({
    ok: false,
    error: { code, message },
    wallet: { balanceKrw: wallet.balanceKrw },
    topup: upgradeInfo(wallet.balanceKrw, user.freeTrialsUsed, user.freeTrialLimit)
  });
}

router.get('/', asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const bundles = await store.listRecipeBundles();
  res.json({
    ok: true,
    recipes: buildCatalog(bundles),
    note: '목록은 메뉴명·1인분 원가 수준의 요약입니다. 전체 조회는 GET /api/recipes/:slug 로 500원이 차감됩니다.',
    policy: {
      pricePerLookupKrw: config.pricePerLookupKrw,
      topupUnitKrw: config.topupUnitKrw,
      freeTrialLimit: config.freeTrialLimit
    }
  });
}));

router.get('/:slug', asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const bundle = await store.getRecipeBundle(req.params.slug);
  if (!bundle) throw notFound('해당 레시피를 찾을 수 없습니다.', 'RECIPE_NOT_FOUND');

  const opts = parseRecipeQuery(req.query, bundle);
  const requestedMode = String(req.query.mode || 'auto');
  if (!['auto', 'full', 'preview'].includes(requestedMode)) {
    throw badRequest('mode 는 auto, full, preview 중 하나여야 합니다.', 'INVALID_MODE');
  }

  const user = req.user;
  if (user.role === 'admin') {
    const hash = requestHash({
      slug: bundle.recipe.slug,
      servings: opts.servings,
      purpose: opts.purpose,
      style: opts.style,
      source: opts.sourceMode,
      mode: 'admin'
    });
    const lookupId = await store.recordAdminLookup({
      userId: user.id,
      recipeId: bundle.recipe.id,
      requestHash: hash
    });
    const access = accessBase({
      mode: 'admin',
      unlimited: true,
      chargedKrw: 0,
      balanceKrw: null,
      freeTrialsUsed: user.freeTrialsUsed,
      freeTrialLimit: user.freeTrialLimit,
      lookupId
    });
    setAccessHeaders(res, access);
    return res.json(buildFullPayload(bundle, opts, access));
  }

  const clientKey = idempotencyKey(req, { required: true });
  const hash = requestHash({
    slug: bundle.recipe.slug,
    servings: opts.servings,
    purpose: opts.purpose,
    style: opts.style,
    source: opts.sourceMode,
    mode: requestedMode
  });

  const wallet = await store.getWallet(user.id);

  /* ---------- 접근 모드 결정 ---------- */
  let resolved = requestedMode;
  if (requestedMode === 'auto') {
    resolved = wallet.balanceKrw >= config.pricePerLookupKrw ? 'credit' : 'trial';
  }

  if (resolved === 'preview') resolved = 'trial';

  // full 요청은 무료 체험으로 대체하지 않습니다. 잔액이 모자라면 바로 402.
  if (requestedMode === 'full' && wallet.balanceKrw < config.pricePerLookupKrw) {
    return paymentRequired(res, 'INSUFFICIENT_CREDIT',
      '잔액이 부족합니다. 10,000원 단위로 충전한 뒤 전체 데이터를 조회하세요.',
      wallet, user);
  }

  const scopedKey = `lookup:${user.id}:${clientKey}:${resolved}`;

  /* ---------- 무료 체험: 15% 요약 ---------- */
  if (resolved === 'trial') {
    const result = await store.consumeFreeTrial({
      userId: user.id,
      recipeId: bundle.recipe.id,
      idempotencyKey: scopedKey,
      requestHash: hash
    });

    if (result.status === 'conflict') {
      throw conflict('같은 Idempotency-Key 로 다른 내용을 조회했습니다. 새 키로 요청하세요.',
        'IDEMPOTENCY_KEY_REUSED');
    }
    if (result.status === 'account_inactive') {
      throw new ApiError(403, 'ACCOUNT_INACTIVE', '사용할 수 없는 계정입니다.');
    }
    if (result.status === 'exhausted') {
      return paymentRequired(res, 'FREE_TRIAL_EXHAUSTED',
        '무료 체험 2회를 모두 사용했습니다. 10,000원 단위로 충전하면 조회 1회당 500원입니다.',
        wallet, { ...user, freeTrialsUsed: result.freeTrialsUsed, freeTrialLimit: result.freeTrialLimit });
    }

    const access = accessBase({
      mode: 'free_trial',
      chargedKrw: 0,
      balanceKrw: wallet.balanceKrw,
      freeTrialsUsed: result.freeTrialsUsed,
      freeTrialLimit: result.freeTrialLimit,
      summaryRatio: 0.15,
      replayed: result.status === 'replayed',
      lookupId: result.lookupId,
      idempotencyKey: clientKey
    });
    setAccessHeaders(res, access);
    return res.json(buildTeaserPayload(bundle, opts, access));
  }

  /* ---------- 유료 크레딧: 원자 차감 후 전체 ---------- */
  const result = await store.consumeCreditLookup({
    userId: user.id,
    recipeId: bundle.recipe.id,
    idempotencyKey: scopedKey,
    requestHash: hash,
    priceKrw: config.pricePerLookupKrw
  });

  if (result.status === 'conflict') {
    throw conflict('같은 Idempotency-Key 로 다른 내용을 조회했습니다. 새 키로 요청하세요.',
      'IDEMPOTENCY_KEY_REUSED');
  }
  if (result.status === 'wallet_not_found') {
    throw new ApiError(409, 'WALLET_NOT_FOUND', '크레딧 지갑이 없습니다. 고객센터에 문의하세요.');
  }
  if (result.status === 'insufficient') {
    return paymentRequired(res, 'INSUFFICIENT_CREDIT',
      '잔액이 부족합니다. 10,000원 단위로 충전한 뒤 다시 조회하세요.',
      { balanceKrw: result.balanceKrw ?? wallet.balanceKrw }, user);
  }

  const access = accessBase({
    mode: 'credit',
    chargedKrw: result.chargedKrw,
    balanceKrw: result.balanceKrw,
    chargedNowKrw: result.status === 'charged' ? result.chargedKrw : 0,
    replayed: result.status === 'replayed',
    freeTrialsUsed: user.freeTrialsUsed,
    freeTrialLimit: user.freeTrialLimit,
    lookupId: result.lookupId,
    idempotencyKey: clientKey
  });
  setAccessHeaders(res, access);
  return res.json(buildFullPayload(bundle, opts, access));
}));

export default router;
