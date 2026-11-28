import express from 'express';
import { config, paymentMode } from '../config.js';
import { hashPassword, verifyPassword, issueToken, requireAuth } from '../auth.js';
import { asyncHandler, publicUser, rateLimit, validatePassword, validateUsername } from '../http.js';
import { ApiError, conflict, unauthorized } from '../errors.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'login',
  keyFn: (req) => `${req.ip}|${String(req.body?.username || '').toLowerCase()}`
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyPrefix: 'register'
});

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!username || !password) {
    throw new ApiError(400, 'CREDENTIALS_REQUIRED', '아이디와 비밀번호를 입력하세요.');
  }

  const store = req.app.locals.store;
  const found = await store.findUserByUsername(username);

  // 사용자가 없어도 비슷한 시간이 걸리도록 더미 검증을 수행합니다.
  const ok = found
    ? await verifyPassword(password, found.passwordHash)
    : await verifyPassword(password, 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAA==')
      .then(() => false);

  if (!found || !ok) {
    throw unauthorized('아이디 또는 비밀번호가 맞지 않습니다.', 'INVALID_CREDENTIALS');
  }
  if (found.status !== 'active') {
    throw unauthorized('사용할 수 없는 계정입니다. 고객센터에 문의하세요.', 'ACCOUNT_INACTIVE');
  }

  await store.touchLogin(found.id);
  const account = await store.getAccount(found.id);
  const token = issueToken(found);

  res.json({
    ok: true,
    ...token,
    user: publicUser(account),
    policy: {
      pricePerLookupKrw: config.pricePerLookupKrw,
      topupUnitKrw: config.topupUnitKrw,
      freeTrialLimit: config.freeTrialLimit
    }
  });
}));

router.post('/register', registerLimiter, asyncHandler(async (req, res) => {
  const username = validateUsername(req.body?.username);
  const password = validatePassword(req.body?.password);
  const displayName = req.body?.displayName ? String(req.body.displayName).trim().slice(0, 60) : null;
  const marketingOptIn = Boolean(req.body?.marketingOptIn);

  const store = req.app.locals.store;
  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await store.createUser({
      username,
      passwordHash,
      role: 'user',
      displayName,
      freeTrialLimit: Math.min(2, config.freeTrialLimit)
    });
  } catch (err) {
    if (err.code === 'USERNAME_TAKEN' || err.code === '23505') {
      throw conflict('이미 사용 중인 아이디입니다.', 'USERNAME_TAKEN');
    }
    throw err;
  }

  if (marketingOptIn) {
    // 프로필 업데이트는 선택 사항. 실패해도 가입은 유지합니다.
    try {
      if (store.pool) {
        await store.pool.query(`update public.profiles set marketing_opt_in = true where user_id = $1`, [user.id]);
      } else if (store.profiles) {
        const profile = store.profiles.get(user.id);
        if (profile) profile.marketingOptIn = true;
      }
    } catch { /* noop */ }
  }

  const account = await store.getAccount(user.id);
  const token = issueToken(user);
  res.status(201).json({
    ok: true,
    ...token,
    user: publicUser(account),
    policy: {
      pricePerLookupKrw: config.pricePerLookupKrw,
      topupUnitKrw: config.topupUnitKrw,
      freeTrialLimit: config.freeTrialLimit
    }
  });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const store = req.app.locals.store;
  const account = await store.getAccount(req.user.id);
  const ledger = await store.listLedger(req.user.id, 20);
  res.json({
    ok: true,
    user: publicUser(account),
    ledger: ledger.map((e) => ({
      id: e.id,
      kind: e.kind,
      amountKrw: e.amountKrw,
      balanceAfterKrw: e.balanceAfterKrw,
      memo: e.memo,
      createdAt: e.createdAt
    })),
    policy: {
      pricePerLookupKrw: config.pricePerLookupKrw,
      topupUnitKrw: config.topupUnitKrw,
      minTopupKrw: config.minTopupKrw,
      maxTopupKrw: config.maxTopupKrw,
      freeTrialLimit: config.freeTrialLimit,
      paymentMode: paymentMode()
    }
  });
}));

router.post('/logout', requireAuth, (req, res) => {
  // JWT 는 무상태입니다. 클라이언트가 토큰을 폐기하면 됩니다.
  // 즉시 무효화가 필요하면 users.token_version 을 추가해 검증하세요.
  res.status(204).end();
});

export default router;
