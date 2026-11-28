#!/usr/bin/env node
/**
 * Supabase(PostgreSQL)에 스키마 데이터를 넣습니다.
 *   1) Supabase SQL Editor 에서 schema.sql 실행
 *   2) DATABASE_URL=... ADMIN_INITIAL_PASSWORD=... npm run seed
 */
import { config } from '../src/config.js';
import { PgStore } from '../src/store/pg.js';
import { loadSeed } from '../src/seed.js';
import { ensureAdmin } from '../src/bootstrap.js';

if (!config.databaseUrl) {
  console.error('DATABASE_URL 이 필요합니다. Supabase 연결 문자열을 .env 에 넣으세요.');
  process.exit(1);
}

const store = new PgStore(config.databaseUrl);
try {
  await store.init();
  const seed = loadSeed();
  console.log('[seed] 레시피/식자재/맛집/배너 데이터 입력 중…');
  await store.importSeed(seed);
  const admin = await ensureAdmin(store);
  const bundles = await store.listRecipeBundles();
  const banners = await store.listAllBanners();
  console.log(`[seed] 완료 — 레시피 ${bundles.length}개, 배너 ${banners.length}개`);
  if (admin.created) {
    console.log(`[seed] 관리자 ${admin.user.username} 생성 완료 (role=${admin.user.role})`);
  } else if (!config.adminInitialPassword) {
    console.log('[seed] 관리자 계정이 이미 있거나 ADMIN_INITIAL_PASSWORD 가 없어 새로 만들지 않았습니다.');
  }
} catch (err) {
  console.error('[seed] 실패', err);
  process.exitCode = 1;
} finally {
  await store.close();
}
