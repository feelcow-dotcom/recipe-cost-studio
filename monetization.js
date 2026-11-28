/* =========================================================
   레시피코스트 스튜디오 — 수익화 UI 미리보기
   - 관리자 무제한 ↔ 무료 체험(15% 요약) ↔ 충전 회원(10,000원 · 건당 500원)
   - DA 배너 광고 슬롯 + 쿠팡 파트너스 추적 링크 구조 시뮬레이션
   실제 결제·차감·딥링크는 server/ 의 JWT·지갑 원장·결제 웹훅·쿠팡 API가 담당합니다.
   ========================================================= */
(function () {
  'use strict';

  const STORE_KEY = 'rcs_monetization_v1';
  const PRICE = 500;
  const TOPUP = 10000;

  const DEFAULTS = {
    mode: 'admin',
    freeUsed: 0,
    freeLimit: 2,
    balance: TOPUP,
    charges: [],
    lastMenu: null
  };

  const ADS = {
    manual_sidebar: [
      {
        id: 'ad-secret-sauce',
        title: '비법재료 — 3년 숙성 참기름',
        desc: '보쌈·나물에 두 방울. 업소용 1.8L 대용량으로 원가 부담 없이 향을 올리세요.',
        advertiser: '데모 광고 · 참기름 브랜드',
        image: 'assets/ads/banner-secret-sauce.jpg',
        landing: 'https://example.com/ads/secret-sauce',
        placement: 'recipe_footer'
      },
      {
        id: 'ad-wholesale',
        title: '추천 식자재 — 업소용 대량 도매',
        desc: '앞다리 5kg · 김치 10kg · 등뼈 10kg. 매장 발주 단가를 한 번에 비교하세요.',
        advertiser: '데모 광고 · 식자재 도매몰',
        image: 'assets/ads/banner-wholesale.jpg',
        landing: 'https://example.com/ads/wholesale',
        placement: 'recipe_footer'
      }
    ],
    cost_footer: [
      {
        id: 'ad-soup',
        title: '비법 육수 베이스 — 사골 12시간',
        desc: '감자탕·김치찌개 육수 공정을 30분 줄이는 업소용 베이스.',
        advertiser: '데모 광고 · 육수 베이스',
        image: 'assets/ads/banner-soup.jpg',
        landing: 'https://example.com/ads/soup-base',
        placement: 'cost_footer'
      },
      {
        id: 'ad-kimchi',
        title: '추천 식자재 — 묵은지 10kg',
        desc: '2년 숙성 묵은지 업소용 벌크. 김치찌개·김치찜 원가를 낮춥니다.',
        advertiser: '데모 광고 · 김치 전문',
        image: 'assets/ads/banner-kimchi.jpg',
        landing: 'https://example.com/ads/aged-kimchi',
        placement: 'cost_footer'
      }
    ]
  };

  let state = { ...DEFAULTS };
  let onChange = null;
  let toastTimer = null;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const won = (n) => Math.round(Number(n) || 0).toLocaleString('ko-KR');
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function load() {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      state = {
        ...DEFAULTS,
        ...saved,
        freeLimit: DEFAULTS.freeLimit,
        charges: Array.isArray(saved.charges) ? saved.charges.slice(0, 10) : []
      };
      if (!['admin', 'free', 'credit'].includes(state.mode)) state.mode = 'admin';
      if (!Number.isFinite(state.balance) || state.balance < 0) state.balance = TOPUP;
    } catch (e) { state = { ...DEFAULTS }; }
  }

  function save() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function isDenied() {
    if (state.mode === 'free') return state.freeUsed >= state.freeLimit;
    if (state.mode === 'credit') return state.balance < PRICE;
    return false;
  }

  function setDenied() {
    document.body.dataset.denied = isDenied() ? 'true' : 'false';
  }

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('is-open');
      setTimeout(() => { el.hidden = true; }, 220);
    }, 2800);
  }

  /* ---------------- member badge / panel ---------------- */

  function badgeState() {
    if (state.mode === 'admin') {
      return { cls: 'is-admin', title: '관리자 무제한', sub: 'oko_jjs_good' };
    }
    if (state.mode === 'free') {
      if (isDenied()) return { cls: 'is-blocked', title: '체험 소진 · 충전 필요', sub: `${state.freeLimit}/${state.freeLimit}회 사용 · 402` };
      return { cls: 'is-free', title: '무료 체험', sub: `${state.freeUsed}/${state.freeLimit}회 · 15% 요약` };
    }
    if (isDenied()) return { cls: 'is-blocked', title: '잔액 부족', sub: `0원 · 10,000원 충전 필요` };
    return { cls: 'is-credit', title: '충전 회원', sub: `잔액 ${won(state.balance)}원 · 건당 500원` };
  }

  function renderBadge() {
    const badge = $('#memberBadge');
    if (!badge) return;
    const s = badgeState();
    badge.classList.remove('is-admin', 'is-free', 'is-credit', 'is-blocked');
    badge.classList.add(s.cls);
    $('#mbTitle').textContent = s.title;
    $('#mbSub').textContent = s.sub;
    const short = $('#mbShort');
    if (short) {
      short.textContent = state.mode === 'admin' ? '관리자' : state.mode === 'free'
        ? (isDenied() ? '충전 필요' : '무료 ' + state.freeUsed + '/' + state.freeLimit)
        : (isDenied() ? '충전 필요' : '충전 ' + won(state.balance));
    }
  }

  function renderPanel() {
    $$('#mpOptions [data-access]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.access === state.mode);
      b.setAttribute('aria-pressed', b.dataset.access === state.mode);
    });

    const detail = $('#mpDetail');
    if (!detail) return;

    if (state.mode === 'admin') {
      detail.innerHTML =
        '<div class="mp-status"><span class="mp-status-dot is-ok"></span><b>전체 데이터 무제한</b></div>' +
        '<p class="mp-note">관리자 계정은 조회·차감 없이 전체 레시피·도매단가·맛집·시장성 데이터를 봅니다. 실서비스에서는 role=admin JWT로 서버가 판정합니다.</p>' +
        '<div class="mp-metrics"><div><span>조회 차감</span><b>0원</b></div><div><span>무료 체험</span><b>해당 없음</b></div></div>';
      return;
    }

    if (state.mode === 'free') {
      const pct = Math.round((state.freeUsed / state.freeLimit) * 100);
      detail.innerHTML =
        '<div class="mp-status">' +
          '<span class="mp-status-dot ' + (isDenied() ? 'is-blocked' : 'is-warn') + '"></span>' +
          '<b>' + (isDenied() ? '무료 체험 소진 · 402 Payment Required' : '무료 체험 ' + state.freeUsed + '/' + state.freeLimit + '회 사용') + '</b>' +
        '</div>' +
        '<div class="mp-progress"><i style="width:' + pct + '%"></i></div>' +
        '<p class="mp-note">메뉴를 바꿀 때마다 체험 1회가 차감됩니다. 서버는 전체 데이터의 핵심 약 15%(메뉴명·1인분 원가·기본 재료 3개)만 반환하고 공정·도매가·맛집·시장성은 잠급니다.</p>' +
        '<div class="mp-actions">' +
          '<button type="button" class="btn btn-dark btn-sm" data-action="upgrade">10,000원 충전 (데모)</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="reset-free">체험 횟수 초기화</button>' +
        '</div>';
      return;
    }

    const charges = state.charges.slice(0, 4);
    detail.innerHTML =
      '<div class="mp-balance"><span>선불 잔액</span><b>' + won(state.balance) + '원</b><small>조회 1회 500원</small></div>' +
      (isDenied()
        ? '<div class="mp-status"><span class="mp-status-dot is-blocked"></span><b>잔액 부족 · 402 Payment Required</b></div>'
        : '<div class="mp-status"><span class="mp-status-dot is-ok"></span><b>전체 데이터 조회 가능</b></div>') +
      '<div class="mp-actions">' +
        '<button type="button" class="btn btn-dark btn-sm" data-action="topup">+10,000원 충전 (데모)</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="reset-credit">잔액 초기화</button>' +
      '</div>' +
      '<div class="mp-charges">' +
        '<div class="mp-charges-head"><span>최근 차감</span><small>원장 · 멱등키</small></div>' +
        (charges.length
          ? charges.map((c) =>
              '<div class="mp-charge"><span>' + esc(c.menu) + '</span><b>-500원</b><small>잔액 ' + won(c.balanceAfter) + '원</small></div>').join('')
          : '<p class="mp-empty">아직 차감 내역이 없습니다. 메뉴를 바꾸면 새 조회로 500원이 차감됩니다.</p>') +
      '</div>';
  }

  function renderAccessBanners() {
    const banner = (kind) => {
      if (state.mode === 'admin') return '';
      if (state.mode === 'free') {
        if (isDenied()) {
          return '<div class="access-inner">' +
            '<span class="access-badge is-blocked">402</span>' +
            '<div><b>무료 체험 2회를 모두 사용했습니다.</b><p>10,000원을 충전하면 조회 1회당 500원으로 전체 공정·도매가·맛집·시장성이 열립니다.</p></div>' +
            '<button type="button" class="btn btn-dark btn-sm" data-action="upgrade">10,000원 충전 (데모)</button>' +
          '</div>';
        }
        return '<div class="access-inner">' +
          '<span class="access-badge is-free">15% 요약</span>' +
          '<div><b>무료 체험 ' + state.freeUsed + '/' + state.freeLimit + '회 · 핵심 15%만 표시 중</b><p>메뉴명·1인분 원가·기본 재료 3개만 열립니다. 나머지 ' + (kind === 'market' ? '시장성' : '공정·도매가·맛집') + ' 데이터는 잠겨 있습니다.</p></div>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="upgrade">충전 회원으로 (데모)</button>' +
        '</div>';
      }
      if (isDenied()) {
        return '<div class="access-inner">' +
          '<span class="access-badge is-blocked">402</span>' +
          '<div><b>잔액이 부족합니다.</b><p>잔액 ' + won(state.balance) + '원 · 조회 1회 500원. 10,000원 단위로 충전해 주세요.</p></div>' +
          '<button type="button" class="btn btn-dark btn-sm" data-action="upgrade">10,000원 충전 (데모)</button>' +
        '</div>';
      }
      return '';
    };

    [['manualAccess', 'manual'], ['costAccess', 'cost'], ['restAccess', 'rest'], ['marketAccess', 'market']].forEach(([id, kind]) => {
      const el = $('#' + id);
      if (!el) return;
      const html = banner(kind);
      el.innerHTML = html;
      el.hidden = !html;
    });
  }

  /* ---------------- ad slots ---------------- */

  function adInquiryHTML() {
    return '<div class="modal-kicker">AD INQUIRY · 데모</div>' +
      '<h2 id="accessTitle">하단 DA 배너 광고 문의</h2>' +
      '<p class="modal-lead">비법재료·추천 식자재 배너는 레시피·원가 섹션 하단에 노출됩니다. 프로토타입에서는 광고주·랜딩이 모두 예시입니다.</p>' +
      '<div class="spec-grid">' +
        '<div><span>노출 위치</span><b>레시피 하단 · 원가 하단</b></div>' +
        '<div><span>이미지 규격</span><b>1200 × 500px (2.4:1)</b></div>' +
        '<div><span>집계</span><b>노출·클릭·CTR</b></div>' +
        '<div><span>문의 메일</span><b>ad@example.com</b></div>' +
      '</div>' +
      '<div class="modal-note">실서비스에서는 <code>GET /api/banners?placement=recipe_footer</code> 로 활성 배너를 받고, <code>POST /api/banners/:id/click</code> 으로 클릭을 집계합니다.</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-dark" data-action="close-modal">확인</button></div>';
  }

  function renderAds(force) {
    const configs = [
      ['#adSlotManual', 'manual_sidebar'],
      ['#adSlotCost', 'cost_footer']
    ];
    configs.forEach(([sel, placement]) => {
      const slot = $(sel);
      if (!slot) return;
      if (!force && slot.dataset.rendered === '1') return;
      const list = ADS[placement] || [];
      slot.innerHTML =
        '<div class="ad-head"><span class="ad-sponsored">AD · 광고</span><span class="ad-demo">프로토타입 데모 배너</span>' +
        '<button type="button" class="ad-inquiry" data-action="ad-inquiry">광고 문의</button></div>' +
        '<div class="ad-grid">' + list.map((ad) =>
          '<article class="ad-card" data-ad-id="' + esc(ad.id) + '">' +
            '<div class="ad-media"><img src="' + esc(ad.image) + '" alt="" loading="lazy" /></div>' +
            '<div class="ad-body">' +
              '<span class="ad-advertiser">' + esc(ad.advertiser) + '</span>' +
              '<h3>' + esc(ad.title) + '</h3>' +
              '<p>' + esc(ad.desc) + '</p>' +
              '<div class="ad-foot"><span class="ad-cta">자세히 보기 →</span><span class="ad-badge">광고</span></div>' +
            '</div>' +
          '</article>').join('') +
        '</div>';
      slot.dataset.rendered = '1';
    });
  }

  /* ---------------- modals ---------------- */

  function openModal(id) {
    closeModals();
    const el = $('#' + id);
    if (!el) return;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-open'));
    document.body.classList.add('modal-open');
    const focusable = el.querySelector('button, a');
    if (focusable) focusable.focus({ preventScroll: true });
  }

  function closeModals() {
    $$('.modal-backdrop').forEach((el) => {
      el.classList.remove('is-open');
      el.hidden = true;
    });
    document.body.classList.remove('modal-open');
  }

  function showPartnerModal(name, url) {
    const body = $('#partnerBody');
    if (!body) return;
    const subId = 'rcs_demo';
    const demoLink = 'https://link.coupang.com/a/rcs-demo';
    const shortUrl = 'https://www.coupang.com/np/search?q=' + name;
    body.innerHTML =
      '<div class="modal-kicker">COUPANG PARTNERS · 시뮬레이션</div>' +
      '<h2 id="partnerTitle">쿠팡 파트너스 추적 링크 구조</h2>' +
      '<p class="modal-lead"><b>' + esc(name) + '</b> 구매 버튼은 실제 서비스에서 서버가 파트너스 딥링크로 바꿔 반환합니다. 프로토타입에서는 구조만 보여줍니다.</p>' +
      '<div class="flow">' +
        '<div class="flow-step"><i>1</i><div><b>재료 URL 전달</b><p>클라이언트가 쿠팡 상품·검색 URL을 서버로 보냅니다.</p><code>' + esc(shortUrl) + '</code></div></div>' +
        '<div class="flow-step"><i>2</i><div><b>CEA HMAC 서명</b><p>서버 환경변수 <code>COUPANG_PARTNERS_ACCESS_KEY</code> · <code>COUPANG_PARTNERS_SECRET_KEY</code> 로만 서명합니다.</p><code>HMAC-SHA256(secret, signed-date + method + path + query)</code></div></div>' +
        '<div class="flow-step"><i>3</i><div><b>딥링크 API 호출</b><p>최대 20개 URL을 한 번에 변환합니다.</p><code>POST /v2/providers/affiliate_open_api/apis/openapi/v1/deeplink</code></div></div>' +
        '<div class="flow-step"><i>4</i><div><b>shortenUrl 반환</b><p>응답의 <code>shortenUrl</code>을 구매 버튼에 연결합니다.</p><code>' + esc(demoLink) + '?subId=' + esc(subId) + '</code></div></div>' +
      '</div>' +
      '<div class="modal-split">' +
        '<div><span class="mini-label">요청 예시</span><pre>{\n  "coupangUrls": ["https://www.coupang.com/np/search?q=\uBCF4\uC30C"],\n  "subId": "' + esc(subId) + '"\n}</pre></div>' +
        '<div><span class="mini-label">응답 예시</span><pre>{\n  "rCode": "0",\n  "data": [{\n    "shortenUrl": "' + esc(demoLink) + '"\n  }]\n}</pre></div>' +
      '</div>' +
      '<div class="modal-note">키가 없거나 호출 한도를 넘으면 서버가 <b>일반 쿠팡 링크로 폴백</b>하고, 응답에 아래 대가성 문구를 항상 포함합니다. 이 화면의 링크·응답은 실제 호출이 아닌 예시입니다.</div>' +
      '<div class="disclosure-box">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="open-coupang" data-url="' + esc(url) + '">실제 쿠팡 검색 열기 (미추적)</button>' +
        '<button type="button" class="btn btn-dark" data-action="close-modal">닫기</button>' +
      '</div>';
    openModal('partnerModal');
  }

  function showAdModal(adId) {
    const ad = Object.values(ADS).flat().find((a) => a.id === adId);
    if (!ad) return;
    const body = $('#accessBody');
    if (!body) return;
    body.innerHTML =
      '<div class="modal-kicker">SPONSORED · 데모 광고</div>' +
      '<h2 id="accessTitle">' + esc(ad.title) + '</h2>' +
      '<p class="modal-lead">' + esc(ad.desc) + '</p>' +
      '<div class="ad-preview"><img src="' + esc(ad.image) + '" alt="" /></div>' +
      '<div class="spec-grid">' +
        '<div><span>광고주</span><b>' + esc(ad.advertiser) + '</b></div>' +
        '<div><span>노출 위치</span><b>' + esc(ad.placement) + '</b></div>' +
        '<div><span>랜딩(예시)</span><b>' + esc(ad.landing.replace('https://', '')) + '</b></div>' +
        '<div><span>집계 API</span><b>POST /api/banners/:id/click</b></div>' +
      '</div>' +
      '<div class="modal-note">이 배너는 프로토타입 예시입니다. 실서비스에서는 <code>GET /api/banners</code>가 활성 배너를 반환하고, 클릭 시 <code>POST /api/banners/:id/click</code>이 클릭 수를 올린 뒤 랜딩 URL로 이동합니다. 배너 클릭은 조회 크레딧과 무관합니다.</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="ad-inquiry">광고 문의</button>' +
        '<button type="button" class="btn btn-dark" data-action="close-modal">닫기</button>' +
      '</div>';
    openModal('accessModal');
  }

  function showAccessModal(kind) {
    const body = $('#accessBody');
    if (!body) return;
    const isFree = state.mode === 'free';
    const title = kind === 'insufficient'
      ? '잔액이 부족합니다'
      : isFree ? '무료 체험을 모두 사용했어요' : '전체 데이터 열기';
    const lead = isFree
      ? '무료 체험 2회는 핵심 15% 요약만 제공합니다. 충전하면 전체 공정·도매가·맛집·시장성이 열립니다.'
      : '조회 1회당 500원이 선불 잔액에서 차감됩니다. 10,000원 단위로 충전하세요.';
    body.innerHTML =
      '<div class="modal-kicker">402 PAYMENT REQUIRED · 데모</div>' +
      '<h2 id="accessTitle">' + esc(title) + '</h2>' +
      '<p class="modal-lead">' + lead + '</p>' +
      '<div class="pay-box">' +
        '<div><span>현재 잔액</span><b>' + won(state.balance) + '원</b></div>' +
        '<div><span>조회 1회</span><b>500원</b></div>' +
        '<div><span>충전 단위</span><b>10,000원</b></div>' +
        '<div><span>충전 후 조회</span><b>' + Math.floor((state.balance + TOPUP) / PRICE) + '회</b></div>' +
      '</div>' +
      '<div class="modal-note">실서비스 흐름: <code>POST /api/payments/orders</code> → 토스/포트원 결제 → <code>POST /api/payments/confirm</code> 또는 웹훅 → <code>credit_wallets</code> 반영. 이 버튼은 <b>데모 충전</b>으로 실제 결제가 일어나지 않습니다.</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">닫기</button>' +
        '<button type="button" class="btn btn-dark" data-action="topup">+10,000원 충전 (데모)</button>' +
      '</div>';
    openModal('accessModal');
  }

  /* ---------------- state changes ---------------- */

  function setMode(mode) {
    if (!['admin', 'free', 'credit'].includes(mode)) return;
    state.mode = mode;
    if (mode === 'free') {
      // 무료 체험 계정은 선불 잔액이 없는 상태로 보여 줍니다(데모).
      state.balance = 0;
    } else if (mode === 'credit' && state.balance < PRICE) {
      state.balance = TOPUP;
    }
    save();
    render();
    closePanel();
    const label = mode === 'admin' ? '관리자 무제한' : mode === 'free' ? '무료 체험(15% 요약)' : '충전 회원(건당 500원)';
    toast('회원 상태: ' + label);
    if (isDenied()) setTimeout(() => showAccessModal('upgrade'), 260);
  }

  function simulateTopup() {
    state.balance += TOPUP;
    state.mode = 'credit';
    save();
    render();
    closeModals();
    toast('데모 충전 +10,000원 · 잔액 ' + won(state.balance) + '원');
  }
  function onMenuSelect(menuId) {
    // 같은 메뉴를 다시 눌러도 새 조회로 차감하지 않습니다.
    if (state.lastMenu === menuId) {
      render();
      return;
    }
    state.lastMenu = menuId;
    if (state.mode === 'admin') {
      save();
      render();
      return;
    }
    const menu = (typeof MENUS !== 'undefined' && Array.isArray(MENUS) ? MENUS : (window.MENUS || [])).find((m) => m.id === menuId);
    const menuName = menu ? menu.name : menuId;

    if (state.mode === 'free') {
      if (state.freeUsed < state.freeLimit) {
        state.freeUsed += 1;
        toast('무료 체험 ' + state.freeUsed + '/' + state.freeLimit + '회 · 핵심 15% 요약');
      } else {
        toast('무료 체험 소진 — 402, 10,000원 충전이 필요합니다.');
        setTimeout(() => showAccessModal('free_exhausted'), 200);
      }
    } else if (state.mode === 'credit') {
      if (state.balance >= PRICE) {
        state.balance -= PRICE;
        state.charges.unshift({
          menu: menuName,
          amount: PRICE,
          balanceAfter: state.balance,
          at: new Date().toISOString()
        });
        state.charges = state.charges.slice(0, 10);
        toast('조회 차감 -500원 · 잔액 ' + won(state.balance) + '원');
      } else {
        toast('잔액 부족 — 402, 10,000원 충전이 필요합니다.');
        setTimeout(() => showAccessModal('insufficient'), 200);
      }
    }
    save();
    render();
  }

  function render() {
    document.body.dataset.access = state.mode;
    setDenied();
    renderBadge();
    renderPanel();
    renderAccessBanners();
    renderAds(false);
  }

  /* ---------------- panel ---------------- */

  function openPanel() {
    const panel = $('#memberPanel');
    const badge = $('#memberBadge');
    if (!panel) return;
    panel.hidden = false;
    badge?.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => panel.classList.add('is-open'));
  }

  function closePanel() {
    const panel = $('#memberPanel');
    const badge = $('#memberBadge');
    if (!panel) return;
    panel.classList.remove('is-open');
    panel.hidden = true;
    badge?.setAttribute('aria-expanded', 'false');
  }

  function togglePanel() {
    const panel = $('#memberPanel');
    if (panel && !panel.hidden) closePanel();
    else openPanel();
  }

  /* ---------------- events ---------------- */

  function bind() {
    $('#memberBadge')?.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePanel();
    });

    $('#memberPanel')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const modeBtn = e.target.closest('[data-access]');
      if (modeBtn) return setMode(modeBtn.dataset.access);
      const action = e.target.closest('[data-action]');
      if (!action) return;
      if (action.dataset.action === 'topup') return simulateTopup();
      if (action.dataset.action === 'upgrade') return showAccessModal('upgrade');
      if (action.dataset.action === 'reset-free') {
        state.freeUsed = 0;
        save();
        render();
        toast('무료 체험 횟수를 초기화했습니다.');
        return;
      }
      if (action.dataset.action === 'reset-credit') {
        state.balance = TOPUP;
        state.charges = [];
        save();
        render();
        toast('잔액을 10,000원으로 초기화했습니다.');
      }
    });

    document.addEventListener('click', (e) => {
      const panel = $('#memberPanel');
      if (panel && !panel.hidden && !e.target.closest('#memberPanel') && !e.target.closest('#memberBadge')) {
        closePanel();
      }

      const action = e.target.closest('[data-action]');
      if (action) {
        const kind = action.dataset.action;
        if (kind === 'close-modal') { e.preventDefault(); closeModals(); return; }
        if (kind === 'upgrade') { e.preventDefault(); showAccessModal('upgrade'); return; }
        if (kind === 'topup') { e.preventDefault(); simulateTopup(); return; }
        if (kind === 'ad-inquiry') { e.preventDefault(); openAdInquiry(); return; }
        if (kind === 'open-coupang') {
          e.preventDefault();
          const url = action.dataset.url;
          if (url) window.open(url, '_blank', 'noopener');
          return;
        }
      }

      const adCard = e.target.closest('.ad-card');
      if (adCard) {
        e.preventDefault();
        showAdModal(adCard.dataset.adId);
        return;
      }

      const coupon = e.target.closest('.buy-links a[href*="coupang.com"]');
      if (coupon) {
        e.preventDefault();
        const row = coupon.closest('tr');
        const name = row?.querySelector('.ing-name')?.textContent?.trim() || '재료';
        showPartnerModal(name, coupon.getAttribute('href'));
      }
    });

    $$('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModals();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModals();
        closePanel();
      }
    });
  }

  function openAdInquiry() {
    const body = $('#accessBody');
    if (!body) return;
    body.innerHTML = adInquiryHTML();
    openModal('accessModal');
  }

  /* ---------------- public API ---------------- */

  window.RCS_MONETIZE = {
    init(handler) {
      onChange = handler;
      load();
      bind();
      render();
      renderAds(true);
      window.__monetizationReady = true;
    },
    afterRender() {
      if (state.lastMenu === null) {
        const active = document.querySelector('#menuChips .chip.is-active');
        if (active && active.dataset.menu) state.lastMenu = active.dataset.menu;
      }
      render();
    },
    onMenuSelect,
    getAccess() {
      return {
        mode: state.mode,
        freeUsed: state.freeUsed,
        freeLimit: state.freeLimit,
        balance: state.balance,
        pricePerLookup: PRICE,
        topupUnit: TOPUP,
        denied: isDenied()
      };
    },
    openPanel,
    showAccessModal
  };
})();
