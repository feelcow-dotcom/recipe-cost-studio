import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { unauthorized, forbidden } from './errors.js';

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

/* ---------------- password ---------------- */

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scryptAsync(password, salt, SCRYPT.keylen, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
    maxmem: 64 * 1024 * 1024
  });
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p,
    salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  try {
    const parts = String(stored || '').split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, N, r, p, saltB64, keyB64] = parts;
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(keyB64, 'base64');
    const key = await scryptAsync(password, salt, expected.length, {
      N: Number(N), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024
    });
    return key.length === expected.length && crypto.timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

/* ---------------- JWT (HS256) ---------------- */

const b64url = (value) => Buffer.from(value).toString('base64url');

function sign(data) {
  return crypto.createHmac('sha256', config.jwtSecret).update(data).digest('base64url');
}

export function issueToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: user.id,
    username: user.username,
    role: user.role,
    iss: config.jwtIssuer,
    aud: config.jwtAudience,
    iat: now,
    exp: now + config.jwtTtlSeconds
  };
  const head = b64url(JSON.stringify(header));
  const body = b64url(JSON.stringify(payload));
  return {
    token: `${head}.${body}.${sign(`${head}.${body}`)}`,
    expiresIn: config.jwtTtlSeconds,
    tokenType: 'Bearer'
  };
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') throw unauthorized('토큰이 없습니다.', 'TOKEN_MISSING');
  const parts = token.split('.');
  if (parts.length !== 3) throw unauthorized('토큰 형식이 올바르지 않습니다.', 'TOKEN_INVALID');

  const [head, body, signature] = parts;
  const expected = sign(`${head}.${body}`);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw unauthorized('토큰 서명이 올바르지 않습니다.', 'TOKEN_INVALID');
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw unauthorized('토큰을 해석할 수 없습니다.', 'TOKEN_INVALID');
  }

  const now = Math.floor(Date.now() / 1000);
  if (!payload || payload.iss !== config.jwtIssuer || payload.aud !== config.jwtAudience) {
    throw unauthorized('토큰 발급자가 올바르지 않습니다.', 'TOKEN_INVALID');
  }
  if (!payload.exp || payload.exp <= now) {
    throw unauthorized('토큰이 만료되었습니다. 다시 로그인하세요.', 'TOKEN_EXPIRED');
  }
  if (!payload.sub) throw unauthorized('토큰에 사용자 정보가 없습니다.', 'TOKEN_INVALID');
  return payload;
}

/* ---------------- middleware ---------------- */

function readBearer(req) {
  const header = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : '';
}

export async function attachUser(req, res, next) {
  const token = readBearer(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    const user = await req.app.locals.store.findUserById(payload.sub);
    if (!user || user.status !== 'active') {
      throw unauthorized('사용할 수 없는 계정입니다.', 'ACCOUNT_INACTIVE');
    }
    if (user.role !== payload.role) {
      // 권한이 바뀐 뒤 발급된 옛 토큰은 거부하고 재로그인을 유도합니다.
      throw unauthorized('권한 정보가 변경되었습니다. 다시 로그인하세요.', 'TOKEN_STALE');
    }
    req.user = user;
    return next();
  } catch (err) {
    // 공개 엔드포인트(로그인·배너 등)는 만료된 토큰이 있어도 동작해야 하므로
    // 여기서는 실패를 보류하고, 인증이 필요한 라우트에서만 401로 돌려보냅니다.
    req.authError = err;
    return next();
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(req.authError || unauthorized());
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(req.authError || unauthorized());
  if (req.user.role !== 'admin') return next(forbidden('관리자만 사용할 수 있습니다.'));
  return next();
}
