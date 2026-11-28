import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { MemoryStore } from '../src/store/memory.js';
import { loadSeed } from '../src/seed.js';
import { ensureAdmin } from '../src/bootstrap.js';
import { createApp } from '../src/app.js';
import { COUPANG_DISCLOSURE } from '../src/lib/coupang.js';

let server;
let base;
let store;
const ctx = {};

async function api(path, { method = 'GET', token, body, headers = {}, redirect = 'follow' } = {}) {
  const res = await fetch(base + path, {
    method,
    redirect,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* text response */ }
  return { status: res.status, body: json, text, headers: res.headers };
}

async function register(username, password = 'test-password-123') {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: { username, password, displayName: username }
  });
  assert.equal(res.status, 201, res.text);
  return res.body.token;
}

async function login(username, password) {
  const res = await api('/api/auth/login', { method: 'POST', body: { username, password } });
  return res;
}

const key = (suffix) => `test-key-${suffix}-${crypto.randomBytes(4).toString('hex')}`;

before(async () => {
  process.env.NODE_ENV = 'test';
  store = new MemoryStore(loadSeed());
  await store.init();
  await ensureAdmin(store, { password: 'admin-test-password' });
  const app = createApp(store);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('health: 저장소·정책·연동 상태를 노출한다', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.policy.pricePerLookupKrw, 500);
  assert.equal(res.body.policy.topupUnitKrw, 10000);
  assert.equal(res.body.payments, 'mock');
  assert.equal(res.body.coupangConfigured, false);
});

test('auth: 관리자 로그인·일반 회원 가입·잘못된 비밀번호', async () => {
  const admin = await login('oko_jjs_good', 'admin-test-password');
  assert.equal(admin.status, 200, admin.text);
  assert.equal(admin.body.user.role, 'admin');
  assert.ok(admin.body.token);
  ctx.adminToken = admin.body.token;

  const bad = await login('oko_jjs_good', 'wrong-password');
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error.code, 'INVALID_CREDENTIALS');

  ctx.userToken = await register('trial_user');
  const me = await api('/api/auth/me', { token: ctx.userToken });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.role, 'user');
  assert.equal(me.body.user.wallet.balanceKrw, 0);
  assert.equal(me.body.user.freeTrialsUsed, 0);
  assert.equal(me.body.user.freeTrialLimit, 2);
  assert.equal(me.body.ledger.length, 0);
});

test('recipes: 인증 없이는 조회할 수 없다', async () => {
  const res = await api('/api/recipes/bossam');
  assert.equal(res.status, 401);
});

test('무료 체험: 15% 요약 → 2회 소진 후 402', async () => {
  const k1 = key('trial1');
  const first = await api(`/api/recipes/bossam?servings=10&purpose=shop&style=standard&mode=preview`, {
    token: ctx.userToken,
    headers: { 'Idempotency-Key': k1 }
  });
  assert.equal(first.status, 200, first.text);
  assert.equal(first.body.access.mode, 'free_trial');
  assert.equal(first.body.access.summaryRatio, 0.15);
  assert.equal(first.body.access.freeTrialsUsed, 1);
  assert.equal(first.body.access.chargedKrw, 0);
  assert.equal(first.body.ingredients.length, 3);
  assert.ok(first.body.perPersonCostKrw > 0);
  assert.equal(first.body.process, undefined);
  assert.equal(first.body.benchmarks, undefined);
  assert.equal(first.body.market, undefined);
  assert.ok(first.body.locked.fields.includes('process'));
  assert.ok(first.body.locked.hiddenIngredientCount > 0);

  // 같은 키 재시도 → 차감도, 체험 횟수 증가도 없음
  const replay = await api(`/api/recipes/bossam?servings=10&purpose=shop&style=standard&mode=preview`, {
    token: ctx.userToken,
    headers: { 'Idempotency-Key': k1 }
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.access.freeTrialsUsed, 1);
  assert.equal(replay.headers.get('idempotency-replayed'), 'true');

  // 같은 키로 다른 레시피 → 409
  const conflict = await api(`/api/recipes/gamjatang?servings=10&purpose=shop&style=standard&mode=preview`, {
    token: ctx.userToken,
    headers: { 'Idempotency-Key': k1 }
  });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.error.code, 'IDEMPOTENCY_KEY_REUSED');

  const second = await api(`/api/recipes/gamjatang?mode=preview`, {
    token: ctx.userToken,
    headers: { 'Idempotency-Key': key('trial2') }
  });
  assert.equal(second.status, 200, second.text);
  assert.equal(second.body.access.freeTrialsUsed, 2);

  const third = await api(`/api/recipes/jeyuk?mode=preview`, {
    token: ctx.userToken,
    headers: { 'Idempotency-Key': key('trial3') }
  });
  assert.equal(third.status, 402, third.text);
  assert.equal(third.body.error.code, 'FREE_TRIAL_EXHAUSTED');
  assert.equal(third.body.topup.unitKrw, 10000);

  const me = await api('/api/auth/me', { token: ctx.userToken });
  assert.equal(me.body.user.freeTrialsUsed, 2);
});

test('결제: 10,000원 단위 검증 → 주문 → 승인(멱등) → 지갑 반영', async () => {
  ctx.payToken = await register('pay_user');

  const badUnit = await api('/api/payments/orders', {
    method: 'POST', token: ctx.payToken, body: { amountKrw: 15000 }
  });
  assert.equal(badUnit.status, 400);
  assert.equal(badUnit.body.error.code, 'INVALID_TOPUP_UNIT');

  const badMin = await api('/api/payments/orders', {
    method: 'POST', token: ctx.payToken, body: { amountKrw: 5000 }
  });
  assert.equal(badMin.status, 400);

  const order = await api('/api/payments/orders', {
    method: 'POST', token: ctx.payToken, body: { amountKrw: 10000 }
  });
  assert.equal(order.status, 201, order.text);
  assert.equal(order.body.amountKrw, 10000);
  assert.equal(order.body.creditsKrw, 10000);
  assert.equal(order.body.status, 'pending');
  ctx.orderId = order.body.orderId;

  const confirm = await api('/api/payments/confirm', {
    method: 'POST', token: ctx.payToken,
    body: { orderId: ctx.orderId, amountKrw: 10000, paymentKey: 'mock_payment_key_1' }
  });
  assert.equal(confirm.status, 200, confirm.text);
  assert.equal(confirm.body.wallet.balanceKrw, 10000);

  const replay = await api('/api/payments/confirm', {
    method: 'POST', token: ctx.payToken,
    body: { orderId: ctx.orderId, amountKrw: 10000, paymentKey: 'mock_payment_key_1' }
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.replayed, true);
  assert.equal(replay.body.wallet.balanceKrw, 10000);

  const wrongAmount = await api('/api/payments/confirm', {
    method: 'POST', token: ctx.payToken,
    body: { orderId: ctx.orderId, amountKrw: 20000, paymentKey: 'mock_payment_key_1' }
  });
  assert.equal(wrongAmount.status, 409);

  const me = await api('/api/auth/me', { token: ctx.payToken });
  assert.equal(me.body.user.wallet.balanceKrw, 10000);
  assert.equal(me.body.ledger.filter((e) => e.kind === 'topup').length, 1);
});

test('유료 조회: 500원 차감·전체 데이터·멱등 재요청 무차감', async () => {
  const k = key('paid1');
  const first = await api('/api/recipes/bossam?servings=10&purpose=shop&style=chef&source=auto', {
    token: ctx.payToken,
    headers: { 'Idempotency-Key': k }
  });
  assert.equal(first.status, 200, first.text);
  assert.equal(first.body.access.mode, 'credit');
  assert.equal(first.body.access.chargedKrw, 500);
  assert.equal(first.body.access.balanceKrw, 9500);
  assert.equal(first.headers.get('x-access-mode'), 'credit');
  assert.equal(first.headers.get('x-credit-balance'), '9500');
  assert.ok(first.body.ingredients.length >= 3);
  assert.ok(first.body.process.home.prep.length > 0);
  assert.ok(first.body.process.shop.prep.length > 0);
  assert.ok(first.body.benchmarks.length > 0);
  assert.ok(first.body.market.keyword.total > 0);
  assert.ok(first.body.pricing.perPersonKrw > 0);
  assert.ok(first.body.pricing.costRatePct !== null);
  assert.equal(first.body.affiliate.disclosure, COUPANG_DISCLOSURE);

  const replay = await api('/api/recipes/bossam?servings=10&purpose=shop&style=chef&source=auto', {
    token: ctx.payToken,
    headers: { 'Idempotency-Key': k }
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.access.replayed, true);
  assert.equal(replay.body.access.balanceKrw, 9500);
  assert.equal(replay.headers.get('idempotency-replayed'), 'true');

  const me = await api('/api/auth/me', { token: ctx.payToken });
  assert.equal(me.body.user.wallet.balanceKrw, 9500);
  assert.equal(me.body.ledger.filter((e) => e.kind === 'lookup_charge').length, 1);
});

test('잔액 소진: 500원 × 19회 후 402 + 충전 안내', async () => {
  // 현재 9,500원 → 19회면 0원
  for (let i = 0; i < 19; i += 1) {
    const res = await api('/api/recipes/gamjatang', {
      token: ctx.payToken,
      headers: { 'Idempotency-Key': key(`drain-${i}`) }
    });
    assert.equal(res.status, 200, `${i}: ${res.text}`);
  }
  const me = await api('/api/auth/me', { token: ctx.payToken });
  assert.equal(me.body.user.wallet.balanceKrw, 0);

  const blocked = await api('/api/recipes/gamjatang?mode=full', {
    token: ctx.payToken,
    headers: { 'Idempotency-Key': key('drain-final') }
  });
  assert.equal(blocked.status, 402, blocked.text);
  assert.equal(blocked.body.error.code, 'INSUFFICIENT_CREDIT');
  assert.equal(blocked.body.topup.pricePerLookupKrw, 500);
  assert.equal(blocked.body.topup.topupUnitKrw, 10000);
  assert.equal(blocked.body.wallet.balanceKrw, 0);
});

test('자동 모드: 잔액이 없고 무료 체험이 남아 있으면 15% 요약으로 응답한다', async () => {
  const res = await api('/api/recipes/jeyuk', {
    token: ctx.payToken,
    headers: { 'Idempotency-Key': key('auto-trial') }
  });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.access.mode, 'free_trial');
  assert.equal(res.body.ingredients.length, 3);
});

test('관리자: Idempotency-Key 없이도 무제한 전체 데이터', async () => {
  const res = await api('/api/recipes/bossam?servings=100&purpose=shop&style=standard', {
    token: ctx.adminToken
  });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.access.mode, 'admin');
  assert.equal(res.body.access.unlimited, true);
  assert.equal(res.body.access.chargedKrw, 0);
  assert.ok(res.body.ingredients.length > 3);
  assert.ok(res.body.process.shop.cook.length > 0);
  assert.ok(res.body.market.seasonIndex.length === 12);
});

test('DA 배너: 활성 조회·노출 집계·클릭 추적·302', async () => {
  const before = await api('/api/admin/banners', { token: ctx.adminToken });
  const initial = before.body.banners.reduce((s, b) => s + b.impressionsCount, 0);

  const list = await api('/api/banners?placement=recipe_footer&limit=2', { token: ctx.payToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.banners.length, 2);
  assert.equal(list.body.banners[0].sponsored, true);

  const after = await api('/api/admin/banners', { token: ctx.adminToken });
  const total = after.body.banners.reduce((s, b) => s + b.impressionsCount, 0);
  assert.equal(total, initial + 2);

  const bannerId = list.body.banners[0].id;
  const click = await api(`/api/banners/${bannerId}/click`, { method: 'POST', token: ctx.payToken });
  assert.equal(click.status, 200, click.text);
  assert.ok(click.body.landingUrl.startsWith('https://'));

  const go = await api(`/api/banners/${bannerId}/go`, { token: ctx.payToken, redirect: 'manual' });
  assert.equal(go.status, 302);
  assert.ok(go.headers.get('location').startsWith('https://'));

  const missing = await api(`/api/banners/${crypto.randomUUID()}/click`, { method: 'POST', token: ctx.payToken });
  assert.equal(missing.status, 410);

  const stats = await api('/api/admin/banners', { token: ctx.adminToken });
  const clicked = stats.body.banners.find((b) => b.id === bannerId);
  assert.equal(clicked.clicksCount, 2);
  assert.ok(clicked.ctr > 0);
});

test('쿠팡 파트너스: 키 미설정 시 일반 링크 폴백 + 필수 문구', async () => {
  const status = await api('/api/links/coupang/status', { token: ctx.payToken });
  assert.equal(status.status, 200);
  assert.equal(status.body.configured, false);

  const res = await api('/api/links/coupang', {
    method: 'POST', token: ctx.payToken,
    body: { urls: ['https://www.coupang.com/np/search?q=%EB%B3%B4%EC%8C%88'] }
  });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.partner, false);
  assert.equal(res.body.degraded, true);
  assert.equal(res.body.items[0].tracked, false);
  assert.equal(res.body.disclosure, COUPANG_DISCLOSURE);
  assert.ok(res.body.items[0].landingUrl.startsWith('https://www.coupang.com/'));

  const bad = await api('/api/links/coupang', {
    method: 'POST', token: ctx.payToken,
    body: { urls: ['https://evil.example.com/product'] }
  });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'COUPANG_HOST_NOT_ALLOWED');
});

test('권한: 일반 회원은 관리자 API에 접근할 수 없다', async () => {
  const res = await api('/api/admin/banners', { token: ctx.payToken });
  assert.equal(res.status, 403);
});

test('웹훅(토스): 서명 검증·멱등 충전', async () => {
  const token = await register('webhook_user');
  const order = await api('/api/payments/orders', {
    method: 'POST', token, body: { amountKrw: 10000, provider: 'toss' }
  });
  assert.equal(order.status, 201, order.text);

  const body = JSON.stringify({
    eventType: 'PAYMENT_STATUS_CHANGED',
    data: {
      orderId: order.body.orderId,
      paymentKey: 'mock_webhook_key',
      status: 'DONE',
      totalAmount: 10000
    }
  });
  const transmissionTime = new Date().toISOString();
  const signature = crypto
    .createHmac('sha256', process.env.TOSS_WEBHOOK_SECRET)
    .update(`${body}:${transmissionTime}`)
    .digest('base64');

  const wrong = await api('/api/payments/webhook/toss', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'tosspayments-webhook-transmission-time': transmissionTime,
      'tosspayments-webhook-signature': 'v1:AAAA'
    },
    body: undefined
  });
  // body 없이 보낸 경우 JSON 파싱/서명 중 하나로 4xx
  assert.ok([400, 401].includes(wrong.status));

  const res = await fetch(base + '/api/payments/webhook/toss', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'tosspayments-webhook-transmission-time': transmissionTime,
      'tosspayments-webhook-signature': `v1:${signature}`
    },
    body
  });
  assert.equal(res.status, 200);

  const me = await api('/api/auth/me', { token });
  assert.equal(me.body.user.wallet.balanceKrw, 10000);

  // 같은 웹훅 재전송 → 추가 충전 없음
  const again = await fetch(base + '/api/payments/webhook/toss', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'tosspayments-webhook-transmission-time': transmissionTime,
      'tosspayments-webhook-signature': `v1:${signature}`
    },
    body
  });
  assert.equal(again.status, 200);
  const me2 = await api('/api/auth/me', { token });
  assert.equal(me2.body.user.wallet.balanceKrw, 10000);
});

test('웹훅(포트원): Standard Webhooks 서명·멱등 충전', async () => {
  const token = await register('portone_user');
  const order = await api('/api/payments/orders', {
    method: 'POST', token, body: { amountKrw: 20000, provider: 'portone' }
  });
  assert.equal(order.status, 201, order.text);

  const body = JSON.stringify({
    type: 'Transaction.Paid',
    timestamp: new Date().toISOString(),
    data: { paymentId: order.body.orderId, status: 'PAID' }
  });
  const id = 'msg_test_1';
  const ts = String(Math.floor(Date.now() / 1000));
  const keyBytes = Buffer.from(process.env.PORTONE_WEBHOOK_SECRET.replace(/^whsec_/, ''), 'base64');
  const sig = crypto.createHmac('sha256', keyBytes)
    .update(`${id}.${ts}.${body}`)
    .digest('base64');

  const res = await fetch(base + '/api/payments/webhook/portone', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'webhook-id': id,
      'webhook-timestamp': ts,
      'webhook-signature': `v1,${sig}`
    },
    body
  });
  assert.equal(res.status, 200);

  const me = await api('/api/auth/me', { token });
  assert.equal(me.body.user.wallet.balanceKrw, 20000);
});

test('레시피 목록은 요약만 반환한다', async () => {
  const res = await api('/api/recipes', { token: ctx.payToken });
  assert.equal(res.status, 200);
  assert.equal(res.body.recipes.length, 5);
  assert.ok(res.body.recipes.every((r) => r.perPersonCostKrw > 0));
  assert.ok(res.body.recipes.every((r) => r.ingredients === undefined));
});
