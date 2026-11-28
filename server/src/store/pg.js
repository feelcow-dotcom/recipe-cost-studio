import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;

const toInt = (v) => (v === null || v === undefined ? null : Number(v));

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    status: row.status,
    freeTrialsUsed: row.free_trials_used,
    freeTrialLimit: row.free_trial_limit,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    ...(row.password_hash ? { passwordHash: row.password_hash } : {})
  };
}

function mapWallet(row) {
  if (!row) return { balanceKrw: 0, lifetimeTopupKrw: 0, lifetimeSpentKrw: 0 };
  return {
    userId: row.user_id,
    balanceKrw: Number(row.balance_krw),
    lifetimeTopupKrw: Number(row.lifetime_topup_krw),
    lifetimeSpentKrw: Number(row.lifetime_spent_krw),
    updatedAt: row.updated_at
  };
}

function mapIngredient(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    group: row.group_name,
    unit: row.unit,
    measure: row.measure || {},
    coupang: {
      productId: row.coupang_product_id,
      url: row.coupang_url,
      label: row.coupang_pack_label,
      size: Number(row.coupang_pack_size),
      priceKrw: row.coupang_pack_price_krw
    },
    wholesale: {
      vendor: row.wholesale_vendor,
      label: row.wholesale_pack_label,
      size: Number(row.wholesale_pack_size),
      priceKrw: row.wholesale_pack_price_krw,
      unitPriceKrw: toInt(row.wholesale_unit_price_krw)
    }
  };
}

export class PgStore {
  constructor(connectionString = config.databaseUrl) {
    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: /supabase\.(co|com)/.test(connectionString) ? { rejectUnauthorized: false } : undefined
    });
    this.pool.on('error', (err) => console.error('[pg] idle client error', err.message));
  }

  async init() {
    await this.pool.query('select 1');
  }

  async close() {
    await this.pool.end();
  }

  async findUserByUsername(username) {
    const { rows } = await this.pool.query(
      `select id, username, password_hash, role, status, free_trials_used, free_trial_limit,
              created_at, last_login_at
         from public.users
        where lower(username) = lower($1) and status <> 'deleted'
        limit 1`,
      [String(username || '').trim()]
    );
    return mapUser(rows[0]);
  }

  async findUserById(id) {
    const { rows } = await this.pool.query(
      `select id, username, role, status, free_trials_used, free_trial_limit,
              created_at, last_login_at
         from public.users
        where id = $1 and status <> 'deleted'
        limit 1`,
      [id]
    );
    return mapUser(rows[0]);
  }

  async createUser({ username, passwordHash, role = 'user', displayName = null, freeTrialLimit = 2 }) {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query(
        `insert into public.users (username, password_hash, role, free_trial_limit)
         values ($1, $2, $3, $4)
         returning id, username, role, status, free_trials_used, free_trial_limit, created_at, last_login_at`,
        [String(username).trim().toLowerCase(), passwordHash, role, Math.max(0, Math.min(2, Number(freeTrialLimit)))]
      );
      const user = rows[0];
      await client.query(
        `insert into public.profiles (user_id, display_name) values ($1, $2)`,
        [user.id, displayName || user.username]
      );
      await client.query(`insert into public.credit_wallets (user_id) values ($1)`, [user.id]);
      await client.query('commit');
      return mapUser(user);
    } catch (err) {
      await client.query('rollback');
      if (err.code === '23505') {
        const e = new Error('이미 사용 중인 아이디입니다.');
        e.code = 'USERNAME_TAKEN';
        throw e;
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async getAccount(userId) {
    const { rows: userRows } = await this.pool.query(
      `select id, username, role, status, free_trials_used, free_trial_limit,
              created_at, last_login_at
         from public.users where id = $1`,
      [userId]
    );
    if (!userRows[0]) return null;
    const { rows: profileRows } = await this.pool.query(
      `select user_id, display_name, business_name, phone, marketing_opt_in
         from public.profiles where user_id = $1`,
      [userId]
    );
    const wallet = await this.getWallet(userId);
    return {
      user: mapUser(userRows[0]),
      profile: profileRows[0]
        ? {
            userId: profileRows[0].user_id,
            displayName: profileRows[0].display_name,
            businessName: profileRows[0].business_name,
            phone: profileRows[0].phone,
            marketingOptIn: profileRows[0].marketing_opt_in
          }
        : null,
      wallet
    };
  }

  async touchLogin(userId) {
    await this.pool.query(`update public.users set last_login_at = now() where id = $1`, [userId]);
  }

  /* ---------------- recipes ---------------- */

  async listRecipeBundles() {
    const { rows } = await this.pool.query(
      `select slug from public.recipes where is_active = true order by sort_order, name`
    );
    const bundles = [];
    for (const row of rows) {
      const bundle = await this.getRecipeBundle(row.slug);
      if (bundle) bundles.push(bundle);
    }
    return bundles;
  }

  async getRecipeBundle(slug) {
    const { rows: recipeRows } = await this.pool.query(
      `select * from public.recipes where slug = $1 and is_active = true limit 1`,
      [String(slug || '')]
    );
    const r = recipeRows[0];
    if (!r) return null;

    const [styleRows, ingredientRows, stepRows, benchRows, marketRows] = await Promise.all([
      this.pool.query(
        `select style, label, description, sort_order
           from public.recipe_styles where recipe_id = $1 order by sort_order`,
        [r.id]
      ),
      this.pool.query(
        `select ri.style, ri.per_serving_g, ri.loss_rate, ri.sort_order,
                i.id, i.slug, i.name, i.group_name, i.unit, i.measure,
                i.coupang_product_id, i.coupang_url, i.coupang_pack_label,
                i.coupang_pack_size, i.coupang_pack_price_krw,
                i.wholesale_vendor, i.wholesale_pack_label, i.wholesale_pack_size,
                i.wholesale_pack_price_krw, i.wholesale_unit_price_krw
           from public.recipe_ingredients ri
           join public.ingredients i on i.id = ri.ingredient_id
          where ri.recipe_id = $1
          order by ri.style, ri.sort_order`,
        [r.id]
      ),
      this.pool.query(
        `select style, purpose, phase, sort_order, title, body
           from public.recipe_steps where recipe_id = $1
          order by style, purpose, phase, sort_order`,
        [r.id]
      ),
      this.pool.query(
        `select * from public.recipe_benchmarks where recipe_id = $1 order by sort_order`,
        [r.id]
      ),
      this.pool.query(`select * from public.recipe_markets where recipe_id = $1`, [r.id])
    ]);

    const styles = styleRows.rows.map((s) => ({
      style: s.style,
      label: s.label,
      description: s.description,
      sortOrder: s.sort_order,
      ingredients: ingredientRows.rows
        .filter((ri) => ri.style === s.style)
        .map((ri) => ({
          ingredient: mapIngredient(ri),
          perServingG: Number(ri.per_serving_g),
          lossRate: Number(ri.loss_rate),
          sortOrder: ri.sort_order
        })),
      steps: stepRows.rows
        .filter((st) => st.style === s.style)
        .map((st) => ({
          purpose: st.purpose,
          phase: st.phase,
          sortOrder: st.sort_order,
          title: st.title,
          body: st.body
        }))
    }));

    const m = marketRows[0];
    return {
      recipe: {
        id: r.id,
        slug: r.slug,
        name: r.name,
        emoji: r.emoji,
        category: r.category,
        tagline: r.tagline,
        intro: r.intro,
        benchMenu: r.bench_menu,
        benchPriceKrw: r.bench_price_krw,
        benchServes: r.bench_serves,
        benchHint: r.bench_hint,
        servingSizes: r.serving_sizes || [1, 10, 100],
        priceCheckedAt: r.price_checked_at,
        sortOrder: r.sort_order
      },
      styles,
      benchmarks: benchRows.rows.map((b) => ({
        name: b.name,
        kind: b.kind,
        region: b.region,
        gu: b.gu,
        area: b.area,
        address: b.address,
        menus: b.menus || [],
        evidence: b.evidence || [],
        point: b.point,
        sourceUrl: b.source_url,
        sourceLabel: b.source_label,
        lat: b.lat === null ? null : Number(b.lat),
        lng: b.lng === null ? null : Number(b.lng),
        sortOrder: b.sort_order
      })),
      market: m
        ? {
            keyword: m.keyword || {},
            subKeywords: m.sub_keywords || [],
            relatedKeywords: m.related_keywords || [],
            commerce: m.commerce || {},
            sns: m.sns || {},
            insight: m.insight || '',
            seasonIndex: m.season_index || [],
            seasonNote: m.season_note || '',
            industry: m.industry || '',
            revenueStores: m.revenue_stores || []
          }
        : { keyword: {}, subKeywords: [], relatedKeywords: [], commerce: {}, sns: {}, insight: '', seasonIndex: [], seasonNote: '', industry: '', revenueStores: [] }
    };
  }

  /* ---------------- wallet ---------------- */

  async getWallet(userId) {
    const { rows } = await this.pool.query(
      `select user_id, balance_krw, lifetime_topup_krw, lifetime_spent_krw, updated_at
         from public.credit_wallets where user_id = $1`,
      [userId]
    );
    return mapWallet(rows[0]);
  }

  async listLedger(userId, limit = 20) {
    const { rows } = await this.pool.query(
      `select id, kind, amount_krw, balance_after_krw, currency, memo, created_at
         from public.credit_ledger
        where user_id = $1
        order by created_at desc, id desc
        limit $2`,
      [userId, Math.max(1, Math.min(100, Number(limit) || 20))]
    );
    return rows.map((e) => ({
      id: Number(e.id),
      kind: e.kind,
      amountKrw: Number(e.amount_krw),
      balanceAfterKrw: Number(e.balance_after_krw),
      currency: e.currency,
      memo: e.memo,
      createdAt: e.created_at
    }));
  }

  async consumeCreditLookup({ userId, recipeId, idempotencyKey, requestHash, priceKrw }) {
    const { rows } = await this.pool.query(
      `select public.consume_credit_lookup($1, $2, $3, $4, $5) as result`,
      [userId, recipeId, idempotencyKey, requestHash, priceKrw]
    );
    const r = rows[0].result;
    return {
      status: r.status,
      balanceKrw: r.balance_krw === undefined ? undefined : Number(r.balance_krw),
      chargedKrw: r.charged_krw === undefined ? undefined : Number(r.charged_krw),
      requiredKrw: r.required_krw === undefined ? undefined : Number(r.required_krw),
      lookupId: r.lookup_id,
      ledgerId: r.ledger_id
    };
  }

  async consumeFreeTrial({ userId, recipeId, idempotencyKey, requestHash }) {
    const { rows } = await this.pool.query(
      `select public.consume_free_trial($1, $2, $3, $4) as result`,
      [userId, recipeId, idempotencyKey, requestHash]
    );
    const r = rows[0].result;
    return {
      status: r.status,
      freeTrialsUsed: r.free_trials_used,
      freeTrialLimit: r.free_trial_limit,
      lookupId: r.lookup_id
    };
  }

  async recordAdminLookup({ userId, recipeId, requestHash }) {
    const { rows } = await this.pool.query(
      `select public.record_admin_lookup($1, $2, $3) as id`,
      [userId, recipeId, requestHash]
    );
    return rows[0].id;
  }

  /* ---------------- payments ---------------- */

  async createTopup({ userId, provider, orderId, amountKrw, creditsKrw }) {
    const { rows } = await this.pool.query(
      `insert into public.credit_topups (user_id, provider, order_id, amount_krw, credits_krw)
       values ($1, $2, $3, $4, $5)
       returning *`,
      [userId, provider, orderId, amountKrw, creditsKrw]
    );
    return this._mapTopup(rows[0]);
  }

  _mapTopup(row) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      provider: row.provider,
      orderId: row.order_id,
      paymentKey: row.payment_key,
      amountKrw: Number(row.amount_krw),
      creditsKrw: Number(row.credits_krw),
      status: row.status,
      providerPayload: row.provider_payload,
      approvedAt: row.approved_at,
      createdAt: row.created_at
    };
  }

  async findTopupByOrderId(orderId) {
    const { rows } = await this.pool.query(
      `select * from public.credit_topups where order_id = $1 limit 1`,
      [String(orderId || '')]
    );
    return this._mapTopup(rows[0]);
  }

  async applyTopup({ provider, orderId, paymentKey, amountKrw, raw }) {
    const { rows } = await this.pool.query(
      `select public.apply_topup($1, $2, $3, $4, $5) as result`,
      [provider, orderId, paymentKey || null, amountKrw, raw || {}]
    );
    const r = rows[0].result;
    return {
      status: r.status,
      balanceKrw: r.balance_krw === undefined ? undefined : Number(r.balance_krw),
      topupId: r.topup_id,
      amountKrw: r.amount_krw === undefined ? undefined : Number(r.amount_krw),
      expectedKrw: r.expected_krw === undefined ? undefined : Number(r.expected_krw),
      receivedKrw: r.received_krw === undefined ? undefined : Number(r.received_krw),
      state: r.state
    };
  }

  /* ---------------- banners ---------------- */

  _mapBanner(row) {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      advertiserName: row.advertiser_name,
      imageUrl: row.image_url,
      landingUrl: row.landing_url,
      placement: row.placement,
      isActive: row.is_active,
      weight: row.weight,
      impressionsCount: Number(row.impressions_count),
      clicksCount: Number(row.clicks_count),
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      createdAt: row.created_at
    };
  }

  async listActiveBanners(placement) {
    const { rows } = await this.pool.query(
      `select * from public.da_banners
        where is_active = true
          and ($1::text is null or placement = $1)
          and (starts_at is null or starts_at <= now())
          and (ends_at is null or ends_at > now())
        order by weight desc, created_at asc`,
      [placement || null]
    );
    return rows.map((row) => {
      const b = this._mapBanner(row);
      return {
        id: b.id,
        title: b.title,
        description: b.description,
        advertiserName: b.advertiserName,
        imageUrl: b.imageUrl,
        landingUrl: b.landingUrl,
        placement: b.placement,
        weight: b.weight
      };
    });
  }

  async listAllBanners() {
    const { rows } = await this.pool.query(
      `select * from public.da_banners order by placement, weight desc, created_at desc`
    );
    return rows.map((row) => this._mapBanner(row));
  }

  async createBanner(data) {
    const { rows } = await this.pool.query(
      `insert into public.da_banners
         (title, description, advertiser_name, image_url, landing_url, placement,
          is_active, weight, starts_at, ends_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning *`,
      [
        data.title,
        data.description || null,
        data.advertiserName || null,
        data.imageUrl || null,
        data.landingUrl,
        data.placement || 'recipe_footer',
        data.isActive !== false,
        data.weight ?? 100,
        data.startsAt || null,
        data.endsAt || null
      ]
    );
    return this._mapBanner(rows[0]);
  }

  async recordBannerImpressions(ids, meta = {}) {
    const { rows } = await this.pool.query(
      `select public.record_banner_impressions($1::uuid[], $2, $3, $4, $5) as count`,
      [ids, meta.userId || null, meta.sessionId || null, meta.ipHash || null, meta.userAgent || null]
    );
    return Number(rows[0].count || 0);
  }

  async recordBannerClick(id, meta = {}) {
    const { rows } = await this.pool.query(
      `select public.record_banner_click($1, $2, $3, $4, $5) as result`,
      [id, meta.userId || null, meta.sessionId || null, meta.ipHash || null, meta.userAgent || null]
    );
    const r = rows[0].result;
    return { status: r.status, bannerId: r.banner_id, landingUrl: r.landing_url };
  }

  /* ---------------- seed import ---------------- */

  async importSeed(seed) {
    const client = await this.pool.connect();
    try {
      await client.query('begin');

      for (const ing of seed.ingredients) {
        await client.query(
          `insert into public.ingredients
             (slug, name, group_name, unit, measure, coupang_product_id, coupang_url,
              coupang_pack_label, coupang_pack_size, coupang_pack_price_krw,
              wholesale_vendor, wholesale_pack_label, wholesale_pack_size,
              wholesale_pack_price_krw, price_checked_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
           on conflict (slug) do update set
             name = excluded.name,
             group_name = excluded.group_name,
             unit = excluded.unit,
             measure = excluded.measure,
             coupang_product_id = excluded.coupang_product_id,
             coupang_url = excluded.coupang_url,
             coupang_pack_label = excluded.coupang_pack_label,
             coupang_pack_size = excluded.coupang_pack_size,
             coupang_pack_price_krw = excluded.coupang_pack_price_krw,
             wholesale_vendor = excluded.wholesale_vendor,
             wholesale_pack_label = excluded.wholesale_pack_label,
             wholesale_pack_size = excluded.wholesale_pack_size,
             wholesale_pack_price_krw = excluded.wholesale_pack_price_krw,
             price_checked_at = excluded.price_checked_at,
             updated_at = now()`,
          [
            ing.slug, ing.name, ing.group, ing.unit, ing.measure,
            ing.coupang.productId, ing.coupang.url, ing.coupang.label,
            ing.coupang.size, ing.coupang.priceKrw,
            ing.wholesale.vendor, ing.wholesale.label, ing.wholesale.size,
            ing.wholesale.priceKrw, seed.priceCheckedAt
          ]
        );
      }

      const { rows: ingRows } = await client.query(`select id, slug from public.ingredients`);
      const ingId = new Map(ingRows.map((r) => [r.slug, r.id]));

      for (const recipe of seed.recipes) {
        const { rows } = await client.query(
          `insert into public.recipes
             (slug, name, emoji, category, tagline, intro, bench_menu, bench_price_krw,
              bench_serves, bench_hint, serving_sizes, price_checked_at, sort_order, is_active)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true)
           on conflict (slug) do update set
             name = excluded.name, emoji = excluded.emoji, category = excluded.category,
             tagline = excluded.tagline, intro = excluded.intro,
             bench_menu = excluded.bench_menu, bench_price_krw = excluded.bench_price_krw,
             bench_serves = excluded.bench_serves, bench_hint = excluded.bench_hint,
             serving_sizes = excluded.serving_sizes, price_checked_at = excluded.price_checked_at,
             sort_order = excluded.sort_order, is_active = true, updated_at = now()
           returning id`,
          [
            recipe.slug, recipe.name, recipe.emoji, recipe.category, recipe.tagline,
            recipe.intro, recipe.bench.menu, recipe.bench.priceKrw, recipe.bench.serves,
            recipe.bench.hint, recipe.servingSizes, recipe.priceCheckedAt, recipe.sortOrder
          ]
        );
        const recipeId = rows[0].id;

        await client.query(`delete from public.recipe_styles where recipe_id = $1`, [recipeId]);
        await client.query(`delete from public.recipe_ingredients where recipe_id = $1`, [recipeId]);
        await client.query(`delete from public.recipe_steps where recipe_id = $1`, [recipeId]);
        await client.query(`delete from public.recipe_benchmarks where recipe_id = $1`, [recipeId]);

        for (const style of recipe.styles) {
          await client.query(
            `insert into public.recipe_styles (recipe_id, style, label, description, sort_order)
             values ($1,$2,$3,$4,$5)`,
            [recipeId, style.style, style.label, style.description, style.sortOrder]
          );
          for (const row of style.ingredients) {
            const ingredientId = ingId.get(row.slug);
            if (!ingredientId) continue;
            await client.query(
              `insert into public.recipe_ingredients
                 (recipe_id, ingredient_id, style, per_serving_g, loss_rate, sort_order)
               values ($1,$2,$3,$4,$5,$6)`,
              [recipeId, ingredientId, style.style, row.perServingG, row.lossRate, row.sortOrder]
            );
          }
          for (const step of style.steps) {
            await client.query(
              `insert into public.recipe_steps
                 (recipe_id, style, purpose, phase, sort_order, title, body)
               values ($1,$2,$3,$4,$5,$6,$7)`,
              [recipeId, style.style, step.purpose, step.phase, step.sortOrder, step.title, step.body]
            );
          }
        }

        for (const b of recipe.benchmarks) {
          await client.query(
            `insert into public.recipe_benchmarks
               (recipe_id, name, kind, region, gu, area, address, menus, evidence,
                point, source_url, source_label, lat, lng, sort_order)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
            [
              recipeId, b.name, b.kind, b.region, b.gu, b.area, b.address,
              JSON.stringify(b.menus), JSON.stringify(b.evidence), b.point,
              b.sourceUrl, b.sourceLabel, b.lat, b.lng, b.sortOrder
            ]
          );
        }

        await client.query(
          `insert into public.recipe_markets
             (recipe_id, keyword, sub_keywords, related_keywords, commerce, sns,
              insight, season_index, season_note, industry, revenue_stores)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           on conflict (recipe_id) do update set
             keyword = excluded.keyword, sub_keywords = excluded.sub_keywords,
             related_keywords = excluded.related_keywords, commerce = excluded.commerce,
             sns = excluded.sns, insight = excluded.insight,
             season_index = excluded.season_index, season_note = excluded.season_note,
             industry = excluded.industry, revenue_stores = excluded.revenue_stores,
             updated_at = now()`,
          [
            recipeId, JSON.stringify(recipe.market.keyword),
            JSON.stringify(recipe.market.subKeywords),
            JSON.stringify(recipe.market.relatedKeywords),
            JSON.stringify(recipe.market.commerce),
            JSON.stringify(recipe.market.sns),
            recipe.market.insight, recipe.market.seasonIndex,
            recipe.market.seasonNote, recipe.market.industry,
            JSON.stringify(recipe.market.revenueStores)
          ]
        );
      }

      const { rows: bannerCount } = await client.query(`select count(*)::int as n from public.da_banners`);
      if (bannerCount[0].n === 0) {
        for (const b of seed.banners) {
          await client.query(
            `insert into public.da_banners
               (title, description, advertiser_name, image_url, landing_url, placement, is_active, weight)
             values ($1,$2,$3,$4,$5,$6,true,$7)`,
            [b.title, b.description, b.advertiserName, b.imageUrl, b.landingUrl, b.placement, b.weight]
          );
        }
      }

      await client.query('commit');
    } catch (err) {
      await client.query('rollback');
      throw err;
    } finally {
      client.release();
    }
  }
}
