/**
 * 저장소 인터페이스
 * - MemoryStore: 개발/테스트용. 재시작하면 초기화됩니다.
 * - PgStore: Supabase(PostgreSQL) 운영용. schema.sql 의 원자 함수를 호출합니다.
 *
 * 모든 메서드는 아래 형태의 값을 반환합니다.
 *  user          { id, username, role, status, freeTrialsUsed, freeTrialLimit, passwordHash? }
 *  wallet        { balanceKrw, lifetimeTopupKrw, lifetimeSpentKrw, updatedAt }
 *  bundle        { recipe, styles, benchmarks, market }
 */

export const STORE_METHODS = [
  'init',
  'findUserByUsername',
  'findUserById',
  'createUser',
  'getAccount',
  'touchLogin',
  'listRecipeBundles',
  'getRecipeBundle',
  'getWallet',
  'listLedger',
  'consumeCreditLookup',
  'consumeFreeTrial',
  'recordAdminLookup',
  'createTopup',
  'findTopupByOrderId',
  'applyTopup',
  'listActiveBanners',
  'listAllBanners',
  'createBanner',
  'recordBannerImpressions',
  'recordBannerClick',
  'close'
];
