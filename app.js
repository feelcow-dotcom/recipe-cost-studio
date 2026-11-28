/* =========================================================
   레시피코스트 스튜디오 — app
   ========================================================= */
(function () {
  'use strict';

  window.__errors = [];
  window.addEventListener('error', function (e) { window.__errors.push(e.message); });

  /* ---------- auth gate ----------
     비밀번호는 평문 저장 없이 SHA-256 해시로만 비교합니다.
     (클라이언트 잠금이므로 화면 접근을 막는 용도이며, 파일 자체 암호화는 아닙니다.) */
  const AUTH = {
    user: 'oko_jjs_good',
    hash: '31cafbc5a4aefb92de365cb3b8f08b0920b0778c0a4987e8c45c9db709df3fbf'
  };

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0xd800 || c >= 0xe000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else {
        i++;
        const c2 = str.charCodeAt(i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      }
    }
    return out;
  }

  function sha256Fallback(str) {
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
      (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < bytes.length; off += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) {
        w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
      try {
        const buf = new TextEncoder().encode(str);
        const digest = await window.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* 비보안 컨텍스트면 폴백 */ }
    }
    return sha256Fallback(str);
  }

  function isAuthed() {
    try { return sessionStorage.getItem('rcs_auth') === '1'; } catch (e) { return false; }
  }

  function setLocked(locked) {
    document.body.classList.toggle('locked', locked);
    const gate = $('#loginGate');
    if (gate) gate.classList.toggle('is-open', locked);
    const out = $('#logoutBtn');
    if (out) out.hidden = locked;
    window.__locked = locked;
  }

  async function tryLogin(e) {
    if (e) e.preventDefault();
    const id = $('#loginId').value.trim();
    const pw = $('#loginPw').value;
    const err = $('#loginError');
    const btn = $('#loginBtn');
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = '확인 중…';
    let hex = '';
    try { hex = await sha256Hex(pw); } catch (e2) { hex = ''; }
    const ok = id === AUTH.user && hex === AUTH.hash;
    btn.disabled = false;
    btn.textContent = '열기';
    if (ok) {
      try { sessionStorage.setItem('rcs_auth', '1'); } catch (e3) { /* ignore */ }
      setLocked(false);
      $('#loginPw').value = '';
      window.__loginOk = true;
    } else {
      err.hidden = false;
      err.textContent = '아이디 또는 비밀번호가 맞지 않습니다.';
      $('#loginPw').value = '';
      $('#loginPw').focus();
      window.__loginOk = false;
    }
  }

  function setupAuth() {
    const logout = $('#logoutBtn');
    if (logout) logout.addEventListener('click', function () {
      try { sessionStorage.removeItem('rcs_auth'); } catch (e) { /* ignore */ }
      setLocked(true);
      $('#loginId').value = '';
      $('#loginPw').value = '';
      $('#loginError').hidden = true;
      $('#loginId').focus();
    });

    if (isAuthed()) { setLocked(false); window.__authReady = true; return; }
    setLocked(true);
    const form = $('#loginForm');
    if (form) form.addEventListener('submit', tryLogin);
    setTimeout(function () { const el = $('#loginId'); if (el) el.focus(); }, 100);
    window.__authReady = true;
  }

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const won = (n) => Math.round(n).toLocaleString('ko-KR');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const median = (arr) => {
    if (!arr.length) return 0;
    const a = arr.slice().sort((x, y) => x - y);
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  };
  const LIQUID = ['soy_sauce', 'soup_soy', 'sesame_oil', 'perilla_oil', 'broth', 'oligo'];
  const unitOf = (id) => (LIQUID.indexOf(id) >= 0 ? 'ml' : 'g');
  const fmtQty = (g, id) => {
    const u = unitOf(id);
    if (g >= 1000) {
      const kg = g / 1000;
      return (kg >= 10 ? kg.toFixed(1) : kg.toFixed(2).replace(/0$/, '')) + ' kg';
    }
    if (g < 1) return (Math.round(g * 100) / 100) + ' ' + u;
    if (g < 10) return (Math.round(g * 10) / 10) + ' ' + u;
    return Math.round(g) + ' ' + u;
  };
  const trendBadge = (t) => t === 'up'
    ? '<span class="trend-up">▲ 상승</span>'
    : t === 'down'
      ? '<span class="trend-down">▼ 하락</span>'
      : '<span class="trend-flat">─ 보합</span>';
  const pctBadge = (v) => {
    if (v > 0.05) return '<span class="trend-up">▲ ' + v.toFixed(1) + '%</span>';
    if (v < -0.05) return '<span class="trend-down">▼ ' + Math.abs(v).toFixed(1) + '%</span>';
    return '<span class="trend-flat">─ 보합</span>';
  };
  const monthName = (m) => m + '월';

  /* ---------- state ---------- */
  const state = {
    menuId: 'bossam',
    purpose: 'home',
    style: 'standard',
    servings: 1,
    sourceMode: 'auto',
    overrides: {},
    targetByMenu: {},
    search: '',
    restRegion: '전체',
    restQuery: '',
    restSort: 'reco',
    restTag: '전체',
    geoBase: null,
    geoLabel: '',
    basePointId: '',
    marketTab: 'revenue',
    mktRegion: '서울 성동구',
    photo: { url: '', name: '', matched: '' },
    routePts: [],
    storeIndex: 0,
    rate: 87,
    tables: 0,
    turns: 0,
    ticket: 0
  };

  const menuById = (id) => MENUS.find((m) => m.id === id) || MENUS[0];
  const curMenu = () => menuById(state.menuId);
  const curStyle = () => curMenu().styles[state.style] || curMenu().styles.standard;
  const restList = () => RESTAURANTS[state.menuId] || [];

  function selectMenu(id) {
    if (!MENUS.some((m) => m.id === id)) return;
    state.menuId = id;
    state.overrides = {};
    state.restRegion = '전체';
    state.storeIndex = 0;
    state.search = '';
    const search = $('#menuSearch'); if (search) search.value = '';
    syncRevenueDefaults();
    if (window.RCS_MONETIZE) window.RCS_MONETIZE.onMenuSelect(id);
    renderAll();
  }

  /* ---------- recipe ---------- */
  function recipeFor(menu, styleId) {
    const style = menu.styles[styleId] || menu.styles.standard;
    const map = new Map();
    menu.base.forEach((b) => map.set(b.id, Object.assign({}, b)));
    (style.remove || []).forEach((id) => map.delete(id));
    Object.keys(style.mult || {}).forEach((id) => {
      if (map.has(id)) map.get(id).g = map.get(id).g * style.mult[id];
    });
    (style.add || []).forEach((a) => {
      if (map.has(a.id)) map.get(a.id).g += a.g;
      else map.set(a.id, Object.assign({}, a));
    });
    return Array.from(map.values())
      .filter((it) => ING[it.id])
      .map((it) => Object.assign({}, it, { ing: ING[it.id] }));
  }

  function costRows(rec, servings) {
    const autoKey = state.purpose === 'shop' ? 'wh' : 'cw';
    return rec.map((it) => {
      const key = state.overrides[it.id] || (state.sourceMode === 'auto' ? autoKey : state.sourceMode);
      const pack = it.ing[key];
      const need = it.g * servings * (1 + it.loss);
      const packs = Math.max(1, Math.ceil(need / pack.size));
      const buy = packs * pack.price;
      const use = (need / pack.size) * pack.price;
      return { it, key, pack, need, packs, buy, use };
    });
  }

  function benchPerPerson(menu) {
    return menu.bench.price / menu.bench.serves;
  }

  function marketMedian(menuId) {
    const list = RESTAURANTS[menuId] || [];
    return median(list.map((r) => r.menus[0].price / r.menus[0].serves));
  }

  function displayBench(menu) {
    // 반찬(시금치나물)은 나물밥상 가격과 비교하면 왜곡되므로 반찬 기준값을 씁니다.
    if (menu.id === 'spinach') return benchPerPerson(menu);
    const m = marketMedian(menu.id);
    return m || benchPerPerson(menu);
  }

  function targetFor(menu) {
    if (!state.targetByMenu[menu.id]) {
      state.targetByMenu[menu.id] = Math.round(benchPerPerson(menu) / 500) * 500;
    }
    return state.targetByMenu[menu.id];
  }

  /* ---------- top controls ---------- */
  function renderMenuChips() {
    const wrap = $('#menuChips');
    const q = state.search.trim();
    wrap.innerHTML = MENUS.map((m) => {
      const hit = !q || (m.name + ' ' + m.tag).toLowerCase().indexOf(q.toLowerCase()) >= 0;
      return '<button type="button" class="chip ' + (m.id === state.menuId ? 'is-active ' : '') + (hit ? '' : 'is-dim') +
        '" data-menu="' + m.id + '" aria-pressed="' + (m.id === state.menuId) + '">' +
        '<span class="emoji">' + m.emoji + '</span>' + m.name + '</button>';
    }).join('');
    const any = MENUS.some((m) => !q || (m.name + ' ' + m.tag).toLowerCase().indexOf(q.toLowerCase()) >= 0);
    const hint = $('#searchHint');
    hint.hidden = any;
    if (!any) hint.textContent = '데모 메뉴 5종에 없는 메뉴입니다. 보쌈·순살 감자탕·제육볶음·묵은지 김치찌개·시금치나물 중에서 선택하세요.';
  }

  function renderStyleSeg() {
    const menu = curMenu();
    $('#styleSeg').innerHTML = Object.keys(menu.styles).map((k) =>
      '<button type="button" data-style="' + k + '" class="' + (k === state.style ? 'is-active' : '') + '">' +
      menu.styles[k].label + '</button>').join('');
    $('#styleHint').textContent = Object.keys(menu.styles).length + '가지';
  }

  function syncPurposeUI() {
    $$('#purposeSeg button').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.value === state.purpose);
      b.setAttribute('aria-pressed', b.dataset.value === state.purpose);
    });
    $('#purposeHint').textContent = state.purpose === 'home' ? '집밥 기준' : '대용량·표준 공정';
  }

  function syncServingUI() {
    $$('#servingSeg button').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.value) === state.servings);
    });
    const inp = $('#servingInput');
    if (document.activeElement !== inp) inp.value = state.servings;
  }

  /* ---------- KPI ---------- */
  function renderKPI(rows) {
    const menu = curMenu();
    const sumUse = rows.reduce((s, r) => s + r.use, 0);
    const sumBuy = rows.reduce((s, r) => s + r.buy, 0);
    const per = sumUse / state.servings;
    const target = targetFor(menu);
    const rate = target > 0 ? (per / target) * 100 : 0;
    const bench = displayBench(menu);
    const benchLabel = menu.id === 'spinach' ? '반찬 1접시 가정' : restList().length + '곳 대표 메뉴 1인 환산';

    $('#kpiGrid').innerHTML =
      card('is-brand', '1인분 원가', won(per) + '원', state.servings + '인분 · ' + curStyle().label) +
      card('is-ink', '총 식자재비 (실사용)', won(sumUse) + '원', '발주 시 ' + won(sumBuy) + '원') +
      card('is-amber', '원가율', (target > 0 ? rate.toFixed(1) : '0.0') + '%', '목표 판매가 ' + won(target) + '원') +
      card('', '맛집 1인 시세', won(bench) + '원', benchLabel);

    $('#heroCost').textContent = won(per) + '원';
    $('#heroPrice').textContent = won(target) + '원';
    $('#heroRate').textContent = (target > 0 ? rate.toFixed(1) : '0.0') + '%';
    $('#heroBench').textContent = won(bench) + '원';
    const bar = $('.hero-bar i');
    if (bar) bar.style.width = clamp(rate, 3, 100) + '%';
  }
  function card(cls, label, value, sub) {
    return '<article class="kpi ' + cls + '"><span class="kpi-label">' + label + '</span>' +
      '<strong class="kpi-value">' + value + '</strong><span class="kpi-sub">' + sub + '</span></article>';
  }

  /* ---------- manual ---------- */
  function renderManual(rec) {
    const menu = curMenu();
    const style = curStyle();
    const shop = state.purpose === 'shop';

    $('#manualTag').textContent = menu.name + ' · ' + style.label;
    $('#manualDesc').textContent = style.desc;
    $('#processPurpose').textContent = shop ? '외식업장용 공정' : '가정용 공정';
    $('#lossPill').textContent = '로스율 반영';
    $('#ingNote').innerHTML = '총 필요량 = 1인 기준량 × ' + state.servings + '인분 × (1 + 로스율). ' +
      '로스율은 다듬기·데침 손실을 반영한 프로토타입 기준값이며, 실제 수율을 재보면 더 정확해집니다.';

    const measureHead = $('#ingTable thead th:nth-child(4)');
    if (measureHead) measureHead.textContent = shop ? '업소용 계량' : '가정용 계량';

    const tbody = $('#ingTable tbody');
    tbody.innerHTML = rec.map((it) => {
      const total = it.g * state.servings * (1 + it.loss);
      return '<tr><td><span class="ing-name">' + it.ing.name + '</span></td>' +
        '<td class="num mono">' + fmtQty(it.g, it.id) + '</td>' +
        '<td class="num mono"><b>' + fmtQty(total, it.id) + '</b></td>' +
        '<td class="measure">' + measure(it, total, shop) + '</td>' +
        '<td class="num"><span class="loss ' + (it.loss ? '' : 'is-zero') + '">' + (it.loss ? Math.round(it.loss * 100) + '%' : '—') + '</span></td></tr>';
    }).join('');

    $('#prepList').innerHTML = style.prep.map((p) =>
      '<li><b>' + p.t + '</b> — ' + (shop ? p.shop : p.home) + '</li>').join('');

    $('#stepList').innerHTML = style.steps.map((s) =>
      '<li><span class="step-t">' + s.t + '</span>' + (shop ? s.shop : s.home) + '</li>').join('');

    const tips = shop ? style.tips.shop : style.tips.home;
    $('#tipsList').innerHTML = tips.map((t) => '<div class="tip">' + t + '</div>').join('') +
      '<div class="tip"><b>' + (shop ? '원가 메모' : '보관 메모') + '</b> — ' +
      (shop
        ? '1인 기준 원가는 ' + won(rowsPer(rec)) + '원입니다. 인건비·임대·부자재를 더해 실제 원가율을 다시 계산하세요.'
        : '남은 재료는 1회분씩 소분해 냉장 3일 안에 사용하면 로스가 줄어듭니다.') +
      '</div>';

    $('#printTitle').textContent = menu.name + ' 레시피 매뉴얼';
    $('#printMeta').textContent = style.label + ' · ' + (shop ? '외식업장용' : '가정용') + ' · ' + state.servings +
      '인분 · ' + new Date().toLocaleDateString('ko-KR') + ' · 레시피코스트 스튜디오 (프로토타입)';
  }

  function rowsPer(rec) {
    const rows = costRows(rec, state.servings);
    return rows.reduce((s, r) => s + r.use, 0) / state.servings;
  }

  function measure(it, total, shop) {
    const m = it.ing.measure || {};
    if (shop) {
      if (m.ladle && total >= 50) return (total / m.ladle).toFixed(1) + '국자';
      if (total >= 1000) return (total / 1000).toFixed(1) + 'kg 단위';
      if (m.spoon && total >= 5) return (total / m.spoon).toFixed(1) + '큰술';
      return '계량';
    }
    if (m.cup && total >= 150) return (total / m.cup).toFixed(1) + '컵';
    if (m.spoon && total >= 5) return (total / m.spoon).toFixed(1) + '큰술';
    if (total >= 1000) return (total / 1000).toFixed(1) + 'kg';
    if (it.ing.group === '축산' || it.ing.group === '채소') return '손질 후 계량';
    return '—';
  }

  /* ---------- cost ---------- */
  function renderCost(rec) {
    const menu = curMenu();
    const rows = costRows(rec, state.servings);
    const sumUse = rows.reduce((s, r) => s + r.use, 0);
    const sumBuy = rows.reduce((s, r) => s + r.buy, 0);
    const per = sumUse / state.servings;
    const target = targetFor(menu);
    const rate = target > 0 ? (per / target) * 100 : 0;
    const margin = target - per;

    $('#costServingsPill').textContent = state.servings + '인분 · ' + curStyle().label;

    const tbody = $('#costTable tbody');
    tbody.innerHTML = rows.map((r) => {
      const other = r.key === 'cw' ? 'wh' : 'cw';
      const btn = (key, pack) => {
        const on = key === r.key;
        return '<button type="button" class="srcbtn ' + (on ? 'is-on' : '') + '" data-ing="' + r.it.id + '" data-key="' + key + '" aria-pressed="' + on + '">' +
          '<span class="src-price">' + (on ? '✓ ' : '') + won(pack.price) + '원</span>' +
          '<span class="src-spec">' + pack.size + (unitOf(r.it.id) === 'ml' ? 'ml' : 'g') + ' · ' + pack.label + '</span>' +
          '</button>';
      };
      const q = encodeURIComponent(r.it.ing.name);
      return '<tr>' +
        '<td><span class="ing-name">' + r.it.ing.name + '</span>' +
        '<div class="buy-links">' +
          '<a href="https://www.coupang.com/np/search?q=' + q + '" target="_blank" rel="noopener">쿠팡</a>' +
          '<a href="https://search.shopping.naver.com/search/all?query=' + q + '" target="_blank" rel="noopener">네이버쇼핑</a>' +
          '<a href="https://search.naver.com/search.naver?query=' + encodeURIComponent('식봄 ' + r.it.ing.name) + '" target="_blank" rel="noopener">식봄</a>' +
        '</div></td>' +
        '<td class="num mono">' + fmtQty(r.need, r.it.id) + '</td>' +
        '<td class="src-col">' + btn('cw', r.it.ing.cw) + '</td>' +
        '<td class="src-col">' + btn('wh', r.it.ing.wh) + '</td>' +
        '<td class="num mono">' + r.packs + '팩</td>' +
        '<td class="num mono"><b>' + won(r.buy) + '원</b></td>' +
        '</tr>';
    }).join('');

    $('#sumUse').textContent = won(sumUse) + '원';
    $('#sumBuy').textContent = won(sumBuy) + '원';
    $('#sumPacks').textContent = '(' + rows.reduce((s, r) => s + r.packs, 0) + '팩)';
    $('#sumPer').textContent = won(per) + '원';

    const input = $('#targetPrice');
    if (document.activeElement !== input) input.value = target;
    $('#rateValue').textContent = (target > 0 ? rate.toFixed(1) : '0.0') + '%';
    $('#marginValue').textContent = (margin >= 0 ? '' : '-') + won(Math.abs(margin)) + '원';
    $('#rateValue').style.color = rate > 40 ? 'var(--red)' : rate > 30 ? 'var(--amber)' : 'var(--brand)';
    $('#marginValue').style.color = margin < 0 ? 'var(--red)' : 'var(--ink)';

    const bar = $('#gaugeBar');
    bar.style.width = clamp(rate, 0, 100) + '%';
    bar.style.background = rate > 40 ? 'var(--red)' : rate > 30 ? 'var(--amber)' : 'var(--brand)';

    $('#rateNote').textContent = '식자재 원가만 반영했습니다(인건비·임대료·부자재 제외). 업계 통상 식자재 원가율은 30~40% 선을 기준으로 봅니다.';

    const top = rows.slice().sort((a, b) => b.buy - a.buy).slice(0, 5);
    $('#orderList').innerHTML = top.map((r) =>
      '<li><span>' + r.it.ing.name + '</span><b>' + r.pack.label + ' × ' + r.packs + '팩</b></li>').join('');
    $('#orderTotal').textContent = won(sumBuy) + '원';

    renderKPI(rows);
  }

  /* ---------- restaurants ---------- */
  function perPerson(r) {
    return r.menus[0].price / r.menus[0].serves;
  }

  function tagsFor(r) {
    const ev = r.evidence.join(' ');
    const all = ev + ' ' + r.point + ' ' + r.area;
    const tags = [];
    if (/노포|전통|대째|백년가게|\d{2,3}년|19[5-9]\d|200[0-4]년/.test(all)) tags.push('노포식당');
    if (/블루리본|미쉐린|서울미식|BEST5|TOP5|3대천왕/.test(ev)) tags.push('블루리본·상위맛집');
    if (/네이버/.test(ev)) tags.push('네이버 인기');
    if (/다이닝코드|당근|식신|방문 후기|생생정보|백반기행/.test(ev)) tags.push('지역 인기');
    return tags;
  }

  function haversine(a, b) {
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  function distanceOf(r) {
    if (!state.geoBase) return null;
    const g = GEO[r.name];
    if (!g) return null;
    return haversine(state.geoBase, { lat: g[0], lng: g[1] });
  }

  function fmtDist(km) {
    return km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km';
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /* 네이버 지도 검색·길찾기 유입 — 원시 데이터 비공개라 예시 지표로 표시 */
  function trafficFor(r) {
    const h = hashStr(r.name + '|' + state.menuId);
    return {
      index: 45 + (h % 50),
      conv: 18 + ((h >>> 3) % 22),
      chg: Math.round(((((h >>> 5) % 41) - 15) / 2) * 10) / 10
    };
  }

  /* ---------- seoul route map ---------- */
  const ROUTE_ZONES = [
    { label: '마포·합정', gus: ['마포구', '서대문구'] },
    { label: '종로·중구', gus: ['종로구', '중구', '용산구'] },
    { label: '성동·금호·성수', gus: ['성동구', '동대문구', '광진구'] },
    { label: '강남·서초', gus: ['강남구', '서초구', '송파구', '강동구'] },
    { label: '기타 서울', gus: [] }
  ];

  function zoneOf(gu) {
    for (let i = 0; i < ROUTE_ZONES.length; i++) {
      if (ROUTE_ZONES[i].gus.indexOf(gu) >= 0) return { idx: i, label: ROUTE_ZONES[i].label };
    }
    return { idx: 4, label: '기타 서울' };
  }

  function renderRoute(list) {
    const card = $('#routeCard');
    if (!card) return;
    const seoul = list.filter((r) => r.region === '서울' && GEO[r.name]);
    if (seoul.length < 2) { card.hidden = true; state.routePts = []; return; }
    card.hidden = false;

    const lats = seoul.map((r) => GEO[r.name][0]);
    const lngs = seoul.map((r) => GEO[r.name][1]);
    const minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
    const minLng = Math.min.apply(null, lngs), maxLng = Math.max.apply(null, lngs);
    const spanLat = (maxLat - minLat) || 0.02;
    const spanLng = (maxLng - minLng) || 0.02;

    const ordered = seoul.slice().sort((a, b) => {
      const za = zoneOf(a.gu).idx, zb = zoneOf(b.gu).idx;
      if (za !== zb) return za - zb;
      return GEO[a.name][1] - GEO[b.name][1];
    });

    state.routePts = ordered.map((r, i) => {
      const lat = GEO[r.name][0], lng = GEO[r.name][1];
      return {
        r, order: i + 1, zone: zoneOf(r.gu),
        x: 7 + ((lng - minLng) / spanLng) * 86,
        y: 9 + ((maxLat - lat) / spanLat) * 82
      };
    });

    const path = $('#routePath');
    if (path) path.setAttribute('points', state.routePts.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' '));

    const pins = $('#routePins');
    if (pins) pins.innerHTML = state.routePts.map((p, i) =>
      '<button type="button" class="map-pin z' + p.zone.idx + '" style="left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%" ' +
      'data-pin="' + i + '" aria-label="' + p.order + '번 ' + p.r.name + '" title="' + p.r.name + '">' +
      '<span>' + p.order + '</span></button>').join('');

    const counts = {};
    state.routePts.forEach((p) => { counts[p.zone.idx] = (counts[p.zone.idx] || 0) + 1; });
    const legend = $('#routeLegend');
    if (legend) legend.innerHTML = Object.keys(counts).sort().map((i) =>
      '<span class="rlegend"><i class="z' + i + '"></i>' + ROUTE_ZONES[i].label + ' <b>' + counts[i] + '</b></span>').join('');

    const note = $('#routeNote');
    const others = list.length - seoul.length;
    if (note) note.textContent = '서울 ' + seoul.length + '곳' + (others ? ' · 타 지역 ' + others + '곳은 아래 리스트' : '');
    hideRouteTip();
  }

  function hideRouteTip() {
    const tip = $('#routeTip');
    if (tip) tip.hidden = true;
  }

  function showRouteTip(i) {
    const p = state.routePts[i];
    const tip = $('#routeTip');
    if (!p || !tip) return;
    const first = p.r.menus[0];
    tip.innerHTML = '<b>' + p.order + '. ' + p.r.name + '</b>' +
      '<span>' + p.r.region + ' ' + p.r.gu + ' · ' + p.r.area + '</span>' +
      '<span class="tip-price">' + first.name + ' ' + won(first.price) + '원 · 1인 ' + won(perPerson(p.r)) + '원</span>' +
      '<span class="tip-zone">' + p.zone.label + ' 코스</span>';
    tip.hidden = false;
    tip.style.left = p.x + '%';
    tip.style.top = p.y + '%';
    tip.dataset.pos = p.x > 72 ? 'right' : p.x < 28 ? 'left' : 'center';
  }

  function renderRestaurants() {
    const list = restList();
    const menu = curMenu();
    $('#restDesc').innerHTML = '현재 메뉴 <b>' + menu.name + '</b>으로 유명한 실제 매장을 지역별로 모았습니다. ' +
      '매장명·주소·메뉴 가격은 web_search로 조사한 실제 정보이고, 가격은 2026-11 조사 시점 기준입니다. 방문 전 변동될 수 있습니다.';

    const regions = [];
    list.forEach((r) => { if (regions.indexOf(r.region) < 0) regions.push(r.region); });
    const counts = {};
    list.forEach((r) => { counts[r.region] = (counts[r.region] || 0) + 1; });

    $('#regionChips').innerHTML =
      '<button type="button" class="rchip ' + (state.restRegion === '전체' ? 'is-active' : '') + '" data-region="전체">전체 <small>' + list.length + '</small></button>' +
      regions.map((rg) => '<button type="button" class="rchip ' + (state.restRegion === rg ? 'is-active' : '') + '" data-region="' + rg + '">' + rg + ' <small>' + counts[rg] + '</small></button>').join('');

    const tagCounts = {};
    list.forEach((r) => tagsFor(r).forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    const TAG_BASE = ['전체', '노포식당', '블루리본·상위맛집', '네이버 인기', '지역 인기'];
    $('#tagChips').innerHTML = '<span class="tag-label">채널·성격</span>' +
      TAG_BASE.map((t) => '<button type="button" class="tagchip ' + (state.restTag === t ? 'is-on' : '') + '" data-tag="' + t + '">' + t +
        ' <small>' + (t === '전체' ? list.length : (tagCounts[t] || 0)) + '</small></button>').join('') +
      '<button type="button" class="tagchip is-soon" data-tag="tmap" title="티맵(T지금여기) 인기 데이터는 연동 전입니다">T지금여기 <small>연동 전</small></button>';

    const sel = $('#basePoint');
    if (sel) {
      sel.innerHTML = '<option value="">거리 기준 없음</option>' +
        (state.basePointId === 'gps' ? '<option value="gps" selected>📍 내 위치</option>' : '') +
        BASE_POINTS.map((p) => '<option value="' + p.id + '" ' + (state.basePointId === p.id ? 'selected' : '') + '>' + p.label + '</option>').join('');
    }
    const geoNote = $('#geoNote');
    if (geoNote) {
      geoNote.textContent = state.geoBase
        ? '기준: ' + state.geoLabel + ' · 직선거리 표시'
        : '기준 위치를 고르면 직선거리가 표시됩니다.';
      if (state.restSort === 'distance' && !state.geoBase) geoNote.textContent = '거리 기준을 먼저 고르거나 내 위치 버튼을 눌러 주세요.';
    }

    const prices = list.map(perPerson);
    $('#restStats').innerHTML =
      stat('조사 매장', list.length + '곳') +
      stat('1인 환산 중앙값', won(median(prices)) + '원') +
      stat('최저 / 최고', won(Math.min.apply(null, prices)) + ' / ' + won(Math.max.apply(null, prices)) + '원');

    let rows = list.filter((r) => state.restRegion === '전체' || r.region === state.restRegion);
    if (state.restTag !== '전체') rows = rows.filter((r) => tagsFor(r).indexOf(state.restTag) >= 0);
    const q = state.restQuery.trim().toLowerCase();
    if (q) {
      rows = rows.filter((r) => (r.name + ' ' + r.region + ' ' + r.gu + ' ' + r.area + ' ' + r.address + ' ' + r.evidence.join(' ')).toLowerCase().indexOf(q) >= 0);
    }
    if (state.restSort === 'priceAsc') rows = rows.slice().sort((a, b) => perPerson(a) - perPerson(b));
    if (state.restSort === 'priceDesc') rows = rows.slice().sort((a, b) => perPerson(b) - perPerson(a));
    if (state.restSort === 'distance' && state.geoBase) {
      rows = rows.slice().sort((a, b) => (distanceOf(a) === null ? 9999 : distanceOf(a)) - (distanceOf(b) === null ? 9999 : distanceOf(b)));
    }

    $('#restGrid').innerHTML = rows.map((r) => {
      const menuLines = r.menus.slice(0, 3).map((m) =>
        '<li><span>' + m.name + '</span><span class="dots"></span><b>' + won(m.price) + '원</b>' +
        '<span class="per">' + (m.serves > 1 ? m.serves + '인' : '1인') + '</span></li>').join('') +
        (r.menus.length > 3 ? '<li class="more">외 ' + (r.menus.length - 3) + '개 메뉴</li>' : '');
      const tags = tagsFor(r).map((t) => '<span>' + t + '</span>').join('');
      const d = distanceOf(r);
      const tf = trafficFor(r);
      const mapUrl = 'https://map.naver.com/p/search/' + encodeURIComponent(r.name + ' ' + r.area);
      return '<article class="rcard" data-rest="' + r.name + '">' +
        '<div class="rcard-top"><div><h3>' + r.name + '</h3>' +
        '<p class="rcard-addr">' + r.address + '</p></div>' +
        '<div class="rcard-badges"><span class="rcard-region">' + r.region + ' ' + r.gu + '</span>' +
        (d !== null ? '<span class="dist">약 ' + fmtDist(d) + '</span>' : '') + '</div></div>' +
        (tags ? '<div class="rcard-tags">' + tags + '</div>' : '') +
        '<div class="evidence">' + r.evidence.map((e) => '<span>' + e + '</span>').join('') + '</div>' +
        '<div class="traffic" title="프로토타입 예시 지표입니다. 네이버 지도 개별 매장 길찾기 원시 횟수는 비공개입니다.">' +
          '<span class="t-label">지도 유입 30일</span><b>' + tf.index + '</b><span class="t-unit">/100</span>' +
          '<span class="t-sep">·</span><span>전환 추정 <b>' + tf.conv + '%</b></span>' +
          '<span class="' + (tf.chg >= 0 ? 'trend-up' : 'trend-down') + '">' + (tf.chg >= 0 ? '▲' : '▼') + Math.abs(tf.chg).toFixed(1) + '%</span>' +
        '</div>' +
        '<ul class="rcard-menus">' + menuLines + '</ul>' +
        '<p class="rcard-point"><b>벤치마킹 포인트</b> ' + r.point + '</p>' +
        '<div class="rcard-foot"><a href="' + mapUrl + '" target="_blank" rel="noopener">🧭 네이버지도 길찾기</a>' +
        '<span class="src">출처 · <a href="' + r.src + '" target="_blank" rel="noopener">' + r.srcLabel + ' ↗</a></span></div>' +
        '</article>';
    }).join('');

    $('#restEmpty').hidden = rows.length > 0;
    $('#restEmpty').textContent = state.restSort === 'distance' && !state.geoBase
      ? '거리순 정렬은 기준 위치가 필요합니다. 하단에서 기준 위치를 고르거나 📍 내 위치 버튼을 눌러 주세요.'
      : '조건에 맞는 맛집이 없습니다. 지역·채널 필터를 바꿔 보세요.';
    renderRoute(list);
  }
  function stat(label, value) {
    return '<div class="rest-stat"><span>' + label + '</span><b>' + value + '</b></div>';
  }

  /* ---------- photo ---------- */
  const PHOTO_KEYWORDS = [
    { id: 'bossam', words: ['보쌈', '수육', 'bossam', '김치보쌈'] },
    { id: 'gamjatang', words: ['감자탕', '뼈해장', '순살', '감자국'] },
    { id: 'jeyuk', words: ['제육', '볶음', '고추장', '두루치기'] },
    { id: 'kimchijjigae', words: ['김치찌개', '묵은지', '찌개', '김치찜'] },
    { id: 'spinach', words: ['시금치', '나물', '무침'] }
  ];

  function matchPhoto(name) {
    const n = String(name || '').toLowerCase();
    for (let i = 0; i < PHOTO_KEYWORDS.length; i++) {
      if (PHOTO_KEYWORDS[i].words.some((w) => n.indexOf(w.toLowerCase()) >= 0)) return PHOTO_KEYWORDS[i].id;
    }
    return '';
  }

  function renderPhotoChips() {
    const wrap = $('#photoChips');
    if (!wrap) return;
    wrap.innerHTML = '<span class="tag-label">메뉴 직접 선택</span>' + MENUS.map((m) =>
      '<button type="button" class="tagchip ' + (state.photo.matched === m.id ? 'is-on' : '') + '" data-photo-menu="' + m.id + '">' +
      m.emoji + ' ' + m.name + '</button>').join('');
  }

  function renderPhotoResult(id, viaFile) {
    const menu = menuById(id);
    const rec = recipeFor(menu, state.style);
    const rows = costRows(rec, state.servings);
    const per = rows.reduce((s, r) => s + r.use, 0) / state.servings;
    const target = targetFor(menu);
    const rate = target > 0 ? (per / target) * 100 : 0;
    const box = $('#photoResult');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="pr-top"><span class="pr-badge">' + (viaFile ? '사진 매칭' : '직접 선택') + '</span>' +
      '<b>' + menu.name + '</b><span>' + menu.tag + '</span></div>' +
      '<p>' + state.servings + '인분 기준 1인 원가 <b>' + won(per) + '원</b> · 원가율 <b>' + rate.toFixed(1) + '%</b> · 맛집 시세 ' + won(displayBench(menu)) + '원</p>' +
      '<a class="pr-link" href="#manual">레시피·원가로 연결됨 — 매뉴얼 보기 →</a>';
  }

  function handlePhoto(file) {
    if (!file) return;
    state.photo.name = file.name;
    state.photo.matched = '';
    const reader = new FileReader();
    reader.onload = function () {
      state.photo.url = String(reader.result);
      const img = $('#photoPreview'), empty = $('#dzEmpty'), change = $('#dzChange'), btn = $('#analyzeBtn');
      if (img) { img.src = state.photo.url; img.hidden = false; }
      if (empty) empty.hidden = true;
      if (change) change.hidden = false;
      if (btn) btn.disabled = false;
      const reset = $('#photoReset'); if (reset) reset.hidden = false;
      const note = $('#photoNote');
      if (note) note.textContent = '사진이 준비되었습니다. “사진 분석하기”를 누르면 메뉴를 매칭합니다. 사진은 브라우저 밖으로 전송되지 않습니다.';
      const result = $('#photoResult'); if (result) result.hidden = true;
      renderPhotoChips();
    };
    reader.readAsDataURL(file);
  }

  function analyzePhoto() {
    const note = $('#photoNote');
    const id = matchPhoto(state.photo.name);
    if (id) {
      state.photo.matched = id;
      selectMenu(id);
      renderPhotoResult(id, true);
      if (note) note.textContent = '파일명에서 “' + menuById(id).name + '”을(를) 매칭해 레시피·원가로 연결했습니다.';
      return;
    }
    if (state.photo.matched) {
      selectMenu(state.photo.matched);
      renderPhotoResult(state.photo.matched, false);
      if (note) note.textContent = '사진만으로 특정되지 않아 선택한 메뉴로 연결했습니다.';
      return;
    }
    if (note) note.textContent = '사진만으로 메뉴를 특정하지 못했습니다. 아래에서 메뉴를 골라 주세요.';
    const box = $('#photoResult'); if (box) box.hidden = true;
  }

  function resetPhoto() {
    state.photo = { url: '', name: '', matched: '' };
    const input = $('#photoInput'); if (input) input.value = '';
    const img = $('#photoPreview'); if (img) { img.hidden = true; img.removeAttribute('src'); }
    const empty = $('#dzEmpty'); if (empty) empty.hidden = false;
    const change = $('#dzChange'); if (change) change.hidden = true;
    const btn = $('#analyzeBtn'); if (btn) btn.disabled = true;
    const reset = $('#photoReset'); if (reset) reset.hidden = true;
    const result = $('#photoResult'); if (result) result.hidden = true;
    const note = $('#photoNote');
    if (note) note.textContent = 'AI 비전 API 연동 전 체험용입니다. 파일명 키워드 또는 아래 메뉴 선택으로 매칭됩니다.';
    renderPhotoChips();
  }

  /* ---------- market : shared ---------- */
  function seasonArr() {
    return SEASON[state.menuId] || SEASON.bossam;
  }

  function syncRevenueDefaults() {
    const mk = MARKET[state.menuId];
    const st = mk.stores[state.storeIndex] || mk.stores[0];
    const rest = (RESTAURANTS[state.menuId] || []).find((r) => r.name === st.name);
    state.tables = st.tables;
    state.turns = st.turns;
    state.ticket = rest ? Math.round(perPerson(rest) / 500) * 500 : Math.round(benchPerPerson(curMenu()) / 500) * 500;
  }

  function monthSeries() {
    const mk = MARKET[state.menuId];
    const st = mk.stores[state.storeIndex] || mk.stores[0];
    const season = seasonArr();
    const out = [];
    const end = new Date(2026, 10, 1);
    for (let i = 11; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
      const idx = 11 - i;
      const seasonal = season[d.getMonth()] / 100;
      const growth = 1 + st.growth * (idx / 11);
      const base = state.tables * state.turns * state.ticket * 30;
      const value = base * (state.rate / 100) * seasonal * growth;
      out.push({
        y: d.getFullYear(), m: d.getMonth() + 1,
        label: String(d.getFullYear()).slice(2) + '.' + String(d.getMonth() + 1).padStart(2, '0'),
        value: Math.round(value / 10000) * 10000
      });
    }
    return out;
  }

  function revenueCalc() {
    const mk = MARKET[state.menuId];
    const st = mk.stores[state.storeIndex] || mk.stores[0];
    const series = monthSeries();
    const baseMonthly = state.tables * state.turns * state.ticket * 30;
    const adjusted = baseMonthly * (state.rate / 100);
    const daily = adjusted / 30;
    const guests = state.tables * state.turns * 30;
    const ticketAdj = guests ? adjusted / guests : 0;

    const first3 = (series[0].value + series[1].value + series[2].value) / 3;
    const last3 = (series[9].value + series[10].value + series[11].value) / 3;
    const trendPct = first3 ? ((last3 - first3) / first3) * 100 : 0;
    const trendScore = clamp(50 + trendPct * 3.2, 0, 100);
    const demand = st.demand;
    const rest = (RESTAURANTS[state.menuId] || []).find((r) => r.name === st.name);
    const ev = rest ? rest.evidence.length : 2;
    const blue = rest && rest.evidence.some((e) => e.indexOf('블루리본') >= 0) ? 12 : 0;
    const comp = clamp(48 + ev * 7 + blue, 0, 100);
    const score = trendScore * 0.4 + demand * 0.35 + comp * 0.25;
    const grade = score >= 85 ? 'S' : score >= 72 ? 'A' : score >= 58 ? 'B' : 'C';

    return { st, series, baseMonthly, adjusted, daily, guests, ticketAdj, trendPct, trendScore, demand, comp, score, grade };
  }

  const GRADE_TEXT = {
    S: '수요·추세·경쟁력 모두 상위. 브랜딩 확장 1순위 후보입니다.',
    A: '안정 성장 구간. 상권 내 경쟁력이 확인됩니다.',
    B: '보합 구간. 메뉴 구성·가격대 재설계 여지가 있습니다.',
    C: '수요·추세가 약합니다. 포지션 재검토가 필요합니다.'
  };

  /* ---------- market : revenue ---------- */
  function revenueHTML() {
    const mk = MARKET[state.menuId];
    const c = revenueCalc();
    const storeOpts = mk.stores.map((s, i) =>
      '<option value="' + i + '" ' + (i === state.storeIndex ? 'selected' : '') + '>' + s.name + ' (개인 매장)</option>').join('');

    return '<div class="market-panel"><div class="revenue-grid">' +
      '<article class="card panel">' +
        '<h3>매출 시뮬레이션 <small>개인 맛집 기준</small></h3>' +
        '<div class="field"><label for="mStore">벤치마크 매장</label><select id="mStore">' + storeOpts + '</select></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="mTables">테이블 수</label><input id="mTables" type="number" min="1" max="80" step="1" value="' + state.tables + '"></div>' +
          '<div class="field"><label for="mTurns">일 회전</label><input id="mTurns" type="number" min="0.5" max="8" step="0.1" value="' + state.turns + '"></div>' +
          '<div class="field"><label for="mTicket">객단가(원)</label><input id="mTicket" type="number" min="1000" max="99000" step="500" value="' + state.ticket + '"></div>' +
        '</div>' +
        '<div class="rate-slider">' +
          '<div class="rate-slider-head"><span>보정률 (신고·카드 매출 대비 실매출)</span><b id="rateOut">' + state.rate + '%</b></div>' +
          '<input id="mRate" type="range" min="80" max="90" step="1" value="' + state.rate + '">' +
        '</div>' +
        '<div class="sim-kpis">' +
          '<div class="sim-kpi good"><span>보정 후 예상 월매출</span><b id="simMonthly">' + won(c.adjusted) + '원</b></div>' +
          '<div class="sim-kpi"><span>일평균 매출</span><b id="simDaily">' + won(c.daily) + '원</b></div>' +
          '<div class="sim-kpi"><span>월 손님 수(추정)</span><b id="simGuests">' + won(c.guests) + '명</b></div>' +
          '<div class="sim-kpi"><span>보정 객단가</span><b id="simTicket">' + won(c.ticketAdj) + '원</b></div>' +
        '</div>' +
        '<p class="assumption">가정: 테이블 <b id="asTables">' + state.tables + '</b> × 일 회전 <b id="asTurns">' + state.turns + '</b> × 객단가 <b id="asTicket">' + won(state.ticket) + '원</b> × 30일 = <b id="asBase">' + won(c.baseMonthly) + '원</b>(보정 전). 여기에 보정률을 곱합니다.</p>' +
        '<div class="grade-box">' +
          '<div class="grade-badge g' + c.grade + '" id="gradeBadge">' + c.grade + '</div>' +
          '<div class="grade-info"><h4>시장성 등급</h4>' +
            '<div class="grade-score"><b id="gradeScore">' + c.score.toFixed(0) + '</b><span>/ 100 · 추세 ' + (c.trendPct >= 0 ? '+' : '') + c.trendPct.toFixed(1) + '%</span></div>' +
            '<p id="gradeText">' + GRADE_TEXT[c.grade] + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="metric-bars">' +
          barRow('매출 추세', c.trendScore) +
          barRow('상권 수요', c.demand) +
          barRow('경쟁력', c.comp) +
        '</div>' +
      '</article>' +
      '<article class="card panel">' +
        '<h3>최근 12개월 매출 추세 <small>보정 후 · 계절 반영</small></h3>' +
        '<div class="trend-table-wrap"><table class="trend-table">' +
          '<thead><tr><th>월</th><th>예상 매출</th><th>전월 대비</th></tr></thead>' +
          '<tbody id="trendBody"></tbody>' +
        '</table></div>' +
        '<p class="trend-foot">막대는 12개월 내 최대값 대비 비율입니다. 매출은 <b>보정률이 반영된 시뮬레이션 값</b>이며, 실제 POS·카드·세무 자료가 아닙니다.</p>' +
      '</article>' +
    '</div></div>';
  }
  function barRow(label, v) {
    return '<div class="metric-bar"><span>' + label + '</span><span class="track"><i style="width:' + clamp(v, 2, 100) + '%"></i></span><b>' + Math.round(v) + '</b></div>';
  }

  function refreshRevenue() {
    const t = $('#mTables'), u = $('#mTurns'), k = $('#mTicket');
    if (t) state.tables = clamp(Number(t.value) || 1, 1, 80);
    if (u) state.turns = clamp(Number(u.value) || 0.5, 0.5, 8);
    if (k) state.ticket = clamp(Number(k.value) || 1000, 1000, 99000);

    const c = revenueCalc();
    const set = (id, v) => { const el = $('#' + id); if (el) el.textContent = v; };
    set('simMonthly', won(c.adjusted) + '원');
    set('simDaily', won(c.daily) + '원');
    set('simGuests', won(c.guests) + '명');
    set('simTicket', won(c.ticketAdj) + '원');
    set('asTables', state.tables);
    set('asTurns', state.turns);
    set('asTicket', won(state.ticket) + '원');
    set('asBase', won(c.baseMonthly) + '원');
    set('gradeScore', c.score.toFixed(0));
    const gb = $('#gradeBadge');
    if (gb) { gb.textContent = c.grade; gb.className = 'grade-badge g' + c.grade; }
    set('gradeText', GRADE_TEXT[c.grade]);
    const scoreLabel = $('.grade-score span');
    if (scoreLabel) scoreLabel.textContent = '/ 100 · 추세 ' + (c.trendPct >= 0 ? '+' : '') + c.trendPct.toFixed(1) + '%';

    const bars = $$('.metric-bar .track i');
    if (bars[0]) bars[0].style.width = clamp(c.trendScore, 2, 100) + '%';
    if (bars[1]) bars[1].style.width = clamp(c.demand, 2, 100) + '%';
    if (bars[2]) bars[2].style.width = clamp(c.comp, 2, 100) + '%';
    $$('.metric-bar b').forEach((b, i) => {
      b.textContent = Math.round([c.trendScore, c.demand, c.comp][i] || 0);
    });

    const max = Math.max.apply(null, c.series.map((s) => s.value)) || 1;
    const tbody = $('#trendBody');
    if (tbody) {
      tbody.innerHTML = c.series.map((s, i) => {
        const prev = i ? c.series[i - 1].value : 0;
        const mom = prev ? ((s.value - prev) / prev) * 100 : 0;
        return '<tr><td class="m">' + s.label + '</td>' +
          '<td><span class="mini-bar"><i style="width:' + clamp((s.value / max) * 100, 4, 100) + '%"></i></span>' + won(s.value) + '</td>' +
          '<td>' + (i ? pctBadge(mom) : '<span class="trend-flat">기준</span>') + '</td></tr>';
      }).join('');
    }
  }

  function bindRevenue() {
    const store = $('#mStore');
    if (store) store.addEventListener('change', function () {
      state.storeIndex = Number(this.value) || 0;
      syncRevenueDefaults();
      renderMarket();
    });
    const rate = $('#mRate');
    if (rate) rate.addEventListener('input', function () {
      state.rate = Number(this.value);
      const out = $('#rateOut'); if (out) out.textContent = state.rate + '%';
      refreshRevenue();
    });
    ['mTables', 'mTurns', 'mTicket'].forEach((id) => {
      const el = $('#' + id);
      if (el) el.addEventListener('input', refreshRevenue);
    });
    refreshRevenue();
  }

  /* ---------- market : keyword ---------- */
  function keywordHTML() {
    const mk = MARKET[state.menuId];
    const kw = mk.keyword;
    const pc = Math.round(kw.total * kw.pcRatio);
    const mo = kw.total - pc;
    const maxVol = Math.max.apply(null, mk.sub.concat(mk.related).map((k) => k.vol));

    const rows = mk.sub.map((k) => ({ k, type: '세부' })).concat(mk.related.map((k) => ({ k, type: '연관' })));
    const table = rows.map(({ k, type }) =>
      '<tr><td><span class="kw-tag ' + (type === '세부' ? 'sub' : 'rel') + '">' + type + '</span>' + k.kw + '</td>' +
      '<td class="num"><span class="kw-share"><i style="width:' + clamp((k.vol / maxVol) * 100, 4, 100) + '%"></i></span>' + won(k.vol) + '</td>' +
      '<td class="num">' + trendBadge(k.trend) + '</td></tr>').join('');

    return '<div class="market-panel">' +
      '<div class="kw-top">' +
        '<article class="card kw-card">' +
          '<span class="kw-label">네이버 월간 검색량 (PC+모바일)</span>' +
          '<div class="kw-big">' + won(kw.total) + ' <span class="kw-unit">회/월</span> ' + pctBadge(kw.change) + '</div>' +
          '<div class="splitbar"><span class="pc" style="width:' + (kw.pcRatio * 100) + '%"></span><span class="mo" style="width:' + ((1 - kw.pcRatio) * 100) + '%"></span></div>' +
          '<div class="splitlegend"><span>PC <b>' + Math.round(kw.pcRatio * 100) + '%</b> · ' + won(pc) + '</span><span>모바일 <b>' + Math.round((1 - kw.pcRatio) * 100) + '%</b> · ' + won(mo) + '</span></div>' +
        '</article>' +
        '<article class="card kw-card">' +
          '<span class="kw-label">커머스 검색 관심도 · 밀키트 수요 지수</span>' +
          '<div class="kw-big">' + mk.commerce.index + '<span class="kw-unit"> / 100</span></div>' +
          '<div class="gauge" style="margin-top:8px"><div class="gauge-track"><i style="width:' + mk.commerce.index + '%;background:linear-gradient(90deg,#2c8a5d,#e9b44c)"></i></div></div>' +
          '<p class="assumption" style="margin-top:8px">' + mk.commerce.label + ' · 전분기 대비 ' + (mk.commerce.change >= 0 ? '+' : '') + mk.commerce.change + '%</p>' +
        '</article>' +
        '<article class="card kw-card">' +
          '<span class="kw-label">인스타·SNS 언급량 (월)</span>' +
          '<div class="kw-big">' + won(mk.sns.mentions) + ' <span class="kw-unit">건</span> ' + pctBadge(mk.sns.change) + '</div>' +
          '<p class="assumption" style="margin-top:10px">해시태그·블로그·릴스 언급을 합산한 예시 추정치입니다. 상승폭이 검색량보다 크면 신규 유입 신호로 봅니다.</p>' +
        '</article>' +
      '</div>' +
      '<article class="card" style="margin-top:14px">' +
        '<div class="card-head"><h3>세부 · 연관 키워드</h3><span class="pill">월간 검색량</span></div>' +
        '<div class="table-wrap"><table class="kw-table">' +
          '<thead><tr><th>키워드</th><th class="num">월 검색량</th><th class="num">추세</th></tr></thead>' +
          '<tbody>' + table + '</tbody>' +
        '</table></div>' +
        '<div style="padding:0 18px 16px"><div class="insight"><b>브랜딩 시사점</b> ' + mk.insight + '</div></div>' +
      '</article>' +
      '<div class="disclaimer" style="margin-top:14px"><span class="disclaimer-badge">예시 수치</span><p>네이버 검색광고 API·데이터랩·쿠팡·SNS 연동 전 프로토타입 예시 값입니다. 실제 서비스에서는 월별 실측값으로 대체됩니다.</p></div>' +
    '</div>';
  }

  /* ---------- market : season ---------- */
  function seasonHTML() {
    const arr = seasonArr();
    const info = SEASON_INFO[state.menuId] || SEASON_INFO.bossam;
    const max = Math.max.apply(null, arr);
    const min = Math.min.apply(null, arr);
    const ranks = arr.map((v, i) => ({ m: i + 1, v })).sort((a, b) => b.v - a.v);
    const top3 = ranks.slice(0, 3);
    const lows = ranks.filter((r) => r.v <= 90);
    const lowList = lows.length ? lows.slice().sort((a, b) => a.v - b.v) : ranks.slice(-2);

    const chart = arr.map((v, i) => {
      const cls = v >= 110 ? 'peak' : v <= 90 ? 'low' : '';
      const h = clamp(((v - 60) / 50) * 100, 12, 100);
      return '<div class="season-col ' + (v >= 110 ? 'is-peak' : v <= 90 ? 'is-low' : '') + '">' +
        '<span class="season-val">' + v + '</span>' +
        '<div class="season-bar ' + cls + '" style="height:' + h + '%"></div>' +
        '<span class="season-month">' + (i + 1) + '월</span></div>';
    }).join('');

    const table = arr.map((v, i) => {
      const tag = v >= 110 ? '<span class="tag tag-peak">성수기</span>' : v <= 90 ? '<span class="tag tag-low">비수기</span>' : '<span class="tag tag-mid">평상시</span>';
      return '<tr><td>' + (i + 1) + '월</td><td><b>' + v + '</b></td><td>' + tag + '</td></tr>';
    }).join('');

    return '<div class="market-panel">' +
      '<div class="season-summary">' +
        '<div class="season-badge"><i class="sq"></i><div><span>성수기 TOP 3</span><b>' + top3.map((t) => t.m + '월(' + t.v + ')').join(' · ') + '</b></div></div>' +
        '<div class="season-badge low"><i class="sq"></i><div><span>비수기</span><b>' + lowList.map((t) => t.m + '월(' + t.v + ')').join(' · ') + '</b></div></div>' +
        '<div class="season-badge"><i class="sq" style="background:var(--amber)"></i><div><span>연간 편차</span><b>' + (max - min) + 'p (' + min + '~' + max + ')</b></div></div>' +
      '</div>' +
      '<article class="card panel">' +
        '<h3>1~12월 계절지수 <small>평균 = 100</small></h3>' +
        '<div class="season-chart">' + chart + '</div>' +
        '<div class="legend"><span><i style="background:var(--brand)"></i>성수기 (110 이상)</span><span><i style="background:#c9d8cd"></i>평상시</span><span><i style="background:var(--red)"></i>비수기 (90 이하)</span></div>' +
        '<div class="insight" style="margin-top:12px"><b>시즌 해석</b> ' + info.note + '</div>' +
      '</article>' +
      '<article class="card" style="margin-top:14px"><div class="card-head"><h3>월별 계절지수 표</h3><span class="pill">평균 100 기준</span></div>' +
        '<div class="table-wrap"><table class="season-table"><thead><tr><th>월</th><th>지수</th><th>구분</th></tr></thead><tbody>' + table + '</tbody></table></div>' +
      '</article>' +
      '<div class="disclaimer" style="margin-top:14px"><span class="disclaimer-badge">참고 지수</span><p>계절지수는 프로토타입 참고값입니다. 실서비스에서는 POS·배달·검색 데이터의 월별 실적을 평균 100으로 정규화해 자동 산출합니다.</p></div>' +
    '</div>';
  }

  /* ---------- market : closure ---------- */
  function closureHTML() {
    const regions = Object.keys(REGION_CLOSURE);
    if (!REGION_CLOSURE[state.mktRegion]) state.mktRegion = regions[0];
    const d = REGION_CLOSURE[state.mktRegion];
    const ourRate = d.low[0].rate;
    const diff = d.avg - ourRate;
    const max = Math.max.apply(null, d.high.map((x) => x.rate));
    const row = (x, i, isLow) => '<div class="cl-row">' +
      '<span class="cl-rank ' + (isLow ? 'low' : '') + '">' + (i + 1) + '</span>' +
      '<div class="cl-main"><div class="cl-name">' + x.cat + ' <small>' + x.type + '</small></div>' +
      '<div class="cl-note">' + x.note + '</div>' +
      '<div class="cl-bar"><i class="' + (isLow ? 'low' : 'high') + '" style="width:' + clamp((x.rate / max) * 100, 8, 100) + '%"></i></div></div>' +
      '<b class="cl-rate ' + (isLow ? 'low' : '') + '">' + x.rate.toFixed(1) + '%</b></div>';

    return '<div class="market-panel">' +
      '<div class="closure-regions" id="closureRegions">' + regions.map((rg) =>
        '<button type="button" class="rchip ' + (rg === state.mktRegion ? 'is-active' : '') + '" data-region="' + rg + '">' + rg + '</button>').join('') + '</div>' +
      '<div class="closure-summary">' +
        '<div class="rest-stat"><span>지역 평균 폐업률(예시)</span><b>' + d.avg.toFixed(1) + '%</b></div>' +
        '<div class="rest-stat"><span>' + curMenu().name + ' 업종</span><b>' + ourRate.toFixed(1) + '%</b></div>' +
        '<div class="rest-stat"><span>지역 평균 대비</span><b>' + (diff >= 0 ? '-' : '+') + Math.abs(diff).toFixed(1) + 'p</b></div>' +
      '</div>' +
      '<div class="closure-grid">' +
        '<article class="card panel closure-card"><h3><span class="cl-dot high"></span>폐업률 높은 업종 TOP 3 <small>' + state.mktRegion + '</small></h3>' +
          d.high.map((x, i) => row(x, i, false)).join('') + '</article>' +
        '<article class="card panel closure-card"><h3><span class="cl-dot low"></span>폐업률 낮은 업종 TOP 3 <small>생존율 높은 업종</small></h3>' +
          d.low.map((x, i) => row(x, i, true)).join('') + '</article>' +
      '</div>' +
      '<div class="insight"><b>우리 메뉴 포지션</b> ' + curMenu().name + '은(는) <b>' + MENU_INDUSTRY[state.menuId] + '</b> 업종입니다. ' +
        state.mktRegion + ' 기준 폐업률은 약 <b>' + ourRate.toFixed(1) + '%</b>로 지역 평균 ' + d.avg.toFixed(1) + '%보다 ' + Math.abs(diff).toFixed(1) + 'p ' + (diff >= 0 ? '낮습니다' : '높습니다') + '. ' +
        (diff >= 0 ? '한식 일반음식점은 이 지역에서 상대적으로 안정적인 축이지만, 그만큼 경쟁도 촘촘합니다. 가격대와 메뉴 차별화 없이 진입하면 객단가 경쟁으로 이어질 수 있습니다.' : '이 지역은 한식 일반음식점의 폐업률이 평균보다 높습니다. 입지·임대 조건과 점심 회전 확보를 먼저 검증하세요.') +
      '</div>' +
      '<div class="disclaimer" style="margin:14px 0 0"><span class="disclaimer-badge">예시 수치</span><p>공공데이터포털·서울시 우리마을가게 상권분석서비스·소상공인365 API 연동 전 프로토타입 예시 값입니다. 실제 폐업률·업종 분류는 행정동·업태 기준으로 달라집니다.</p></div>' +
    '</div>';
  }

  /* ---------- market render ---------- */
  function renderMarket() {
    const menu = curMenu();
    $('#marketTag').textContent = menu.name;
    $$('#marketTabs button').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === state.marketTab));
    const body = $('#marketBody');
    if (state.marketTab === 'revenue') {
      body.innerHTML = revenueHTML();
      bindRevenue();
    } else if (state.marketTab === 'keyword') {
      body.innerHTML = keywordHTML();
    } else if (state.marketTab === 'season') {
      body.innerHTML = seasonHTML();
    } else {
      body.innerHTML = closureHTML();
      const rc = $('#closureRegions');
      if (rc) rc.addEventListener('click', (e) => {
        const b = e.target.closest('[data-region]');
        if (!b) return;
        state.mktRegion = b.dataset.region;
        renderMarket();
      });
    }
  }

  /* ---------- master render ---------- */
  function renderAll() {
    const menu = curMenu();
    const rec = recipeFor(menu, state.style);
    renderMenuChips();
    renderStyleSeg();
    syncPurposeUI();
    syncServingUI();
    renderManual(rec);
    renderCost(rec);
    renderRestaurants();
    renderMarket();
    renderPhotoChips();
    if (window.RCS_MONETIZE) window.RCS_MONETIZE.afterRender();
  }

  /* ---------- geo ---------- */
  function requestGeo() {
    const note = $('#geoNote');
    if (!navigator.geolocation) {
      if (note) note.textContent = '이 브라우저는 위치 기능을 지원하지 않습니다. 기준 위치를 선택해 주세요.';
      return;
    }
    if (note) note.textContent = '위치를 확인하는 중…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      state.geoBase = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      state.geoLabel = '내 위치';
      state.basePointId = 'gps';
      state.restSort = 'distance';
      const s = $('#restSort'); if (s) s.value = 'distance';
      renderRestaurants();
    }, function () {
      const n = $('#geoNote');
      if (n) n.textContent = '위치 권한이 거부되었습니다. 기준 위치(서울시청·강남역 등)를 선택해 주세요.';
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  /* ---------- events ---------- */
  function bind() {
    $('#menuChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-menu]');
      if (!b) return;
      selectMenu(b.dataset.menu);
    });

    /* photo */
    const photoInput = $('#photoInput');
    if (photoInput) photoInput.addEventListener('change', function () { handlePhoto(this.files && this.files[0]); });
    const drop = $('#dropZone');
    if (drop) {
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-drag'); }));
      ['dragleave', 'dragend', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-drag')));
      drop.addEventListener('drop', (e) => {
        e.preventDefault();
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handlePhoto(f);
      });
    }
    const analyze = $('#analyzeBtn');
    if (analyze) analyze.addEventListener('click', analyzePhoto);
    const photoReset = $('#photoReset');
    if (photoReset) photoReset.addEventListener('click', resetPhoto);
    const photoChips = $('#photoChips');
    if (photoChips) photoChips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-photo-menu]');
      if (!b) return;
      const id = b.dataset.photoMenu;
      state.photo.matched = id;
      selectMenu(id);
      renderPhotoResult(id, false);
      const note = $('#photoNote');
      if (note) note.textContent = '선택한 메뉴로 레시피·원가를 연결했습니다.';
      const reset = $('#photoReset'); if (reset) reset.hidden = false;
    });

    $('#menuSearch').addEventListener('input', function () {
      state.search = this.value;
      renderMenuChips();
      if (this.value.trim()) {
        const q = this.value.trim().toLowerCase();
        const hit = MENUS.find((m) => (m.name + ' ' + m.tag).toLowerCase().indexOf(q) >= 0);
        if (hit && hit.id !== state.menuId) {
          state.menuId = hit.id;
          state.storeIndex = 0;
          state.restRegion = '전체';
          syncRevenueDefaults();
          renderAll();
          $('#menuSearch').value = this.value;
          $('#menuSearch').focus();
        }
      }
    });

    $('#purposeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;
      state.purpose = b.dataset.value;
      state.overrides = {};
      $$('.source-switch button').forEach((x) => x.classList.toggle('is-active', x.dataset.mode === 'auto'));
      state.sourceMode = 'auto';
      syncPurposeUI();
      const rec = recipeFor(curMenu(), state.style);
      renderManual(rec);
      renderCost(rec);
    });

    $('#styleSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-style]');
      if (!b) return;
      state.style = b.dataset.style;
      renderStyleSeg();
      const rec = recipeFor(curMenu(), state.style);
      renderManual(rec);
      renderCost(rec);
    });

    $('#servingSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-value]');
      if (!b) return;
      state.servings = Number(b.dataset.value);
      syncServingUI();
      const rec = recipeFor(curMenu(), state.style);
      renderManual(rec);
      renderCost(rec);
    });

    $('#servingInput').addEventListener('input', function () {
      const v = Number(this.value);
      if (!v || v < 1) return;
      state.servings = clamp(Math.floor(v), 1, 2000);
      $$('#servingSeg button').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.value) === state.servings));
      const rec = recipeFor(curMenu(), state.style);
      renderManual(rec);
      renderCost(rec);
    });
    $('#servingInput').addEventListener('blur', function () {
      this.value = state.servings;
    });

    $$('.source-switch button').forEach((b) => {
      b.addEventListener('click', function () {
        state.sourceMode = this.dataset.mode;
        state.overrides = {};
        $$('.source-switch button').forEach((x) => x.classList.toggle('is-active', x === this));
        renderCost(recipeFor(curMenu(), state.style));
      });
    });

    $('#costTable').addEventListener('click', (e) => {
      const b = e.target.closest('.srcbtn');
      if (!b) return;
      const id = b.dataset.ing;
      const key = b.dataset.key;
      if (state.overrides[id] === key) delete state.overrides[id];
      else state.overrides[id] = key;
      renderCost(recipeFor(curMenu(), state.style));
    });

    $('#targetPrice').addEventListener('input', function () {
      const v = Number(this.value);
      if (!v || v <= 0) return;
      state.targetByMenu[state.menuId] = v;
      renderCost(recipeFor(curMenu(), state.style));
    });

    $('#useBench').addEventListener('click', () => {
      state.targetByMenu[state.menuId] = Math.round(displayBench(curMenu()) / 500) * 500;
      renderCost(recipeFor(curMenu(), state.style));
    });

    $('#printTop').addEventListener('click', () => window.print());
    $('#printManual').addEventListener('click', () => window.print());

    $('#regionChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-region]');
      if (!b) return;
      state.restRegion = b.dataset.region;
      renderRestaurants();
    });
    $('#restSearch').addEventListener('input', function () {
      state.restQuery = this.value;
      renderRestaurants();
    });
    $('#restSort').addEventListener('change', function () {
      state.restSort = this.value;
      renderRestaurants();
    });

    $('#tagChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tag]');
      if (!b) return;
      if (b.dataset.tag === 'tmap') {
        const note = $('#geoNote');
        if (note) note.textContent = 'T지금여기(티맵) 인기 데이터는 연동 전입니다. 노포·블루리본·네이버 태그로 비교해 보세요.';
        return;
      }
      state.restTag = b.dataset.tag;
      renderRestaurants();
    });

    $('#geoBtn').addEventListener('click', requestGeo);
    $('#basePoint').addEventListener('change', function () {
      const id = this.value;
      const s = $('#restSort');
      if (!id) {
        state.geoBase = null; state.geoLabel = ''; state.basePointId = '';
        if (state.restSort === 'distance') state.restSort = 'reco';
        if (s) s.value = 'reco';
        renderRestaurants();
        return;
      }
      if (id === 'gps') { requestGeo(); return; }
      const p = BASE_POINTS.find((x) => x.id === id);
      if (!p) return;
      state.geoBase = { lat: p.lat, lng: p.lng };
      state.geoLabel = p.label;
      state.basePointId = id;
      state.restSort = 'distance';
      if (s) s.value = 'distance';
      renderRestaurants();
    });

    const routePins = $('#routePins');
    if (routePins) {
      routePins.addEventListener('mouseover', (e) => {
        const b = e.target.closest('[data-pin]');
        if (b) showRouteTip(Number(b.dataset.pin));
      });
      routePins.addEventListener('mouseout', hideRouteTip);
      routePins.addEventListener('focusin', (e) => {
        const b = e.target.closest('[data-pin]');
        if (b) showRouteTip(Number(b.dataset.pin));
      });
      routePins.addEventListener('focusout', hideRouteTip);
      routePins.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pin]');
        if (!b) return;
        const p = state.routePts[Number(b.dataset.pin)];
        if (!p) return;
        showRouteTip(Number(b.dataset.pin));
        const cards = $$('.rcard');
        cards.forEach((c) => c.classList.toggle('is-focus', c.dataset.rest === p.r.name));
        const target = cards.find((c) => c.dataset.rest === p.r.name);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    $('#marketTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      state.marketTab = b.dataset.tab;
      renderMarket();
    });
  }

  /* ---------- init ---------- */
  function init() {
    setupAuth();
    if (window.RCS_MONETIZE) window.RCS_MONETIZE.init();
    syncRevenueDefaults();
    bind();
    renderAll();
    window.__appReady = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
