import crypto from 'node:crypto';
import { config } from './config.js';
import { hashPassword } from './auth.js';

export const ADMIN_USERNAME = 'oko_jjs_good';

/**
 * 관리자 계정이 없으면 만듭니다.
 * - 운영: ADMIN_INITIAL_PASSWORD 필수. 없으면 만들지 않고 경고합니다.
 * - 개발: 미설정 시 임시 비밀번호를 생성해 콘솔에 한 번 출력합니다.
 */
export async function ensureAdmin(store, { password = config.adminInitialPassword } = {}) {
  const existing = await store.findUserByUsername(ADMIN_USERNAME);
  if (existing) {
    if (existing.role !== 'admin') {
      console.warn(`[bootstrap] ${ADMIN_USERNAME} 계정이 관리자 역할이 아닙니다. DB에서 role='admin' 으로 확인하세요.`);
    }
    return { created: false, user: existing, password: null };
  }

  let initial = password;
  let generated = false;
  if (!initial) {
    if (config.isProduction) {
      console.warn('[bootstrap] 관리자 계정이 없습니다. ADMIN_INITIAL_PASSWORD 를 설정하거나 create-admin 을 실행하세요.');
      return { created: false, user: null, password: null };
    }
    initial = 'rcs-' + crypto.randomBytes(9).toString('base64url');
    generated = true;
  }

  const user = await store.createUser({
    username: ADMIN_USERNAME,
    passwordHash: await hashPassword(initial),
    role: 'admin',
    displayName: '지종소 (관리자)',
    freeTrialLimit: 2
  });

  console.log(`[bootstrap] 관리자 계정 생성: ${ADMIN_USERNAME} (역할 admin, 무제한 무료)`);
  if (generated) {
    console.log(`[bootstrap] 임시 비밀번호: ${initial}  ← 이 값은 다시 표시되지 않습니다. 로그인 후 변경하세요.`);
  }
  return { created: true, user, password: generated ? initial : null };
}
