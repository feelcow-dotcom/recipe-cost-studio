import crypto from 'node:crypto';

const nowIso = () => new Date().toISOString();
const clone = (value) => structuredClone(value);

/**
 * 인메모리 저장소 — 개발·테스트용.
 * 실제 서비스에서는 PgStore 를 사용하세요. 돈 계산 규칙은 SQL 함수와 동일하게 맞췄습니다.
 */
export class MemoryStore {
  constructor(seed) {
    this.seed = seed;
    this.users = new Map();
    this.usersByName = new Map();
    this.profiles = new Map();
    this.wallets = new Map();
    this.ledger = [];
    this.topups = new Map(); // orderId -> topup
    this.lookups = [];
    this.lookupsByKey = new Map();
    this.recipes = [];
    this.recipeBySlug = new Map();
    this.banners = [];
  }

  async init() {
    const ingredientById = new Map();
    for (const raw of this.seed.ingredients) {
      const id = crypto.randomUUID();
      ingredientById.set(raw.slug, {
        id,
        slug: raw.slug,
        name: raw.name,
        group: raw.group,
        unit: raw.unit,
        measure: clone(raw.measure || {}),
        coupang: { ...raw.coupang },
        wholesale: { ...raw.wholesale }
      });
    }
    this.ingredientById = ingredientById;

    for (const raw of this.seed.recipes) {
      const styles = raw.styles.map((style) => ({
        style: style.style,
        label: style.label,
        description: style.description,
        sortOrder: style.sortOrder,
        ingredients: style.ingredients.map((row) => ({
          ingredient: clone(ingredientById.get(row.slug)),
          perServingG: Number(row.perServingG),
          lossRate: Number(row.lossRate),
          sortOrder: row.sortOrder
        })).filter((row) => row.ingredient),
        steps: style.steps.map((s) => ({ ...s }))
      }));
      const recipe = {
        id: crypto.randomUUID(),
        slug: raw.slug,
        name: raw.name,
        emoji: raw.emoji,
        category: raw.category,
        tagline: raw.tagline,
        intro: raw.intro,
        benchMenu: raw.bench.menu,
        benchPriceKrw: raw.bench.priceKrw,
        benchServes: raw.bench.serves,
        benchHint: raw.bench.hint,
        servingSizes: [...raw.servingSizes],
        priceCheckedAt: raw.priceCheckedAt,
        sortOrder: raw.sortOrder
      };
      const bundle = {
        recipe,
        styles,
        benchmarks: raw.benchmarks.map((b) => ({ ...b, menus: clone(b.menus), evidence: clone(b.evidence) })),
        market: clone(raw.market)
      };
      this.recipes.push(bundle);
      this.recipeBySlug.set(raw.slug, bundle);
    }
    this.recipes.sort((a, b) => a.recipe.sortOrder - b.recipe.sortOrder);

    this.banners = this.seed.banners.map((b) => ({
      id: crypto.randomUUID(),
      title: b.title,
      description: b.description,
      advertiserName: b.advertiserName,
      imageUrl: b.imageUrl,
      landingUrl: b.landingUrl,
      placement: b.placement,
      isActive: true,
      weight: b.weight ?? 100,
      impressionsCount: 0,
      clicksCount: 0,
      startsAt: null,
      endsAt: null,
      seedKey: b.key
    }));
    this.bannerEvents = [];
  }

  async close() {}

  /* ---------------- users ---------------- */

  _userView(user) {
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      status: user.status,
      freeTrialsUsed: user.freeTrialsUsed,
      freeTrialLimit: user.freeTrialLimit,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    };
  }

  async findUserByUsername(username) {
    const user = this.usersByName.get(String(username || '').trim().toLowerCase());
    if (!user) return null;
    return { ...this._userView(user), passwordHash: user.passwordHash };
  }

  async findUserById(id) {
    const user = this.users.get(id);
    return user ? this._userView(user) : null;
  }

  async createUser({ username, passwordHash, role = 'user', displayName = null, freeTrialLimit = 2 }) {
    const normalized = String(username).trim().toLowerCase();
    if (this.usersByName.has(normalized)) {
      const err = new Error('이미 사용 중인 아이디입니다.');
      err.code = 'USERNAME_TAKEN';
      throw err;
    }
    const user = {
      id: crypto.randomUUID(),
      username: normalized,
      passwordHash,
      role,
      status: 'active',
      freeTrialsUsed: 0,
      freeTrialLimit: Math.max(0, Math.min(2, Number(freeTrialLimit))),
      createdAt: nowIso(),
      lastLoginAt: null
    };
    this.users.set(user.id, user);
    this.usersByName.set(normalized, user);
    this.profiles.set(user.id, {
      userId: user.id,
      displayName: displayName || normalized,
      businessName: null,
      phone: null,
      marketingOptIn: false
    });
    this.wallets.set(user.id, {
      userId: user.id,
      balanceKrw: 0,
      lifetimeTopupKrw: 0,
      lifetimeSpentKrw: 0,
      updatedAt: nowIso()
    });
    return this._userView(user);
  }

  async getAccount(userId) {
    const user = this.users.get(userId);
    if (!user) return null;
    return {
      user: this._userView(user),
      profile: this.profiles.get(userId) || null,
      wallet: this.getWalletSync(userId)
    };
  }

  async touchLogin(userId) {
    const user = this.users.get(userId);
    if (user) user.lastLoginAt = nowIso();
  }

  /* ---------------- recipes ---------------- */

  async listRecipeBundles() {
    return this.recipes;
  }

  async getRecipeBundle(slug) {
    return this.recipeBySlug.get(String(slug || '')) || null;
  }

  /* ---------------- wallet / ledger ---------------- */

  getWalletSync(userId) {
    const w = this.wallets.get(userId);
    return w ? { ...w } : { userId, balanceKrw: 0, lifetimeTopupKrw: 0, lifetimeSpentKrw: 0 };
  }

  async getWallet(userId) {
    return this.getWalletSync(userId);
  }

  async listLedger(userId, limit = 20) {
    return this.ledger
      .filter((e) => e.userId === userId)
      .sort((a, b) => (a.createdAt === b.createdAt ? b.id - a.id : (a.createdAt < b.createdAt ? 1 : -1)))
      .slice(0, limit)
      .map((e) => ({ ...e }));
  }

  _findLookup(key) {
    return key ? this.lookupsByKey.get(key) || null : null;
  }

  async consumeCreditLookup({ userId, recipeId, idempotencyKey, requestHash, priceKrw }) {
    const existing = this._findLookup(idempotencyKey);
    if (existing) {
      if (existing.userId !== userId) throw new Error('IDEMPOTENCY_OWNER_MISMATCH');
      if (existing.accessMode !== 'credit' || existing.requestHash !== requestHash) {
        return { status: 'conflict', lookupId: existing.id };
      }
      return {
        status: 'replayed',
        balanceKrw: existing.balanceAfterKrw,
        chargedKrw: existing.chargedKrw,
        lookupId: existing.id
      };
    }

    const wallet = this.wallets.get(userId);
    if (!wallet) return { status: 'wallet_not_found' };
    if (wallet.balanceKrw < priceKrw) {
      return { status: 'insufficient', balanceKrw: wallet.balanceKrw, requiredKrw: priceKrw };
    }

    wallet.balanceKrw -= priceKrw;
    wallet.lifetimeSpentKrw += priceKrw;
    wallet.updatedAt = nowIso();

    const lookup = {
      id: crypto.randomUUID(),
      userId,
      recipeId,
      accessMode: 'credit',
      chargedKrw: priceKrw,
      balanceAfterKrw: wallet.balanceKrw,
      idempotencyKey,
      requestHash,
      createdAt: nowIso()
    };
    this.lookups.push(lookup);
    this.lookupsByKey.set(idempotencyKey, lookup);
    const ledger = {
      id: this.ledger.length + 1,
      userId,
      kind: 'lookup_charge',
      amountKrw: -priceKrw,
      balanceAfterKrw: wallet.balanceKrw,
      idempotencyKey,
      lookupId: lookup.id,
      recipeId,
      memo: '레시피 조회 1회',
      createdAt: nowIso()
    };
    this.ledger.push(ledger);

    return {
      status: 'charged',
      balanceKrw: wallet.balanceKrw,
      chargedKrw: priceKrw,
      lookupId: lookup.id,
      ledgerId: ledger.id
    };
  }

  async consumeFreeTrial({ userId, recipeId, idempotencyKey, requestHash }) {
    const existing = this._findLookup(idempotencyKey);
    if (existing) {
      if (existing.userId !== userId) throw new Error('IDEMPOTENCY_OWNER_MISMATCH');
      if (existing.accessMode !== 'free_trial' || existing.requestHash !== requestHash) {
        return { status: 'conflict', lookupId: existing.id };
      }
      const user = this.users.get(userId);
      return {
        status: 'replayed',
        freeTrialsUsed: user.freeTrialsUsed,
        freeTrialLimit: user.freeTrialLimit,
        lookupId: existing.id
      };
    }

    const user = this.users.get(userId);
    if (!user || user.status !== 'active') return { status: 'account_inactive' };
    if (user.freeTrialsUsed >= user.freeTrialLimit) {
      return {
        status: 'exhausted',
        freeTrialsUsed: user.freeTrialsUsed,
        freeTrialLimit: user.freeTrialLimit
      };
    }

    user.freeTrialsUsed += 1;
    const wallet = this.wallets.get(userId);
    const lookup = {
      id: crypto.randomUUID(),
      userId,
      recipeId,
      accessMode: 'free_trial',
      chargedKrw: 0,
      balanceAfterKrw: wallet ? wallet.balanceKrw : 0,
      idempotencyKey,
      requestHash,
      createdAt: nowIso()
    };
    this.lookups.push(lookup);
    this.lookupsByKey.set(idempotencyKey, lookup);

    return {
      status: 'ok',
      freeTrialsUsed: user.freeTrialsUsed,
      freeTrialLimit: user.freeTrialLimit,
      lookupId: lookup.id
    };
  }

  async recordAdminLookup({ userId, recipeId, requestHash }) {
    const lookup = {
      id: crypto.randomUUID(),
      userId,
      recipeId,
      accessMode: 'admin',
      chargedKrw: 0,
      balanceAfterKrw: null,
      idempotencyKey: null,
      requestHash,
      createdAt: nowIso()
    };
    this.lookups.push(lookup);
    return lookup.id;
  }

  /* ---------------- payments ---------------- */

  async createTopup({ userId, provider, orderId, amountKrw, creditsKrw }) {
    if (this.topups.has(orderId)) {
      const err = new Error('이미 존재하는 주문번호입니다.');
      err.code = 'ORDER_TAKEN';
      throw err;
    }
    const topup = {
      id: crypto.randomUUID(),
      userId,
      provider,
      orderId,
      paymentKey: null,
      amountKrw,
      creditsKrw,
      status: 'pending',
      providerPayload: null,
      approvedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    this.topups.set(orderId, topup);
    return { ...topup };
  }

  async findTopupByOrderId(orderId) {
    const topup = this.topups.get(String(orderId || ''));
    return topup ? { ...topup } : null;
  }

  async applyTopup({ provider, orderId, paymentKey, amountKrw, raw }) {
    const topup = this.topups.get(String(orderId || ''));
    if (!topup) return { status: 'order_not_found' };
    if (topup.provider !== provider) return { status: 'provider_mismatch' };
    if (Number(topup.amountKrw) !== Number(amountKrw)) {
      return {
        status: 'amount_mismatch',
        expectedKrw: topup.amountKrw,
        receivedKrw: Number(amountKrw)
      };
    }

    const wallet = this.wallets.get(topup.userId);
    if (topup.status === 'paid') {
      return {
        status: 'replayed',
        balanceKrw: wallet ? wallet.balanceKrw : 0,
        topupId: topup.id,
        amountKrw: topup.amountKrw
      };
    }
    if (!['pending', 'failed'].includes(topup.status)) {
      return { status: 'invalid_state', state: topup.status };
    }

    if (!wallet) {
      this.wallets.set(topup.userId, {
        userId: topup.userId,
        balanceKrw: 0,
        lifetimeTopupKrw: 0,
        lifetimeSpentKrw: 0,
        updatedAt: nowIso()
      });
    }
    const target = this.wallets.get(topup.userId);

    topup.status = 'paid';
    topup.paymentKey = paymentKey || topup.paymentKey;
    topup.providerPayload = raw || {};
    topup.approvedAt = nowIso();
    topup.updatedAt = nowIso();

    target.balanceKrw += topup.creditsKrw;
    target.lifetimeTopupKrw += topup.creditsKrw;
    target.updatedAt = nowIso();

    const ledgerKey = `topup:${topup.orderId}`;
    if (!this.ledger.some((e) => e.idempotencyKey === ledgerKey)) {
      this.ledger.push({
        id: this.ledger.length + 1,
        userId: topup.userId,
        kind: 'topup',
        amountKrw: topup.creditsKrw,
        balanceAfterKrw: target.balanceKrw,
        idempotencyKey: ledgerKey,
        topupId: topup.id,
        memo: `${provider} 충전 ${topup.amountKrw}원`,
        createdAt: nowIso()
      });
    }

    return {
      status: 'credited',
      balanceKrw: target.balanceKrw,
      topupId: topup.id,
      amountKrw: topup.amountKrw
    };
  }

  /* ---------------- banners ---------------- */

  _bannerActive(banner, at = new Date()) {
    if (!banner.isActive) return false;
    if (banner.startsAt && new Date(banner.startsAt) > at) return false;
    if (banner.endsAt && new Date(banner.endsAt) <= at) return false;
    return true;
  }

  async listActiveBanners(placement) {
    return this.banners
      .filter((b) => (!placement || b.placement === placement) && this._bannerActive(b))
      .sort((a, b) => b.weight - a.weight)
      .map((b) => ({
        id: b.id,
        title: b.title,
        description: b.description,
        advertiserName: b.advertiserName,
        imageUrl: b.imageUrl,
        landingUrl: b.landingUrl,
        placement: b.placement,
        weight: b.weight
      }));
  }

  async listAllBanners() {
    return this.banners.map((b) => ({ ...b }));
  }

  async createBanner(data) {
    const banner = {
      id: crypto.randomUUID(),
      title: data.title,
      description: data.description || null,
      advertiserName: data.advertiserName || null,
      imageUrl: data.imageUrl || null,
      landingUrl: data.landingUrl,
      placement: data.placement || 'recipe_footer',
      isActive: data.isActive !== false,
      weight: data.weight ?? 100,
      impressionsCount: 0,
      clicksCount: 0,
      startsAt: data.startsAt || null,
      endsAt: data.endsAt || null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    this.banners.push(banner);
    return { ...banner };
  }

  async recordBannerImpressions(ids, meta = {}) {
    let count = 0;
    for (const id of new Set(ids || [])) {
      const banner = this.banners.find((b) => b.id === id);
      if (!banner || !this._bannerActive(banner)) continue;
      banner.impressionsCount += 1;
      this.bannerEvents.push({
        bannerId: id,
        eventType: 'impression',
        userId: meta.userId || null,
        sessionId: meta.sessionId || null,
        ipHash: meta.ipHash || null,
        userAgent: meta.userAgent || null,
        createdAt: nowIso()
      });
      count += 1;
    }
    return count;
  }

  async recordBannerClick(id, meta = {}) {
    const banner = this.banners.find((b) => b.id === id);
    if (!banner || !this._bannerActive(banner)) return { status: 'inactive' };
    banner.clicksCount += 1;
    this.bannerEvents.push({
      bannerId: id,
      eventType: 'click',
      userId: meta.userId || null,
      sessionId: meta.sessionId || null,
      ipHash: meta.ipHash || null,
      userAgent: meta.userAgent || null,
      createdAt: nowIso()
    });
    return { status: 'ok', bannerId: id, landingUrl: banner.landingUrl };
  }
}
