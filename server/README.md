# 레시피코스트 스튜디오 — 3단계 실서비스 백엔드

1단계 프로토타입(`../`)에 **실제 서버 인증·선불 크레딧·충전 결제·쿠팡 파트너스 딥링크·DA 배너**를 붙이는 백엔드입니다.

- 런타임: Node.js 20.11+ (개발/검증은 Node 22)
- HTTP: Express 4
- DB: Supabase(PostgreSQL). `DATABASE_URL` 이 없으면 **인메모리 저장소**로 뜹니다(개발/테스트 전용).
- 결제: 토스페이먼츠 결제 승인 + 웹훅, 포트원 V2 웹훅. `PAYMENTS_MOCK=1` 이면 실제 PG 호출 없이 로컬 검증.
- 쿠팡: 파트너스 오픈API `deeplink` (CEA HMAC-SHA256). 키가 없으면 일반 링크 폴백.

```
server/
├── server.js                  진입점 (`npm start`)
├── schema.sql                 Supabase 스키마 + 원자 처리 함수 + RLS
├── src/
│   ├── index.js               서버 부트스트랩(저장소 선택, 관리자 보장)
│   ├── app.js                 Express 앱(보안 헤더·CORS·라우팅·에러)
│   ├── config.js              환경변수/정책 검증
│   ├── auth.js                scrypt 비밀번호 + HS256 JWT + 미들웨어
│   ├── access.js              무료 15% 요약 / 전체 데이터 / 원가 계산
│   ├── http.js                멱등키·요청 해시·레이트리밋·검증
│   ├── store/{memory,pg}.js   저장소 어댑터
│   ├── lib/{coupang,toss,portone}.js
│   └── routes/{auth,recipes,payments,banners,links,admin}.js
├── scripts/build-seed.mjs     ../data.js·restaurants.js → src/data/seed.json
├── scripts/seed.mjs           Supabase에 레시피·맛집·배너 입력
├── scripts/create-admin.mjs   관리자 생성/비밀번호 재설정
├── public/ads/*.jpg           DA 배너 예시 이미지
└── test/api.test.js           node:test 통합 테스트 15건
```

---

## 1. 빠른 시작 (로컬, 인메모리)

```bash
cd server
cp .env.example .env
# JWT_SECRET 은 32자 이상으로 채우세요. 없으면 개발용 임시 키가 생성됩니다.
npm install
npm run build:seed      # 프로토타입 데이터 → src/data/seed.json
npm start
```

- 관리자 계정 `oko_jjs_good` 이 없으면 시작 시 자동 생성됩니다.
  - `ADMIN_INITIAL_PASSWORD` 가 있으면 그 값, 없으면(개발) 임시 비밀번호를 **콘솔에 한 번** 출력합니다.
  - 운영에서는 `ADMIN_INITIAL_PASSWORD` 를 반드시 설정하거나 `npm run create-admin` 을 쓰세요.
- `http://localhost:8080/api/health` 로 상태를 확인합니다.

## 2. Supabase 연결

1. Supabase 프로젝트 → SQL Editor 에서 `schema.sql` 전체 실행.
2. Project Settings → Database → Connection string(URI)을 `DATABASE_URL` 에 넣습니다.
3. 시드 입력:

```bash
DATABASE_URL='postgresql://...' ADMIN_INITIAL_PASSWORD='강한비밀번호' npm run seed
```

`schema.sql` 은 모든 테이블에 RLS를 켜고 `anon`/`authenticated` 권한을 회수합니다. 서버는 `service_role`(또는 DB 직접 연결)로만 접근합니다. Supabase의 `service_role` 키를 절대 브라우저에 넣지 마세요.

### 스키마 요약

| 영역 | 테이블 | 핵심 |
|---|---|---|
| 회원 | `users`, `profiles` | `role`(admin/user), `free_trials_used`(0~2), `free_trial_limit` |
| 레시피 | `recipes`, `recipe_styles`, `ingredients`, `recipe_ingredients`, `recipe_steps` | 1·10·100인분, 가정용/업소용 공정, 스타일 3종, 쿠팡 상품ID/URL·도매단가 |
| 벤치마크 | `recipe_benchmarks`, `recipe_markets` | 맛집 62곳·가격, 키워드/계절/상권 시장성 |
| 크레딧 | `credit_wallets`, `credit_ledger`, `credit_topups`, `lookups` | 10,000원 단위 충전, 조회 500원, 멱등키 unique |
| 광고 | `da_banners`, `da_banner_events` | 활성 배너, 노출/클릭 카운트 |

**이중 차감 방지**: `credit_ledger.idempotency_key UNIQUE` + `consume_credit_lookup()` 안의 `pg_advisory_xact_lock` + `credit_wallets ... FOR UPDATE`.
**이중 충전 방지**: `credit_topups.order_id UNIQUE` + `apply_topup()` 의 행 잠금과 상태 전이(`pending → paid`).
**무료 체험**: `consume_free_trial()` 이 `free_trials_used < free_trial_limit` 조건으로 원자 증가합니다.

## 3. 접근 제어

| 사용자 | 응답 |
|---|---|
| `admin` (`oko_jjs_good`) | 전체 데이터 무제한, 차감 0 |
| 일반 회원 · 무료 체험 1~2회 | **핵심 약 15% 요약**: 메뉴명·1인분 원가·기본 재료 3개만. 공정·도매가·발주량·맛집·시장성은 `locked` |
| 일반 회원 · 크레딧 잔액 ≥ 500원 | 트랜잭션으로 **500원 차감 후 전체 데이터** |
| 잔액 부족/체험 소진 | **402** + `topup` 안내(10,000원 단위) |

```bash
# 로그인
curl -s http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"oko_jjs_good","password":"..."}'

# 무료 체험 요약
curl -s 'http://localhost:8080/api/recipes/bossam?servings=10&purpose=shop&style=standard&mode=preview' \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: trial-20261129-0001"

# 유료 전체 조회 (500원 차감)
curl -s 'http://localhost:8080/api/recipes/bossam?servings=10&purpose=shop&style=chef' \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: lookup-20261129-0001"
```

`Idempotency-Key` 는 유료·무료 조회에 **필수**입니다(8~128자, `A-Za-z0-9._:-`). 같은 키·같은 요청이면 재생(replay)하고 다시 차감하지 않습니다. 같은 키로 다른 레시피/옵션을 요청하면 `409 IDEMPOTENCY_KEY_REUSED`.

응답 헤더: `X-Access-Mode`, `X-Charged-KRW`, `X-Credit-Balance`, `X-Free-Trials-Used`, `Idempotency-Replayed`.

## 4. 충전·결제

### 주문 생성

```bash
curl -s http://localhost:8080/api/payments/orders \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"amountKrw":10000,"provider":"toss"}'
```

- 금액은 `10,000원` 단위, 10,000~1,000,000원.
- 응답: `orderId`, `amountKrw`, `clientKey`(토스 공개 키), `successUrl`, `failUrl`, 또는 포트원 `storeId`/`channelKey`/`paymentId`.

### 승인

- 토스: 클라이언트가 결제창 성공 후 `paymentKey` 를 받아 `POST /api/payments/confirm` 으로 전달.
  서버는 `POST https://api.tosspayments.com/v1/payments/confirm` 을 Basic 시크릿 키로 호출하고,
  `status=DONE`·`totalAmount`·`orderId` 를 대조한 뒤 `apply_topup()` 으로 지갑에 반영합니다.
- 포트원 V2: 결제 완료 후 `POST /api/payments/confirm` 에 `{orderId, amountKrw}` 를 보내면 서버가 `GET https://api.portone.io/payments/{paymentId}` 로 `PAID`·금액을 확인합니다.

### 웹훅

| 엔드포인트 | 서명 검증 |
|---|---|
| `POST /api/payments/webhook/toss` | `tosspayments-webhook-signature`: `HMAC-SHA256(secret, rawBody + ':' + transmission-time)` base64, `v1:` 접두, 키 교체 시 여러 개. 전송 시각 ±5분 |
| `POST /api/payments/webhook/portone` | Standard Webhooks: `webhook-id.webhook-timestamp.rawBody` 를 `whsec_` 제거 후 base64 디코딩한 키로 HMAC-SHA256 → base64 → `v1,<sig>` |

웹훅은 본문을 신뢰하지 않고 결제 조회 API로 상태·금액을 교차 확인한 뒤, `order_id` 멱등 처리로 한 번만 충전합니다. 서명 실패는 401로 거부합니다.

### 로컬에서 결제 흐름만 확인

```env
PAYMENTS_MOCK=1
```

`PAYMENTS_MOCK=1` 은 `NODE_ENV=production` 에서 기동 자체가 거부됩니다. 주문 생성 → `/confirm` → 지갑 반영 → 같은 주문 재승인 시 `replayed` 를 확인할 수 있습니다.

## 5. 쿠팡 파트너스 딥링크

- `POST /api/links/coupang` `{ "urls": ["https://www.coupang.com/..."], "subId": "rcs_bossam" }`
- 서버가 `COUPANG_PARTNERS_ACCESS_KEY` / `SECRET_KEY` 로 CEA 서명을 만들어
  `POST /v2/providers/affiliate_open_api/apis/openapi/v1/deeplink` 를 호출합니다.
- 서명: `signed-date(UTC yyMMdd'T'HHmmss'Z') + POST + path` → `HMAC-SHA256(secretKey, message)` hex.
- 응답의 `shortenUrl` 을 구매 버튼에 연결합니다.
- 키 미설정·시간당 호출 한도 초과·API 오류 시 **일반 URL 폴백**(`partner:false`, `degraded:true`)과 함께 아래 문구를 항상 반환합니다.

> 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.

`COUPANG_RATE_LIMIT_PER_HOUR` 로 보수적으로 제한합니다(파트너스 초기 계정은 시간당 호출이 매우 적음). `GET /api/links/coupang/status` 로 설정·잔여 한도를 확인하세요.

## 6. DA 배너

```bash
# 활성 배너 + 노출 집계
GET /api/banners?placement=recipe_footer&limit=2

# 클릭 집계 후 랜딩 URL 반환
POST /api/banners/:id/click

# 클릭 집계 + 302
GET /api/banners/:id/go
```

관리자: `GET /api/admin/banners` (노출·클릭·CTR), `POST /api/admin/banners` (배너 등록).

## 7. 테스트

```bash
npm test
```

`PAYMENTS_MOCK=1` 로 인메모리 저장소에서 15개 통합 테스트를 실행합니다.

`schema.sql` 은 PostgreSQL(PGlite, Postgres WASM)에서 실제 적용해 함수 동작까지 확인했습니다.
- 무료 체험 1→2→`exhausted`, 같은 멱등키 재생
- 10,000원 충전 → 잔액 10,000, 같은 주문 재적용 `replayed`
- 500원 조회 차감 → 9,500, 재요청 `replayed`, 다른 요청 해시 `conflict`
- `credit_ledger`(충전 +10,000 / 조회 -500)와 `lookups`(credit 1·free_trial 2) 기록
- 배너 노출/클릭 카운트 1/1

- 관리자/일반 로그인, 잘못된 비밀번호
- 무료 체험 15% 요약, 2회 소진 402, 멱등 재요청
- 10,000원 단위 검증, 주문/승인/재승인, 잔액 소진 402
- 유료 조회 500원 차감·전체 데이터·멱등 재요청·키 재사용 409
- DA 배너 노출/클릭/302/비활성 410
- 쿠팡 키 미설정 폴백·도메인 검증
- 토스/포트원 웹훅 서명 검증·멱등 충전

## 8. 운영 체크리스트

- [ ] `JWT_SECRET` 32자 이상, `ADMIN_INITIAL_PASSWORD` 설정 후 최초 로그인에서 변경
- [ ] `CORS_ORIGINS` 를 실제 프론트 도메인으로 제한
- [ ] `DATABASE_URL` 은 Supabase pooler(6543) + SSL, 서버에만 보관
- [ ] `PAYMENTS_MOCK=0`, 토스/포트원 **라이브 키**와 웹훅 보안키 설정
- [ ] 웹훅 URL을 HTTPS로 공개하고 토스/포트원 IP·포트 허용
- [ ] 쿠팡 파트너스 키는 서버 환경변수에만, 브라우저 노출 금지
- [ ] 결제·차감 로그(`credit_ledger`, `lookups`) 보존 기간·정산 리포트 정의
- [ ] 레이트리밋을 다중 인스턴스 환경에서 Redis 등으로 교체
- [ ] 장애 시 `GET /api/health`, `X-Request-Id` 로 로그 추적

## 9. 알려진 한계

- `ingredients.coupang_product_id` 는 실제 상품 매핑 전까지 `NULL` 입니다. `coupang_url` 은 검색 URL로 유효합니다.
- 식자재 단가·맛집 가격은 1단계 조사 시점(2026-11) 참고값입니다. 실서비스에서는 공급사 API/크롤링으로 갱신해야 합니다.
- 무료 15% 요약은 **서버 응답에서 필드를 제거**해 만들지만, 1단계 정적 프로토타입(`../data.js`)은 파일 자체가 공개됩니다. 실제 배포는 이 백엔드를 통해서만 데이터를 내려야 합니다.
- 인메모리 저장소는 재시작 시 초기화됩니다. 운영에 사용하지 마세요.
- 결제 취소/환불 웹훅은 상태 기록까지만 하며, 잔액 회수 정책은 별도 정산 설계가 필요합니다.
