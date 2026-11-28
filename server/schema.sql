-- ============================================================
-- 레시피코스트 스튜디오 — Supabase(PostgreSQL) 스키마
-- 3단계 실서비스: 회원/무료체험/선불 크레딧/충전결제/쿠팡 파트너스/DA 배너
--
-- 적용:
--   Supabase SQL Editor 에서 이 파일을 그대로 실행
--   또는 psql "$DATABASE_URL" -f schema.sql
--
-- 설계 원칙
--   * 모든 돈 계산은 서버(서비스 롤)만 수행합니다. anon/authenticated 는 테이블 접근 불가(RLS 기본 거부).
--   * 조회 500원 차감과 충전 반영은 PostgreSQL 함수 안에서 행 잠금 + 멱등키로 원자 처리합니다.
--   * credit_ledger.idempotency_key UNIQUE 가 이중 차감/이중 충전을 막는 최종 방어선입니다.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 0. 공통
-- ------------------------------------------------------------
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 1. users / profiles
--    관리자 oko_jjs_good = role 'admin' → 무제한 무료
--    일반 회원 = role 'user', free_trials_used 0 → 최대 2회 무료 체험
-- ------------------------------------------------------------
create table if not exists public.users (
  id                uuid primary key default gen_random_uuid(),
  username          text not null,
  password_hash     text not null,                 -- scrypt$N$r$p$salt$hash (평문 저장 금지)
  role              text not null default 'user' check (role in ('admin', 'user')),
  status            text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  free_trials_used  smallint not null default 0 check (free_trials_used >= 0),
  free_trial_limit  smallint not null default 2 check (free_trial_limit between 0 and 2),
  last_login_at     timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint users_free_trials_within_limit check (free_trials_used <= free_trial_limit)
);

create unique index if not exists users_username_lower_uidx on public.users (lower(username));

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at before update on public.users
  for each row execute function public.set_updated_at();

create table if not exists public.profiles (
  user_id          uuid primary key references public.users(id) on delete cascade,
  display_name     text,
  business_name    text,
  phone            text,
  marketing_opt_in boolean not null default false,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 2. recipes & ingredients
--    1/10/100인분 · 가정용/업소용 공정 · 스타일 3종
-- ------------------------------------------------------------
create table if not exists public.recipes (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,          -- bossam, gamjatang ...
  name              text not null,
  emoji             text,
  category          text,
  tagline           text,
  intro             text,
  bench_menu        text,                           -- 맛집 대표 메뉴명
  bench_price_krw   integer check (bench_price_krw >= 0),
  bench_serves      smallint check (bench_serves > 0),
  bench_hint        text,
  serving_sizes     integer[] not null default '{1,10,100}',
  price_checked_at  date,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

drop trigger if exists trg_recipes_updated_at on public.recipes;
create trigger trg_recipes_updated_at before update on public.recipes
  for each row execute function public.set_updated_at();

create table if not exists public.ingredients (
  id                          uuid primary key default gen_random_uuid(),
  slug                        text not null unique,   -- pork_bossam ...
  name                        text not null,
  group_name                  text,                   -- 축산 / 채소 / 김치·채소 ...
  unit                        text not null default 'g' check (unit in ('g', 'ml')),
  measure                     jsonb not null default '{}'::jsonb,  -- {cup, spoon, ladle}
  -- 쿠팡: 상품 ID는 실제 상품 매핑 시 채우고, 없으면 검색 URL을 씁니다.
  coupang_product_id          text,
  coupang_url                 text not null,
  coupang_pack_label          text,
  coupang_pack_size           numeric(12,2) not null check (coupang_pack_size > 0),
  coupang_pack_price_krw      integer not null check (coupang_pack_price_krw >= 0),
  -- 도매(식봄·푸드팡·트레이더스 등) 벌크 참고 단가
  wholesale_vendor            text,
  wholesale_pack_label        text,
  wholesale_pack_size         numeric(12,2) not null check (wholesale_pack_size > 0),
  wholesale_pack_price_krw    integer not null check (wholesale_pack_price_krw >= 0),
  wholesale_unit_price_krw    numeric(12,2) generated always as
    (round((wholesale_pack_price_krw::numeric / wholesale_pack_size) * 1000, 2)) stored,
  price_checked_at            date,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

drop trigger if exists trg_ingredients_updated_at on public.ingredients;
create trigger trg_ingredients_updated_at before update on public.ingredients
  for each row execute function public.set_updated_at();

create table if not exists public.recipe_styles (
  id           uuid primary key default gen_random_uuid(),
  recipe_id    uuid not null references public.recipes(id) on delete cascade,
  style        text not null check (style in ('standard', 'chef', 'blogger')),
  label        text not null,
  description  text,
  sort_order   integer not null default 0,
  unique (recipe_id, style)
);

create table if not exists public.recipe_ingredients (
  id              bigserial primary key,
  recipe_id       uuid not null references public.recipes(id) on delete cascade,
  ingredient_id   uuid not null references public.ingredients(id) on delete restrict,
  style           text not null check (style in ('standard', 'chef', 'blogger')),
  per_serving_g   numeric(12,3) not null check (per_serving_g >= 0),
  loss_rate       numeric(5,4) not null default 0 check (loss_rate >= 0 and loss_rate < 1),
  sort_order      integer not null default 0,
  unique (recipe_id, ingredient_id, style)
);

create index if not exists recipe_ingredients_recipe_style_idx
  on public.recipe_ingredients (recipe_id, style);

-- 가정용/업소용 공정이 실제로 달라지는 부분
create table if not exists public.recipe_steps (
  id          bigserial primary key,
  recipe_id   uuid not null references public.recipes(id) on delete cascade,
  style       text not null check (style in ('standard', 'chef', 'blogger')),
  purpose     text not null check (purpose in ('home', 'shop')),
  phase       text not null check (phase in ('prep', 'cook', 'tip')),
  sort_order  integer not null default 0,
  title       text,
  body        text not null
);

create index if not exists recipe_steps_recipe_style_purpose_idx
  on public.recipe_steps (recipe_id, style, purpose, phase, sort_order);

-- 맛집 벤치마킹 (전체 데이터 — 무료 체험에서는 잠금)
create table if not exists public.recipe_benchmarks (
  id            uuid primary key default gen_random_uuid(),
  recipe_id     uuid not null references public.recipes(id) on delete cascade,
  name          text not null,
  kind          text,
  region        text,
  gu            text,
  area          text,
  address       text,
  menus         jsonb not null default '[]'::jsonb,
  evidence      jsonb not null default '[]'::jsonb,
  point         text,
  source_url    text,
  source_label  text,
  lat           numeric(9,6),
  lng           numeric(9,6),
  sort_order    integer not null default 0
);

create index if not exists recipe_benchmarks_recipe_idx on public.recipe_benchmarks (recipe_id);

-- 시장성/키워드/계절 지수 (전체 데이터 — 무료 체험에서는 잠금)
create table if not exists public.recipe_markets (
  recipe_id        uuid primary key references public.recipes(id) on delete cascade,
  keyword          jsonb not null default '{}'::jsonb,
  sub_keywords     jsonb not null default '[]'::jsonb,
  related_keywords jsonb not null default '[]'::jsonb,
  commerce         jsonb not null default '{}'::jsonb,
  sns              jsonb not null default '{}'::jsonb,
  insight          text,
  season_index     smallint[],
  season_note      text,
  industry         text,
  revenue_stores   jsonb not null default '[]'::jsonb,
  updated_at       timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 3. 크레딧 지갑 / 원장 / 충전 / 조회 로그 / 결제
-- ------------------------------------------------------------
create table if not exists public.credit_wallets (
  user_id           uuid primary key references public.users(id) on delete cascade,
  balance_krw       bigint not null default 0 check (balance_krw >= 0),
  lifetime_topup_krw bigint not null default 0,
  lifetime_spent_krw bigint not null default 0,
  updated_at        timestamptz not null default now()
);

create table if not exists public.credit_topups (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.users(id) on delete restrict,
  provider          text not null check (provider in ('toss', 'portone', 'manual')),
  order_id          text not null,
  payment_key       text,
  amount_krw        bigint not null check (amount_krw > 0 and amount_krw % 10000 = 0),
  credits_krw       bigint not null check (credits_krw > 0),
  status            text not null default 'pending'
                    check (status in ('pending', 'paid', 'failed', 'canceled', 'refunded')),
  provider_payload  jsonb,
  approved_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (order_id)
);

create index if not exists credit_topups_user_idx on public.credit_topups (user_id, created_at desc);

drop trigger if exists trg_credit_topups_updated_at on public.credit_topups;
create trigger trg_credit_topups_updated_at before update on public.credit_topups
  for each row execute function public.set_updated_at();

create table if not exists public.lookups (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.users(id) on delete cascade,
  recipe_id         uuid references public.recipes(id) on delete set null,
  access_mode       text not null check (access_mode in ('admin', 'free_trial', 'credit')),
  charged_krw       integer not null default 0 check (charged_krw >= 0),
  balance_after_krw bigint,
  idempotency_key   text,
  request_hash      text,
  response_snapshot jsonb,
  created_at        timestamptz not null default now()
);

create unique index if not exists lookups_idempotency_uidx
  on public.lookups (idempotency_key) where idempotency_key is not null;
create index if not exists lookups_user_created_idx on public.lookups (user_id, created_at desc);

create table if not exists public.credit_ledger (
  id                bigserial primary key,
  user_id           uuid not null references public.users(id) on delete cascade,
  kind              text not null check (kind in ('topup', 'lookup_charge', 'refund', 'admin_grant', 'trial')),
  amount_krw        bigint not null,               -- +충전 / -차감
  balance_after_krw bigint not null check (balance_after_krw >= 0),
  currency          text not null default 'KRW',
  idempotency_key   text not null,
  topup_id          uuid references public.credit_topups(id) on delete set null,
  lookup_id         uuid references public.lookups(id) on delete set null,
  recipe_id         uuid references public.recipes(id) on delete set null,
  memo              text,
  created_at        timestamptz not null default now(),
  unique (idempotency_key)
);

create index if not exists credit_ledger_user_created_idx
  on public.credit_ledger (user_id, created_at desc);

-- ------------------------------------------------------------
-- 4. DA 배너 (비법재료·추천 식자재 광고)
-- ------------------------------------------------------------
create table if not exists public.da_banners (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null,
  description        text,
  advertiser_name    text,
  image_url          text,
  landing_url        text not null,
  placement          text not null default 'recipe_footer'
                     check (placement in ('recipe_footer', 'cost_footer', 'manual_sidebar')),
  is_active          boolean not null default true,
  weight             integer not null default 100 check (weight >= 0),
  impressions_count  bigint not null default 0,
  clicks_count       bigint not null default 0,
  starts_at          timestamptz,
  ends_at            timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists da_banners_active_idx
  on public.da_banners (placement, is_active, starts_at, ends_at);

drop trigger if exists trg_da_banners_updated_at on public.da_banners;
create trigger trg_da_banners_updated_at before update on public.da_banners
  for each row execute function public.set_updated_at();

create table if not exists public.da_banner_events (
  id          bigserial primary key,
  banner_id   uuid not null references public.da_banners(id) on delete cascade,
  event_type  text not null check (event_type in ('impression', 'click')),
  user_id     uuid references public.users(id) on delete set null,
  session_id  text,
  ip_hash     text,
  user_agent  text,
  created_at  timestamptz not null default now()
);

create index if not exists da_banner_events_banner_created_idx
  on public.da_banner_events (banner_id, created_at desc);

-- ============================================================
-- 5. 원자 처리 함수
-- ============================================================

-- 조회 500원 차감. 같은 idempotency_key 는 재생(replay)만 하고 다시 차감하지 않는다.
create or replace function public.consume_credit_lookup(
  p_user_id        uuid,
  p_recipe_id      uuid,
  p_idempotency_key text,
  p_request_hash   text,
  p_price_krw      integer default 500
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.credit_ledger%rowtype;
  v_lookup   public.lookups%rowtype;
  v_balance  bigint;
  v_ledger_id bigint;
  v_lookup_id uuid;
begin
  -- 같은 멱등키 동시 요청을 직렬화 (이중 차감 방지)
  perform pg_advisory_xact_lock(hashtext('rcs_lookup:' || p_idempotency_key));

  select * into v_lookup from public.lookups
   where idempotency_key = p_idempotency_key;
  if found then
    if v_lookup.user_id <> p_user_id then
      raise exception 'IDEMPOTENCY_OWNER_MISMATCH';
    end if;
    if v_lookup.access_mode <> 'credit' or v_lookup.request_hash is distinct from p_request_hash then
      return jsonb_build_object(
        'status', 'conflict',
        'message', '같은 Idempotency-Key 로 다른 조회를 요청했습니다.',
        'lookup_id', v_lookup.id
      );
    end if;
    select * into v_existing from public.credit_ledger
     where idempotency_key = p_idempotency_key;
    return jsonb_build_object(
      'status', 'replayed',
      'balance_krw', coalesce(v_existing.balance_after_krw, v_lookup.balance_after_krw, 0),
      'charged_krw', v_lookup.charged_krw,
      'lookup_id', v_lookup.id
    );
  end if;

  select balance_krw into v_balance
    from public.credit_wallets
   where user_id = p_user_id
   for update;

  if not found then
    return jsonb_build_object('status', 'wallet_not_found');
  end if;

  if v_balance < p_price_krw then
    return jsonb_build_object(
      'status', 'insufficient',
      'balance_krw', v_balance,
      'required_krw', p_price_krw
    );
  end if;

  v_balance := v_balance - p_price_krw;

  update public.credit_wallets
     set balance_krw = v_balance,
         lifetime_spent_krw = lifetime_spent_krw + p_price_krw,
         updated_at = now()
   where user_id = p_user_id;

  insert into public.lookups
    (user_id, recipe_id, access_mode, charged_krw, balance_after_krw,
     idempotency_key, request_hash)
  values
    (p_user_id, p_recipe_id, 'credit', p_price_krw, v_balance,
     p_idempotency_key, p_request_hash)
  returning id into v_lookup_id;

  insert into public.credit_ledger
    (user_id, kind, amount_krw, balance_after_krw, idempotency_key, lookup_id, recipe_id, memo)
  values
    (p_user_id, 'lookup_charge', -p_price_krw, v_balance, p_idempotency_key,
     v_lookup_id, p_recipe_id, '레시피 조회 1회')
  returning id into v_ledger_id;

  return jsonb_build_object(
    'status', 'charged',
    'balance_krw', v_balance,
    'charged_krw', p_price_krw,
    'ledger_id', v_ledger_id,
    'lookup_id', v_lookup_id
  );
end;
$$;

-- 무료 체험 1회 소모 + 15% 요약 조회 기록. 최대 2회.
create or replace function public.consume_free_trial(
  p_user_id         uuid,
  p_recipe_id       uuid,
  p_idempotency_key text,
  p_request_hash    text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lookup public.lookups%rowtype;
  v_used   smallint;
  v_limit  smallint;
  v_lookup_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('rcs_trial:' || p_idempotency_key));

  select * into v_lookup from public.lookups
   where idempotency_key = p_idempotency_key;
  if found then
    if v_lookup.user_id <> p_user_id then
      raise exception 'IDEMPOTENCY_OWNER_MISMATCH';
    end if;
    if v_lookup.access_mode <> 'free_trial' or v_lookup.request_hash is distinct from p_request_hash then
      return jsonb_build_object('status', 'conflict', 'lookup_id', v_lookup.id);
    end if;
    return jsonb_build_object(
      'status', 'replayed',
      'free_trials_used', (select free_trials_used from public.users where id = p_user_id),
      'free_trial_limit', (select free_trial_limit from public.users where id = p_user_id),
      'lookup_id', v_lookup.id
    );
  end if;

  update public.users
     set free_trials_used = free_trials_used + 1,
         updated_at = now()
   where id = p_user_id
     and status = 'active'
     and free_trials_used < free_trial_limit
  returning free_trials_used, free_trial_limit into v_used, v_limit;

  if not found then
    select free_trials_used, free_trial_limit into v_used, v_limit
      from public.users where id = p_user_id;
    return jsonb_build_object(
      'status', 'exhausted',
      'free_trials_used', coalesce(v_used, 0),
      'free_trial_limit', coalesce(v_limit, 0)
    );
  end if;

  insert into public.lookups
    (user_id, recipe_id, access_mode, charged_krw, balance_after_krw,
     idempotency_key, request_hash)
  values
    (p_user_id, p_recipe_id, 'free_trial', 0,
     (select balance_krw from public.credit_wallets where user_id = p_user_id),
     p_idempotency_key, p_request_hash)
  returning id into v_lookup_id;

  return jsonb_build_object(
    'status', 'ok',
    'free_trials_used', v_used,
    'free_trial_limit', v_limit,
    'lookup_id', v_lookup_id
  );
end;
$$;

-- 관리자 무제한 조회 기록(차감 없음)
create or replace function public.record_admin_lookup(
  p_user_id   uuid,
  p_recipe_id uuid,
  p_request_hash text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lookup_id uuid;
begin
  insert into public.lookups
    (user_id, recipe_id, access_mode, charged_krw, balance_after_krw, request_hash)
  values
    (p_user_id, p_recipe_id, 'admin', 0, null, p_request_hash)
  returning id into v_lookup_id;
  return v_lookup_id;
end;
$$;

-- 충전 반영. order_id 단위로 한 번만 지갑에 더한다.
create or replace function public.apply_topup(
  p_provider    text,
  p_order_id    text,
  p_payment_key text,
  p_amount_krw  bigint,
  p_raw         jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_topup public.credit_topups%rowtype;
  v_balance bigint;
  v_ledger_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('rcs_topup:' || p_order_id));

  select * into v_topup from public.credit_topups
   where order_id = p_order_id
   for update;

  if not found then
    return jsonb_build_object('status', 'order_not_found');
  end if;

  if v_topup.provider <> p_provider then
    return jsonb_build_object('status', 'provider_mismatch');
  end if;

  if v_topup.amount_krw <> p_amount_krw then
    return jsonb_build_object(
      'status', 'amount_mismatch',
      'expected_krw', v_topup.amount_krw,
      'received_krw', p_amount_krw
    );
  end if;

  if v_topup.status = 'paid' then
    select balance_krw into v_balance from public.credit_wallets where user_id = v_topup.user_id;
    return jsonb_build_object(
      'status', 'replayed',
      'balance_krw', v_balance,
      'topup_id', v_topup.id,
      'amount_krw', v_topup.amount_krw
    );
  end if;

  if v_topup.status not in ('pending', 'failed') then
    return jsonb_build_object('status', 'invalid_state', 'state', v_topup.status);
  end if;

  update public.credit_topups
     set status = 'paid',
         payment_key = coalesce(p_payment_key, payment_key),
         provider_payload = coalesce(p_raw, '{}'::jsonb),
         approved_at = now(),
         updated_at = now()
   where id = v_topup.id
   returning * into v_topup;

  update public.credit_wallets
     set balance_krw = balance_krw + v_topup.credits_krw,
         lifetime_topup_krw = lifetime_topup_krw + v_topup.credits_krw,
         updated_at = now()
   where user_id = v_topup.user_id
   returning balance_krw into v_balance;

  if not found then
    insert into public.credit_wallets (user_id, balance_krw, lifetime_topup_krw)
    values (v_topup.user_id, v_topup.credits_krw, v_topup.credits_krw)
    returning balance_krw into v_balance;
  end if;

  insert into public.credit_ledger
    (user_id, kind, amount_krw, balance_after_krw, idempotency_key, topup_id, memo)
  values
    (v_topup.user_id, 'topup', v_topup.credits_krw, v_balance,
     'topup:' || v_topup.order_id, v_topup.id,
     p_provider || ' 충전 ' || v_topup.amount_krw || '원')
  on conflict (idempotency_key) do nothing
  returning id into v_ledger_id;

  return jsonb_build_object(
    'status', 'credited',
    'balance_krw', v_balance,
    'topup_id', v_topup.id,
    'amount_krw', v_topup.amount_krw,
    'ledger_id', v_ledger_id
  );
end;
$$;

-- 배너 노출 집계(여러 건 한 번에)
create or replace function public.record_banner_impressions(
  p_banner_ids uuid[],
  p_user_id    uuid default null,
  p_session_id text default null,
  p_ip_hash    text default null,
  p_user_agent text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  if p_banner_ids is null or array_length(p_banner_ids, 1) is null then
    return 0;
  end if;

  foreach v_id in array p_banner_ids loop
    update public.da_banners
       set impressions_count = impressions_count + 1
     where id = v_id and is_active = true;
    if found then
      insert into public.da_banner_events
        (banner_id, event_type, user_id, session_id, ip_hash, user_agent)
      values
        (v_id, 'impression', p_user_id, p_session_id, p_ip_hash, p_user_agent);
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

-- 배너 클릭 집계 + 랜딩 URL 반환
create or replace function public.record_banner_click(
  p_banner_id  uuid,
  p_user_id    uuid default null,
  p_session_id text default null,
  p_ip_hash    text default null,
  p_user_agent text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_banner public.da_banners%rowtype;
begin
  update public.da_banners
     set clicks_count = clicks_count + 1
   where id = p_banner_id
     and is_active = true
     and (starts_at is null or starts_at <= now())
     and (ends_at is null or ends_at > now())
  returning * into v_banner;

  if not found then
    return jsonb_build_object('status', 'inactive');
  end if;

  insert into public.da_banner_events
    (banner_id, event_type, user_id, session_id, ip_hash, user_agent)
  values
    (p_banner_id, 'click', p_user_id, p_session_id, p_ip_hash, p_user_agent);

  return jsonb_build_object(
    'status', 'ok',
    'banner_id', v_banner.id,
    'landing_url', v_banner.landing_url
  );
end;
$$;

-- ============================================================
-- 6. 권한 / RLS
--    anon · authenticated 는 모든 테이블 접근 거부. 서버는 service_role 로만 접근.
-- ============================================================
alter table public.users              enable row level security;
alter table public.profiles           enable row level security;
alter table public.recipes            enable row level security;
alter table public.ingredients        enable row level security;
alter table public.recipe_styles      enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps       enable row level security;
alter table public.recipe_benchmarks  enable row level security;
alter table public.recipe_markets     enable row level security;
alter table public.credit_wallets     enable row level security;
alter table public.credit_topups      enable row level security;
alter table public.lookups            enable row level security;
alter table public.credit_ledger      enable row level security;
alter table public.da_banners         enable row level security;
alter table public.da_banner_events   enable row level security;

revoke all on public.users, public.profiles,
              public.recipes, public.ingredients, public.recipe_styles,
              public.recipe_ingredients, public.recipe_steps,
              public.recipe_benchmarks, public.recipe_markets,
              public.credit_wallets, public.credit_topups, public.lookups,
              public.credit_ledger, public.da_banners, public.da_banner_events
  from anon, authenticated;

revoke all on sequence public.credit_ledger_id_seq,
                       public.recipe_ingredients_id_seq,
                       public.recipe_steps_id_seq,
                       public.da_banner_events_id_seq
  from anon, authenticated;

-- 함수는 서버(service_role)만 실행
revoke all on function public.consume_credit_lookup(uuid, uuid, text, text, integer) from public, anon, authenticated;
revoke all on function public.consume_free_trial(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.record_admin_lookup(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.apply_topup(text, text, text, bigint, jsonb) from public, anon, authenticated;
revoke all on function public.record_banner_impressions(uuid[], uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.record_banner_click(uuid, uuid, text, text, text) from public, anon, authenticated;

grant execute on function public.consume_credit_lookup(uuid, uuid, text, text, integer) to service_role;
grant execute on function public.consume_free_trial(uuid, uuid, text, text) to service_role;
grant execute on function public.record_admin_lookup(uuid, uuid, text) to service_role;
grant execute on function public.apply_topup(text, text, text, bigint, jsonb) to service_role;
grant execute on function public.record_banner_impressions(uuid[], uuid, text, text, text) to service_role;
grant execute on function public.record_banner_click(uuid, uuid, text, text, text) to service_role;

commit;
