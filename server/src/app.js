import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config, paymentMode } from './config.js';
import { attachUser } from './auth.js';
import { ApiError } from './errors.js';
import { coupangConfigured } from './lib/coupang.js';
import authRoutes from './routes/auth.js';
import recipeRoutes from './routes/recipes.js';
import paymentRoutes from './routes/payments.js';
import bannerRoutes from './routes/banners.js';
import linkRoutes from './routes/links.js';
import adminRoutes from './routes/admin.js';

const here = path.dirname(fileURLToPath(import.meta.url));

function cors(req, res, next) {
  const origin = req.get('origin');
  const allowed = config.corsOrigins;
  const allowAll = !config.isProduction && allowed.length === 0;

  if (origin && (allowAll || allowed.includes('*') || allowed.includes(origin))) {
    res.set('Access-Control-Allow-Origin', allowed.includes('*') ? '*' : origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, Idempotency-Key, X-Session-Id');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Max-Age', '600');
    res.set('Access-Control-Expose-Headers',
      'X-Access-Mode, X-Charged-KRW, X-Credit-Balance, X-Free-Trials-Used, Idempotency-Replayed, X-Request-Id');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  return next();
}

function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
}

export function createApp(store) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.locals.store = store;

  app.use(securityHeaders);
  app.use(cors);
  app.use((req, res, next) => {
    req.id = req.get('x-request-id') || crypto.randomUUID();
    res.set('X-Request-Id', req.id);
    // 유료·개인화 응답이 프록시/브라우저에 캐시되지 않도록 합니다.
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({
    limit: '100kb',
    verify: (req, res, buf) => { req.rawBody = buf.toString('utf8'); }
  }));

  app.get('/api/health', async (req, res) => {
    res.json({
      ok: true,
      service: 'recipe-cost-studio-server',
      version: '3.0.0',
      time: new Date().toISOString(),
      environment: config.nodeEnv,
      storage: store.constructor.name,
      payments: paymentMode(),
      coupangConfigured: coupangConfigured(),
      policy: {
        pricePerLookupKrw: config.pricePerLookupKrw,
        topupUnitKrw: config.topupUnitKrw,
        freeTrialLimit: config.freeTrialLimit
      }
    });
  });

  app.use(express.static(path.join(here, '..', 'public'), {
    maxAge: '7d',
    immutable: true,
    index: false,
    fallthrough: true
  }));

  app.use(attachUser);

  app.use('/api/auth', authRoutes);
  app.use('/api/recipes', recipeRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/banners', bannerRoutes);
  app.use('/api/links', linkRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, res) => {
    res.status(404).json({
      ok: false,
      error: { code: 'NOT_FOUND', message: `요청한 경로가 없습니다: ${req.method} ${req.path}` }
    });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ ...err.toJSON(), requestId: req.id });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_JSON', message: 'JSON 본문을 해석할 수 없습니다.' },
        requestId: req.id
      });
    }
    console.error('[error]', req.id, req.method, req.path, err);
    return res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: '서버 오류가 발생했습니다.' },
      requestId: req.id
    });
  });

  return app;
}
