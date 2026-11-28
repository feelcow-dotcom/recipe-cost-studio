#!/usr/bin/env node
/**
 * 관리자 계정(oko_jjs_good)을 만들거나 비밀번호를 재설정합니다.
 *
 *   DATABASE_URL=... ADMIN_PASSWORD='새비밀번호' npm run create-admin
 *
 * ADMIN_PASSWORD 를 주지 않으면 무작위 20자 비밀번호를 만들어 한 번만 출력합니다.
 * 이미 계정이 있으면 기본적으로 아무 것도 하지 않습니다(덮어쓰지 않음).
 * 재설정하려면 RESET=1 을 함께 지정하세요.
 */
import crypto from 'node:crypto';
import { config } from '../src/config.js';
import { PgStore } from '../src/store/pg.js';
import { ADMIN_USERNAME } from '../src/bootstrap.js';
import { hashPassword } from '../src/auth.js';

if (!config.databaseUrl) {
  console.error('DATABASE_URL 이 필요합니다.');
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(15).toString('base64url').slice(0, 20);
const reset = process.env.RESET === '1';

const store = new PgStore(config.databaseUrl);
try {
  await store.init();
  const existing = await store.findUserByUsername(ADMIN_USERNAME);

  if (existing && !reset) {
    console.log(`${ADMIN_USERNAME} 계정이 이미 있습니다(role=${existing.role}). 비밀번호를 바꾸려면 RESET=1 을 붙이세요.`);
    process.exit(0);
  }

  if (!existing) {
    await store.createUser({
      username: ADMIN_USERNAME,
      passwordHash: await hashPassword(password),
      role: 'admin',
      displayName: '지종소 (관리자)',
      freeTrialLimit: 2
    });
    console.log(`${ADMIN_USERNAME} 관리자 계정을 만들었습니다.`);
  } else {
    await store.pool.query(
      `update public.users set password_hash = $1, role = 'admin', status = 'active', updated_at = now()
        where lower(username) = lower($2)`,
      [await hashPassword(password), ADMIN_USERNAME]
    );
    console.log(`${ADMIN_USERNAME} 비밀번호를 재설정하고 role=admin 으로 맞췄습니다.`);
  }
  console.log(`비밀번호: ${password}`);
  console.log('※ 이 값은 다시 표시되지 않습니다. 안전한 곳에 보관하세요.');
} catch (err) {
  console.error('[create-admin] 실패', err);
  process.exitCode = 1;
} finally {
  await store.close();
}
