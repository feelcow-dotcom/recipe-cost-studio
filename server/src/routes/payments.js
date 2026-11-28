import express from 'express';
import crypto from 'node:crypto';
import { config, paymentMode } from '../config.js';
import { requireAuth } from '../auth.js';
import { asyncHandler, parseAmount, upgradeInfo } from '../http.js';
import { ApiError, badRequest, conflict, notFound } from '../errors.js';
import { confirmTossPayment, getTossPayment, verifyTossWebhook } from '../lib/toss.js';
import { getPortonePayment, portoneTotalAmount, verifyPortoneWebhook } from '../lib/portone.js';

const router = express.Router();

function orderId() {
  const rand = crypto.randomBytes(6).toString('hex');
  return `rcs_${Date.now().toString(36)}_${rand}`;
}

function orderName(amountKrw) {
  return `레시피코스트 크레딧 ${amountKrw.toLocaleString('ko-KR')}원`;
}

function validateTopupAmount(raw) {
  const amount = parseAmount(raw);
  if (amount < config.minTopupKrw || amount > config.maxTopupKrw) {
    throw badRequest(
      `충전 금액은 ${config.minTopupKrw.toLocaleString('ko-KR')}원 ~ ${config.maxTopupKrw.toLocaleString('ko-KR')}원입니다.`,
      'INVALID_TOPUP_AMOUNT',
      { unitKrw: config.topupUnitKrw }
    );
  }
  if (amount % config.topupUnitKrw !== 0) {
    throw badRequest(`${config.topupUnitKrw.toLocaleString('ko-KR')}원 단위로만 충전할 수 있습니다.`,
      'INVALID_TOPUP_UNIT', { unitKrw: config.topupUnitKrw });
  }
  return amount;
}

router.get('/policy', (req, res) => {
  res.json({
    ok: true,
    pricePerLookupKrw: config.pricePerLookupKrw,
    topupUnitKrw: config.topupUnitKrw,
    minTopupKrw: config.minTopupKrw,
    maxTopupKrw: config.maxTopupKrw,
    paymentMode: paymentMode(),
    providers: {
      toss: Boolean(config.toss.clientKey && config.toss.secretKey),
      portone: Boolean(config.portone.storeId && config.portone.channelKey && config.portone.apiSecret)
    }
  });
});

/* ---------------- 주문 생성 ---------------- */
router.post('/orders', requireAuth, asyncHandler(async (req, res) => {
  const amountKrw = validateTopupAmount(req.body?.amountKrw ?? config.topupUnitKrw);
  const requested = req.body?.provider ? String(req.body.provider) : null;
  if (requested && !['toss', 'portone'].includes(requested)) {
    throw badRequest('provider 는 toss 또는 portone 입니다.', 'INVALID_PROVIDER');
  }

  let provider = requested;
  if (!provider) {
    if (paymentMode() === 'mock') provider = 'toss';
    else if (config.toss.secretKey) provider = 'toss';
    else if (config.portone.apiSecret) provider = 'portone';
    else provider = 'toss';
  }

  const configured = provider === 'toss'
    ? Boolean(config.toss.clientKey && config.toss.secretKey)
    : Boolean(config.portone.storeId && config.portone.channelKey && config.portone.apiSecret);

  if (!configured && !config.paymentsMock) {
    throw new ApiError(503, 'PAYMENTS_NOT_CONFIGURED',
      '결제 수단이 아직 설정되지 않았습니다. 서버 .env 의 토스/포트원 키를 확인하세요.');
  }

  const store = req.app.locals.store;
  const id = orderId();
  const topup = await store.createTopup({
    userId: req.user.id,
    provider,
    orderId: id,
    amountKrw,
    creditsKrw: amountKrw
  });

  const common = {
    ok: true,
    orderId: topup.orderId,
    amountKrw: topup.amountKrw,
    creditsKrw: topup.creditsKrw,
    orderName: orderName(topup.amountKrw),
    status: topup.status,
    mock: config.paymentsMock,
    confirmEndpoint: 'POST /api/payments/confirm'
  };

  if (provider === 'toss') {
    return res.status(201).json({
      ...common,
      provider: 'toss',
      clientKey: config.toss.clientKey || null,
      successUrl: config.toss.successUrl || null,
      failUrl: config.toss.failUrl || null
    });
  }

  return res.status(201).json({
    ...common,
    provider: 'portone',
    storeId: config.portone.storeId || null,
    channelKey: config.portone.channelKey || null,
    paymentId: topup.orderId
  });
}));

/* ---------------- 결제 승인 ---------------- */
router.post('/confirm', requireAuth, asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const id = String(req.body?.orderId || '');
  const amountKrw = parseAmount(req.body?.amountKrw);
  const paymentKey = req.body?.paymentKey ? String(req.body.paymentKey) : null;

  const topup = await store.findTopupByOrderId(id);
  if (!topup || topup.userId !== req.user.id) {
    throw notFound('주문을 찾을 수 없습니다.', 'ORDER_NOT_FOUND');
  }
  if (topup.amountKrw !== amountKrw) {
    throw conflict('주문 금액과 승인 요청 금액이 다릅니다.', 'ORDER_AMOUNT_MISMATCH', {
      orderAmountKrw: topup.amountKrw,
      requestedAmountKrw: amountKrw
    });
  }
  if (topup.status === 'paid') {
    const wallet = await store.getWallet(req.user.id);
    return res.json({
      ok: true,
      replayed: true,
      status: 'paid',
      topupId: topup.id,
      amountKrw: topup.amountKrw,
      wallet: { balanceKrw: wallet.balanceKrw }
    });
  }
  if (!['pending', 'failed'].includes(topup.status)) {
    throw conflict(`이미 ${topup.status} 상태인 주문입니다.`, 'ORDER_INVALID_STATE');
  }

  let providerPayload;
  if (config.paymentsMock) {
    providerPayload = {
      mock: true,
      paymentKey: paymentKey || `mock_${topup.orderId}`,
      status: 'DONE',
      totalAmount: topup.amountKrw
    };
  } else if (topup.provider === 'toss') {
    if (!paymentKey) throw badRequest('paymentKey 가 필요합니다.', 'PAYMENT_KEY_REQUIRED');
    providerPayload = await confirmTossPayment({
      paymentKey,
      orderId: topup.orderId,
      amountKrw: topup.amountKrw
    });
  } else if (topup.provider === 'portone') {
    const payment = await getPortonePayment(topup.orderId);
    if (payment.status !== 'PAID') {
      throw new ApiError(402, 'PORTONE_NOT_PAID', `결제가 완료 상태가 아닙니다(${payment.status}).`, {
        status: payment.status
      });
    }
    if (portoneTotalAmount(payment) !== topup.amountKrw) {
      throw conflict('포트원 결제 금액이 주문 금액과 다릅니다.', 'PORTONE_AMOUNT_MISMATCH', {
        orderAmountKrw: topup.amountKrw,
        paidAmountKrw: portoneTotalAmount(payment)
      });
    }
    providerPayload = payment;
  } else {
    throw new ApiError(503, 'PAYMENTS_NOT_CONFIGURED', '결제 수단이 설정되지 않았습니다.');
  }

  const applied = await store.applyTopup({
    provider: topup.provider,
    orderId: topup.orderId,
    paymentKey: paymentKey || providerPayload.paymentKey || null,
    amountKrw: topup.amountKrw,
    raw: providerPayload
  });

  if (applied.status === 'amount_mismatch' || applied.status === 'invalid_state' || applied.status === 'order_not_found') {
    throw conflict('충전 반영에 실패했습니다. 고객센터에 문의하세요.', 'TOPUP_APPLY_FAILED', applied);
  }

  res.json({
    ok: true,
    replayed: applied.status === 'replayed',
    status: 'paid',
    topupId: applied.topupId || topup.id,
    amountKrw: topup.amountKrw,
    wallet: { balanceKrw: applied.balanceKrw }
  });
}));

/* ---------------- 웹훅: 토스 ---------------- */
router.post('/webhook/toss', asyncHandler(async (req, res) => {
  const rawBody = req.rawBody || '';
  verifyTossWebhook({
    rawBody,
    transmissionTime: req.get('tosspayments-webhook-transmission-time'),
    signatureHeader: req.get('tosspayments-webhook-signature')
  });

  const event = req.body || {};
  const data = event.data || {};
  // 결제 상태 변경 외 이벤트는 무시합니다.
  if (!data.orderId || data.status !== 'DONE') {
    return res.json({ ok: true, ignored: true });
  }

  const store = req.app.locals.store;
  const topup = await store.findTopupByOrderId(data.orderId);
  if (!topup) return res.json({ ok: true, ignored: 'unknown_order' });

  // 개발/테스트: 외부 결제 조회 없이 웹훅 멱등 처리만 검증합니다.
  if (config.paymentsMock) {
    await store.applyTopup({
      provider: topup.provider,
      orderId: topup.orderId,
      paymentKey: data.paymentKey || `mock_${topup.orderId}`,
      amountKrw: topup.amountKrw,
      raw: data
    });
    return res.json({ ok: true, mock: true });
  }

  // 본문 금액을 그대로 믿지 않고 결제 조회 API로 교차 확인합니다.
  const payment = await getTossPayment(data.paymentKey || topup.paymentKey);
  if (payment.status !== 'DONE' || payment.orderId !== topup.orderId ||
      Number(payment.totalAmount) !== topup.amountKrw) {
    console.warn('[webhook/toss] verification mismatch', {
      orderId: topup.orderId,
      status: payment.status,
      totalAmount: payment.totalAmount
    });
    return res.status(409).json({ ok: false, error: { code: 'PAYMENT_MISMATCH' } });
  }

  await store.applyTopup({
    provider: 'toss',
    orderId: topup.orderId,
    paymentKey: payment.paymentKey,
    amountKrw: topup.amountKrw,
    raw: payment
  });

  res.json({ ok: true });
}));

/* ---------------- 웹훅: 포트원 ---------------- */
router.post('/webhook/portone', asyncHandler(async (req, res) => {
  const rawBody = req.rawBody || '';
  verifyPortoneWebhook({ rawBody, headers: req.headers });

  const event = req.body || {};
  if (event.type !== 'Transaction.Paid') {
    return res.json({ ok: true, ignored: true });
  }
  const paymentId = event.data?.paymentId;
  if (!paymentId) return res.json({ ok: true, ignored: 'no_payment_id' });

  const store = req.app.locals.store;
  const topup = await store.findTopupByOrderId(paymentId);
  if (!topup) return res.json({ ok: true, ignored: 'unknown_order' });

  if (config.paymentsMock) {
    await store.applyTopup({
      provider: topup.provider,
      orderId: topup.orderId,
      paymentKey: paymentId,
      amountKrw: topup.amountKrw,
      raw: event.data || {}
    });
    return res.json({ ok: true, mock: true });
  }

  const payment = await getPortonePayment(paymentId);
  if (payment.status !== 'PAID' || portoneTotalAmount(payment) !== topup.amountKrw) {
    console.warn('[webhook/portone] verification mismatch', {
      paymentId,
      status: payment.status,
      amount: portoneTotalAmount(payment)
    });
    return res.status(409).json({ ok: false, error: { code: 'PAYMENT_MISMATCH' } });
  }

  await store.applyTopup({
    provider: 'portone',
    orderId: topup.orderId,
    paymentKey: paymentId,
    amountKrw: topup.amountKrw,
    raw: payment
  });

  res.json({ ok: true });
}));

export default router;
