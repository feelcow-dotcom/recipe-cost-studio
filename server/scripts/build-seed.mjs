#!/usr/bin/env node
/**
 * 1단계 프로토타입의 data.js / restaurants.js 를 읽어
 * 서버 시드(src/data/seed.json)를 만듭니다.
 *
 *   node scripts/build-seed.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, '..');
const prototypeRoot = path.resolve(serverRoot, '..');

function loadGlobals(file, names, globals) {
  const source = fs.readFileSync(file, 'utf8');
  const context = vm.createContext({ console, ...globals });
  const exportLine = `\n;globalThis.__RCS_EXPORT = { ${names.join(', ')} };`;
  vm.runInContext(source + exportLine, context, { filename: file });
  return context.__RCS_EXPORT;
}

const data = loadGlobals(
  path.join(prototypeRoot, 'data.js'),
  ['ING', 'MENUS', 'PRICE_CHECKED'],
  {}
);
const rest = loadGlobals(
  path.join(prototypeRoot, 'restaurants.js'),
  ['RESTAURANTS', 'MARKET', 'SEASON', 'SEASON_INFO', 'GEO', 'MENU_INDUSTRY'],
  {}
);

const SEED_VERSION = 1;
const uuid = () => crypto.randomUUID();
const round = (n, digits = 3) => Math.round(n * 10 ** digits) / 10 ** digits;

function unitOf(id) {
  return ['soy_sauce', 'soup_soy', 'sesame_oil', 'perilla_oil', 'broth', 'oligo'].includes(id) ? 'ml' : 'g';
}

function buildStyleIngredients(menu, style) {
  const map = new Map();
  const order = [];
  for (const item of menu.base) {
    if (!map.has(item.id)) {
      map.set(item.id, { id: item.id, g: item.g, loss: item.loss });
      order.push(item.id);
    }
  }
  for (const id of style.remove || []) {
    map.delete(id);
  }
  for (const [id, mult] of Object.entries(style.mult || {})) {
    if (map.has(id)) map.get(id).g *= mult;
  }
  for (const add of style.add || []) {
    if (map.has(add.id)) {
      map.get(add.id).g += add.g;
    } else {
      map.set(add.id, { id: add.id, g: add.g, loss: add.loss || 0 });
      order.push(add.id);
    }
  }
  return order
    .filter((id) => map.has(id) && data.ING[id])
    .map((id, index) => {
      const row = map.get(id);
      return {
        slug: id,
        perServingG: round(row.g),
        lossRate: round(row.loss || 0, 4),
        sortOrder: index
      };
    });
}

function buildSteps(style) {
  const rows = [];
  let order = 0;
  for (const prep of style.prep || []) {
    rows.push({ purpose: 'home', phase: 'prep', sortOrder: order++, title: prep.t, body: prep.home });
    rows.push({ purpose: 'shop', phase: 'prep', sortOrder: order++, title: prep.t, body: prep.shop });
  }
  order = 0;
  for (const step of style.steps || []) {
    rows.push({ purpose: 'home', phase: 'cook', sortOrder: order++, title: step.t, body: step.home });
    rows.push({ purpose: 'shop', phase: 'cook', sortOrder: order++, title: step.t, body: step.shop });
  }
  order = 0;
  for (const tip of style.tips?.home || []) {
    rows.push({ purpose: 'home', phase: 'tip', sortOrder: order++, title: '팁', body: tip });
  }
  order = 0;
  for (const tip of style.tips?.shop || []) {
    rows.push({ purpose: 'shop', phase: 'tip', sortOrder: order++, title: '운영 팁', body: tip });
  }
  // purpose 별 sortOrder 가 겹치지 않도록 phase 순서를 더해 정규화
  const phaseBase = { prep: 0, cook: 100, tip: 200 };
  rows.forEach((r) => { r.sortOrder += phaseBase[r.phase]; });
  return rows;
}

const ingredients = Object.entries(data.ING).map(([slug, ing]) => ({
  slug,
  name: ing.name,
  group: ing.group,
  unit: unitOf(slug),
  measure: ing.measure || {},
  coupang: {
    productId: null, // 실제 상품 매핑 전에는 null. URL은 검색 URL로 유효하다.
    url: 'https://www.coupang.com/np/search?q=' + encodeURIComponent(ing.name),
    label: ing.cw.label,
    size: ing.cw.size,
    priceKrw: ing.cw.price
  },
  wholesale: {
    vendor: '도매식자재몰(식봄·푸드팡 등) 벌크 참고가',
    label: ing.wh.label,
    size: ing.wh.size,
    priceKrw: ing.wh.price
  }
}));

const recipes = data.MENUS.map((menu, menuIndex) => {
  const restaurants = rest.RESTAURANTS[menu.id] || [];
  const market = rest.MARKET[menu.id] || {};
  return {
    slug: menu.id,
    name: menu.name,
    emoji: menu.emoji,
    category: menu.tag,
    tagline: menu.tag,
    intro: menu.intro,
    bench: {
      menu: menu.bench.menu,
      priceKrw: menu.bench.price,
      serves: menu.bench.serves,
      hint: menu.bench.hint
    },
    servingSizes: [1, 10, 100],
    priceCheckedAt: data.PRICE_CHECKED,
    sortOrder: menuIndex,
    styles: Object.entries(menu.styles).map(([styleId, style], styleIndex) => ({
      style: styleId,
      label: style.label,
      description: style.desc,
      sortOrder: styleIndex,
      ingredients: buildStyleIngredients(menu, style),
      steps: buildSteps(style)
    })),
    benchmarks: restaurants.map((r, i) => {
      const geo = rest.GEO[r.name] || [];
      return {
        name: r.name,
        kind: r.kind || null,
        region: r.region || null,
        gu: r.gu || null,
        area: r.area || null,
        address: r.address || null,
        menus: r.menus || [],
        evidence: r.evidence || [],
        point: r.point || null,
        sourceUrl: r.src || null,
        sourceLabel: r.srcLabel || null,
        lat: geo[0] ?? null,
        lng: geo[1] ?? null,
        sortOrder: i
      };
    }),
    market: {
      keyword: market.keyword || {},
      subKeywords: market.sub || [],
      relatedKeywords: market.related || [],
      commerce: market.commerce || {},
      sns: market.sns || {},
      insight: market.insight || '',
      seasonIndex: rest.SEASON[menu.id] || [],
      seasonNote: rest.SEASON_INFO[menu.id]?.note || '',
      industry: rest.MENU_INDUSTRY[menu.id] || '',
      revenueStores: market.stores || []
    }
  };
});

const banners = [
  {
    key: 'secret-sauce',
    title: '비법재료 — 3년 숙성 참기름',
    description: '보쌈·나물에 두 방울. 업소용 1.8L 대용량으로 원가 부담 없이 향을 올리세요.',
    advertiserName: '데모 광고 · 참기름 브랜드',
    imageUrl: '/ads/banner-secret-sauce.jpg',
    landingUrl: 'https://example.com/ads/secret-sauce',
    placement: 'recipe_footer',
    weight: 100
  },
  {
    key: 'wholesale-ingredients',
    title: '추천 식자재 — 업소용 대용량 도매',
    description: '앞다리 5kg·김치 10kg·등뼈 10kg. 매장 발주 단가를 한 번에 비교하세요.',
    advertiserName: '데모 광고 · 식자재 도매몰',
    imageUrl: '/ads/banner-wholesale.jpg',
    landingUrl: 'https://example.com/ads/wholesale',
    placement: 'recipe_footer',
    weight: 90
  },
  {
    key: 'soup-base',
    title: '비법 육수 베이스 — 사골 12시간',
    description: '감자탕·김치찌개 육수 공정을 30분 줄이는 업소용 베이스.',
    advertiserName: '데모 광고 · 육수 베이스',
    imageUrl: '/ads/banner-soup.jpg',
    landingUrl: 'https://example.com/ads/soup-base',
    placement: 'cost_footer',
    weight: 100
  },
  {
    key: 'aged-kimchi',
    title: '추천 식자재 — 묵은지 10kg',
    description: '2년 숙성 묵은지 업소용 벌크. 김치찌개·김치찜 원가를 낮춥니다.',
    advertiserName: '데모 광고 · 김치 전문',
    imageUrl: '/ads/banner-kimchi.jpg',
    landingUrl: 'https://example.com/ads/aged-kimchi',
    placement: 'cost_footer',
    weight: 80
  }
];

const seed = {
  version: SEED_VERSION,
  generatedAt: new Date().toISOString(),
  priceCheckedAt: data.PRICE_CHECKED,
  ingredients,
  recipes,
  banners
};

const out = path.join(serverRoot, 'src', 'data', 'seed.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(seed, null, 2) + '\n');

console.log(`[build-seed] ${out}`);
console.log(`  ingredients: ${ingredients.length}`);
console.log(`  recipes: ${recipes.length} (styles ${recipes.reduce((s, r) => s + r.styles.length, 0)})`);
console.log(`  benchmarks: ${recipes.reduce((s, r) => s + r.benchmarks.length, 0)}`);
console.log(`  banners: ${banners.length}`);
