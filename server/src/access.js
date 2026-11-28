import { badRequest } from './errors.js';
import { COUPANG_DISCLOSURE } from './lib/coupang.js';

export const STYLES = ['standard', 'chef', 'blogger'];
export const PURPOSES = ['home', 'shop'];
export const SOURCE_MODES = ['auto', 'cw', 'wh'];

export function parseRecipeQuery(query, bundle) {
  const servingsRaw = query.servings === undefined ? 1 : Number(query.servings);
  if (!Number.isInteger(servingsRaw) || servingsRaw < 1 || servingsRaw > 2000) {
    throw badRequest('servings 는 1~2000 사이의 정수여야 합니다.', 'INVALID_SERVINGS');
  }
  const purpose = query.purpose || 'home';
  if (!PURPOSES.includes(purpose)) {
    throw badRequest('purpose 는 home 또는 shop 이어야 합니다.', 'INVALID_PURPOSE');
  }
  const availableStyles = bundle.styles.map((s) => s.style);
  const style = query.style || 'standard';
  if (!availableStyles.includes(style)) {
    throw badRequest(`style 은 ${availableStyles.join(', ')} 중 하나여야 합니다.`, 'INVALID_STYLE');
  }
  const sourceMode = query.source || 'auto';
  if (!SOURCE_MODES.includes(sourceMode)) {
    throw badRequest('source 는 auto, cw, wh 중 하나여야 합니다.', 'INVALID_SOURCE');
  }
  return { servings: servingsRaw, purpose, style, sourceMode };
}

export function findStyle(bundle, styleId) {
  return bundle.styles.find((s) => s.style === styleId) || bundle.styles[0];
}

const round2 = (n) => Math.round(n * 100) / 100;
const roundMoney = (n) => Math.round(n);

export function computeRows(bundle, { style, servings, purpose, sourceMode }) {
  const selected = findStyle(bundle, style);
  const autoKey = purpose === 'shop' ? 'wh' : 'cw';
  return selected.ingredients
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((row) => {
      const ing = row.ingredient;
      const need = row.perServingG * servings * (1 + row.lossRate);
      const build = (key) => {
        const pack = key === 'cw' ? ing.coupang : ing.wholesale;
        const packs = Math.max(1, Math.ceil(need / pack.size));
        const buyKrw = packs * pack.priceKrw;
        const useKrw = (need / pack.size) * pack.priceKrw;
        return {
          source: key === 'cw' ? 'coupang' : 'wholesale',
          packLabel: pack.label,
          packSize: pack.size,
          packPriceKrw: pack.priceKrw,
          packs,
          buyKrw: roundMoney(buyKrw),
          useKrw: roundMoney(useKrw)
        };
      };
      const activeKey = sourceMode === 'auto' ? autoKey : sourceMode;
      return {
        slug: ing.slug,
        name: ing.name,
        group: ing.group,
        unit: ing.unit,
        measure: ing.measure,
        coupangProductId: ing.coupang.productId,
        coupangUrl: ing.coupang.url,
        perServingQty: round2(row.perServingG),
        totalQty: round2(need),
        lossRate: row.lossRate,
        options: { coupang: build('cw'), wholesale: build('wh') },
        selected: activeKey === 'cw' ? 'coupang' : 'wholesale',
        selectedRow: activeKey === 'cw' ? build('cw') : build('wh')
      };
    });
}

export function buildPricing(rows, servings) {
  const totalUseKrw = roundMoney(rows.reduce((s, r) => s + r.selectedRow.useKrw, 0));
  const totalBuyKrw = roundMoney(rows.reduce((s, r) => s + r.selectedRow.buyKrw, 0));
  const perPersonKrw = roundMoney(totalUseKrw / servings);
  return {
    totalUseKrw,
    totalBuyKrw,
    totalPacks: rows.reduce((s, r) => s + r.selectedRow.packs, 0),
    perPersonKrw
  };
}

export function benchPerPerson(recipe) {
  if (!recipe.benchServes || !recipe.benchPriceKrw) return null;
  return Math.round(recipe.benchPriceKrw / recipe.benchServes);
}

export function buildCatalog(bundles) {
  return bundles.map((bundle) => {
    const standard = findStyle(bundle, 'standard');
    const rows = computeRows(bundle, { style: standard.style, servings: 1, purpose: 'home', sourceMode: 'auto' });
    const pricing = buildPricing(rows, 1);
    return {
      slug: bundle.recipe.slug,
      name: bundle.recipe.name,
      emoji: bundle.recipe.emoji,
      tagline: bundle.recipe.tagline,
      category: bundle.recipe.category,
      perPersonCostKrw: pricing.perPersonKrw,
      benchPerPersonKrw: benchPerPerson(bundle.recipe),
      styleLabels: bundle.styles.map((s) => ({ style: s.style, label: s.label })),
      servingSizes: bundle.recipe.servingSizes,
      priceCheckedAt: bundle.recipe.priceCheckedAt
    };
  });
}

function processFor(style) {
  const out = {};
  for (const purpose of PURPOSES) {
    out[purpose] = { prep: [], cook: [], tip: [] };
    for (const step of style.steps.filter((s) => s.purpose === purpose)) {
      if (!out[purpose][step.phase]) continue;
      out[purpose][step.phase].push({ title: step.title, body: step.body });
    }
  }
  return out;
}

function benchmarksFor(bundle) {
  return bundle.benchmarks.map((b) => {
    const first = Array.isArray(b.menus) && b.menus.length ? b.menus[0] : null;
    return {
      name: b.name,
      region: b.region,
      gu: b.gu,
      area: b.area,
      address: b.address,
      menus: b.menus,
      evidence: b.evidence,
      point: b.point,
      perPersonKrw: first && first.serves ? Math.round(first.price / first.serves) : null,
      sourceUrl: b.sourceUrl,
      sourceLabel: b.sourceLabel,
      lat: b.lat,
      lng: b.lng
    };
  });
}

export function buildFullPayload(bundle, opts, access) {
  const style = findStyle(bundle, opts.style);
  const rows = computeRows(bundle, opts);
  const pricing = buildPricing(rows, opts.servings);
  const benchPer = benchPerPerson(bundle.recipe);
  const costRatePct = benchPer ? Math.round((pricing.perPersonKrw / benchPer) * 1000) / 10 : null;

  return {
    ok: true,
    access,
    recipe: {
      slug: bundle.recipe.slug,
      name: bundle.recipe.name,
      emoji: bundle.recipe.emoji,
      category: bundle.recipe.category,
      tagline: bundle.recipe.tagline,
      intro: bundle.recipe.intro,
      servings: opts.servings,
      purpose: opts.purpose,
      sourceMode: opts.sourceMode,
      style: { id: style.style, label: style.label, description: style.description },
      priceCheckedAt: bundle.recipe.priceCheckedAt
    },
    pricing: {
      ...pricing,
      benchPerPersonKrw: benchPer,
      costRatePct,
      marginPerPersonKrw: benchPer === null ? null : benchPer - pricing.perPersonKrw,
      bench: {
        menu: bundle.recipe.benchMenu,
        priceKrw: bundle.recipe.benchPriceKrw,
        serves: bundle.recipe.benchServes,
        hint: bundle.recipe.benchHint
      }
    },
    ingredients: rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      group: r.group,
      unit: r.unit,
      perServingQty: r.perServingQty,
      totalQty: r.totalQty,
      lossRate: r.lossRate,
      selected: r.selected,
      selectedPack: r.selectedRow,
      coupang: {
        ...r.options.coupang,
        productId: r.coupangProductId,
        url: r.coupangUrl
      },
      wholesale: r.options.wholesale
    })),
    process: processFor(style),
    benchmarks: benchmarksFor(bundle),
    market: bundle.market,
    affiliate: {
      provider: 'coupang_partners',
      disclosure: COUPANG_DISCLOSURE
    }
  };
}

export function buildTeaserPayload(bundle, opts, access) {
  const style = findStyle(bundle, opts.style);
  const rows = computeRows(bundle, opts);
  const pricing = buildPricing(rows, opts.servings);
  return {
    ok: true,
    access: {
      ...access,
      summaryRatio: 0.15
    },
    recipe: {
      slug: bundle.recipe.slug,
      name: bundle.recipe.name,
      emoji: bundle.recipe.emoji,
      category: bundle.recipe.category,
      tagline: bundle.recipe.tagline,
      servings: opts.servings,
      purpose: opts.purpose,
      style: { id: style.style, label: style.label },
      priceCheckedAt: bundle.recipe.priceCheckedAt
    },
    perPersonCostKrw: pricing.perPersonKrw,
    ingredients: rows.slice(0, 3).map((r) => ({
      name: r.name,
      unit: r.unit,
      perServingQty: r.perServingQty,
      totalQty: r.totalQty
    })),
    ingredientCount: rows.length,
    locked: {
      fields: ['ingredients[3+]', 'wholesalePrices', 'orderQuantities', 'process', 'benchmarks', 'market'],
      message: '무료 체험은 핵심 15% 요약입니다. 전체 재료·도매 단가·조리 공정·맛집·시장성 데이터는 잠겨 있습니다.',
      hiddenIngredientCount: Math.max(0, rows.length - 3)
    },
    upgrade: {
      pricePerLookupKrw: access.pricePerLookupKrw,
      topupUnitKrw: access.topupUnitKrw,
      ordersEndpoint: 'POST /api/payments/orders',
      message: '10,000원 단위로 충전하면 조회 1회당 500원으로 전체 데이터를 볼 수 있습니다.'
    }
  };
}
