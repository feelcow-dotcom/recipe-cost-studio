import { config } from './config.js';
import { createApp } from './app.js';
import { MemoryStore } from './store/memory.js';
import { PgStore } from './store/pg.js';
import { loadSeed } from './seed.js';
import { ensureAdmin } from './bootstrap.js';

async function main() {
  let store;
  if (config.databaseUrl) {
    store = new PgStore(config.databaseUrl);
    await store.init();
    console.log('[db] PostgreSQL(Supabase) 연결 완료');
  } else {
    if (config.isProduction) {
      throw new Error('운영 환경에는 DATABASE_URL 이 필요합니다. 인메모리 저장소는 재시작 시 초기화됩니다.');
    }
    store = new MemoryStore(loadSeed());
    await store.init();
    console.log('[db] DATABASE_URL 미설정 — 인메모리 저장소로 시작합니다(개발 전용).');
  }

  const admin = await ensureAdmin(store);
  if (admin.created) {
    // 임시 비밀번호는 bootstrap 에서 한 번만 출력됩니다.
  }

  const app = createApp(store);
  const server = app.listen(config.port, () => {
    console.log(`\n레시피코스트 스튜디오 API  http://localhost:${config.port}`);
    console.log(`  health      GET  /api/health`);
    console.log(`  login       POST /api/auth/login`);
    console.log(`  recipes     GET  /api/recipes/:slug?servings=10&purpose=shop&style=standard`);
    console.log(`  topup       POST /api/payments/orders { amountKrw: 10000 }`);
    console.log(`  banners     GET  /api/banners?placement=recipe_footer`);
    console.log(`  정책: 조회 ${config.pricePerLookupKrw}원 · 충전 ${config.topupUnitKrw}원 단위`);
    console.log(`  결제 모드: ${config.paymentsMock ? 'MOCK(개발)' : '실결제 키 설정 여부에 따름'}\n`);
  });

  let closing = false;
  const shutdown = async (signal) => {
    if (closing) return;
    closing = true;
    console.log(`\n[shutdown] ${signal} 수신 — 서버를 정리합니다.`);
    server.close(async () => {
      try { await store.close(); } catch { /* noop */ }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
