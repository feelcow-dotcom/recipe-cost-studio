/* =========================================================
   레시피코스트 스튜디오 — 데이터 레이어
   - 식자재 기준 단가: 2026-11 조사 참고 단가 (쿠팡 / 도매식자재몰)
   - 실제 매입 단가는 거래처·수량·등급에 따라 달라집니다.
   ========================================================= */

const PRICE_CHECKED = '2026-11-28';

/* 1인분 기준량(g)과 로스율은 일반 조리법 기준의 프로토타입 수치입니다. */
const ING = {
  pork_bossam: {
    name: '돼지고기 앞다리(보쌈용)', group: '축산',
    cw: { label: '도드람한돈 앞다리살 1등급 보쌈용 1kg', size: 1000, price: 17660 },
    wh: { label: '국내산 앞다리 전지 5kg', size: 5000, price: 65300 }
  },
  pork_jeyuk: {
    name: '돼지고기 앞다리(제육용)', group: '축산',
    cw: { label: '국내산 한돈 앞다리살 1kg', size: 1000, price: 16900 },
    wh: { label: '국내산 앞다리 전지 제육용 5kg', size: 5000, price: 65300 }
  },
  pork_kimchi: {
    name: '돼지고기 목살(찌개용)', group: '축산',
    cw: { label: '국내산 목살 1kg', size: 1000, price: 18900 },
    wh: { label: '국내산 목심 5kg', size: 5000, price: 99000 }
  },
  pork_bone: {
    name: '돼지 등뼈·목뼈(순살)', group: '축산',
    cw: { label: '국내산 돼지 등뼈 2kg', size: 2000, price: 12900 },
    wh: { label: '국내산 등뼈 10kg', size: 10000, price: 45000 }
  },
  kimchi_bossam: {
    name: '보쌈김치(익은 배추김치)', group: '김치·채소',
    cw: { label: '국산 배추김치 3kg', size: 3000, price: 19900 },
    wh: { label: '업소용 배추김치 10kg', size: 10000, price: 42000 }
  },
  kimchi_mukeunji: {
    name: '묵은지(2년 숙성)', group: '김치·채소',
    cw: { label: '2년 숙성 묵은지 3kg', size: 3000, price: 17900 },
    wh: { label: '업소용 묵은지 10kg', size: 10000, price: 38000 }
  },
  spinach: {
    name: '시금치', group: '채소',
    cw: { label: '국산 시금치 500g', size: 500, price: 5900 },
    wh: { label: '시금치 대포장 4kg', size: 4000, price: 16000 }
  },
  potato: {
    name: '감자(수미)', group: '채소',
    cw: { label: '국산 수미감자 2kg', size: 2000, price: 4900 },
    wh: { label: '감자 10kg', size: 10000, price: 15000 }
  },
  cabbage: {
    name: '알배추·쌈배추', group: '채소',
    cw: { label: '알배추 3입(약 1.2kg)', size: 1200, price: 4500 },
    wh: { label: '쌈배추 10kg', size: 10000, price: 18000 }
  },
  ugeoji: {
    name: '우거지(삶은 것)', group: '채소',
    cw: { label: '삶은 우거지 1kg', size: 1000, price: 6900 },
    wh: { label: '삶은 우거지 5kg', size: 5000, price: 25000 }
  },
  tofu: {
    name: '두부(찌개용)', group: '가공',
    cw: { label: '국산 두부 1kg(2팩)', size: 1000, price: 3500 },
    wh: { label: '업소용 두부 5kg', size: 5000, price: 12000 }
  },
  onion: {
    name: '양파', group: '채소',
    cw: { label: '국산 양파 1.6kg', size: 1600, price: 4000 },
    wh: { label: '양파 10kg', size: 10000, price: 14000 }
  },
  green_onion: {
    name: '대파', group: '채소',
    cw: { label: '국산 대파 500g', size: 500, price: 3500 },
    wh: { label: '대파 4kg', size: 4000, price: 12000 }
  },
  garlic: {
    name: '깐마늘', group: '채소',
    cw: { label: '국산 깐마늘 500g', size: 500, price: 6900 },
    wh: { label: '깐마늘 3kg', size: 3000, price: 25000 }
  },
  chive: {
    name: '부추', group: '채소',
    cw: { label: '국산 부추 300g', size: 300, price: 3900 },
    wh: { label: '부추 2kg', size: 2000, price: 14000 }
  },
  perilla_leaf: {
    name: '깻잎', group: '채소',
    cw: { label: '국산 깻잎 100g', size: 100, price: 1900 },
    wh: { label: '깻잎 1kg', size: 1000, price: 9000 }
  },
  cheongyang: {
    name: '청양고추', group: '채소',
    cw: { label: '국산 청양고추 100g', size: 100, price: 2500 },
    wh: { label: '청양고추 1kg', size: 1000, price: 15000 }
  },
  shrimp_salt: {
    name: '새우젓', group: '양념',
    cw: { label: '국산 새우젓 500g', size: 500, price: 7900, measure: { spoon: 8 } },
    wh: { label: '새우젓 3kg', size: 3000, price: 30000 }
  },
  gochujang: {
    name: '고추장', group: '양념',
    cw: { label: '태양초 고추장 1kg', size: 1000, price: 9900, measure: { spoon: 20 } },
    wh: { label: '업소용 고추장 14kg', size: 14000, price: 55000, measure: { spoon: 20 } }
  },
  gochugaru: {
    name: '고춧가루(굵은 것)', group: '양념',
    cw: { label: '국산 고춧가루 1kg', size: 1000, price: 16900, measure: { spoon: 6 } },
    wh: { label: '고춧가루 10kg', size: 10000, price: 120000, measure: { spoon: 6 } }
  },
  soy_sauce: {
    name: '진간장', group: '양념',
    cw: { label: '진간장 1.8L', size: 1800, price: 12900, measure: { spoon: 15, cup: 200, ladle: 90 } },
    wh: { label: '업소용 간장 18L', size: 18000, price: 55000, measure: { spoon: 15, cup: 200, ladle: 90 } }
  },
  soup_soy: {
    name: '국간장', group: '양념',
    cw: { label: '국간장 500ml', size: 500, price: 4900, measure: { spoon: 15, cup: 200, ladle: 90 } },
    wh: { label: '업소용 국간장 5L', size: 5000, price: 22000, measure: { spoon: 15, cup: 200, ladle: 90 } }
  },
  sugar: {
    name: '설탕', group: '양념',
    cw: { label: '백설탕 3kg', size: 3000, price: 6900, measure: { spoon: 12 } },
    wh: { label: '설탕 25kg', size: 25000, price: 38000, measure: { spoon: 12 } }
  },
  oligo: {
    name: '올리고당', group: '양념',
    cw: { label: '올리고당 1.2kg', size: 1200, price: 6900, measure: { spoon: 15 } },
    wh: { label: '업소용 올리고당 12kg', size: 12000, price: 32000, measure: { spoon: 15 } }
  },
  sesame_oil: {
    name: '참기름', group: '양념',
    cw: { label: '국산 참기름 500ml', size: 500, price: 12900, measure: { spoon: 15, cup: 200, ladle: 90 } },
    wh: { label: '업소용 참기름 3.6L', size: 3600, price: 60000, measure: { spoon: 15, cup: 200, ladle: 90 } }
  },
  perilla_oil: {
    name: '들기름', group: '양념',
    cw: { label: '국산 들기름 300ml', size: 300, price: 9900, measure: { spoon: 15 } },
    wh: { label: '업소용 들기름 1.8L', size: 1800, price: 45000, measure: { spoon: 15 } }
  },
  sesame_seed: {
    name: '통깨', group: '양념',
    cw: { label: '볶은 통깨 200g', size: 200, price: 5900, measure: { spoon: 6 } },
    wh: { label: '통깨 2kg', size: 2000, price: 35000, measure: { spoon: 6 } }
  },
  perilla_powder: {
    name: '들깨가루', group: '양념',
    cw: { label: '국산 들깨가루 500g', size: 500, price: 9900, measure: { spoon: 8 } },
    wh: { label: '들깨가루 5kg', size: 5000, price: 55000, measure: { spoon: 8 } }
  },
  doenjang: {
    name: '된장', group: '양념',
    cw: { label: '재래식 된장 1kg', size: 1000, price: 8900, measure: { spoon: 18 } },
    wh: { label: '업소용 된장 14kg', size: 14000, price: 40000, measure: { spoon: 18 } }
  },
  black_pepper: {
    name: '통후추', group: '양념',
    cw: { label: '통후추 100g', size: 100, price: 4900 },
    wh: { label: '통후추 1kg', size: 1000, price: 28000 }
  },
  salt: {
    name: '천일염', group: '양념',
    cw: { label: '천일염 1kg', size: 1000, price: 2900, measure: { spoon: 6 } },
    wh: { label: '천일염 10kg', size: 10000, price: 12000, measure: { spoon: 6 } }
  },
  broth: {
    name: '사골육수', group: '육수',
    cw: { label: '사골육수 1L', size: 1000, price: 4500, measure: { cup: 200, ladle: 90 } },
    wh: { label: '업소용 사골육수 10L', size: 10000, price: 28000, measure: { cup: 200, ladle: 90 } }
  },
  tuna_can: {
    name: '참치캔(150g)', group: '가공',
    cw: { label: '동원 참치 150g×3캔', size: 450, price: 6900 },
    wh: { label: '참치 150g×24캔', size: 3600, price: 42000 }
  },
  cheese: {
    name: '슬라이스 치즈', group: '가공',
    cw: { label: '슬라이스치즈 500g', size: 500, price: 8900 },
    wh: { label: '슬라이스치즈 2kg', size: 2000, price: 28000 }
  },
  mustard: {
    name: '겨자소스', group: '양념',
    cw: { label: '겨자소스 200g', size: 200, price: 3900, measure: { spoon: 15 } },
    wh: { label: '겨자소스 1kg', size: 1000, price: 12000, measure: { spoon: 15 } }
  },
  coffee: {
    name: '믹스커피(잡내 제거용)', group: '양념',
    cw: { label: '믹스커피 100T', size: 1200, price: 12000 },
    wh: { label: '믹스커피 1kg', size: 1000, price: 25000 }
  },
  bay: {
    name: '월계수잎', group: '양념',
    cw: { label: '월계수잎 20g', size: 20, price: 3000 },
    wh: { label: '월계수잎 200g', size: 200, price: 18000 }
  },
  ginger: {
    name: '생강', group: '채소',
    cw: { label: '국산 생강 300g', size: 300, price: 3900 },
    wh: { label: '생강 2kg', size: 2000, price: 18000 }
  }
};

/* ---------------------------------------------------------
   메뉴 5종 × 스타일 3종
   base: 1인분 기준량(g), loss: 로스율
   step/prep의 home·shop 문구가 용도 토글에 따라 실제로 바뀝니다.
   --------------------------------------------------------- */
const MENUS = [
  {
    id: 'bossam', name: '보쌈', emoji: '🥬', tag: '돼지수육 · 보쌈김치',
    intro: '앞다리 수육과 달큰한 보쌈김치. 부위 선택과 삶는 시간이 원가와 맛을 가릅니다.',
    base: [
      { id: 'pork_bossam', g: 200, loss: 0.10 },
      { id: 'kimchi_bossam', g: 120, loss: 0.03 },
      { id: 'cabbage', g: 80, loss: 0.15 },
      { id: 'chive', g: 20, loss: 0.20 },
      { id: 'shrimp_salt', g: 12, loss: 0 },
      { id: 'garlic', g: 8, loss: 0.05 },
      { id: 'green_onion', g: 15, loss: 0.10 },
      { id: 'doenjang', g: 15, loss: 0 },
      { id: 'coffee', g: 2, loss: 0 },
      { id: 'black_pepper', g: 0.5, loss: 0 },
      { id: 'salt', g: 2, loss: 0 }
    ],
    styles: {
      standard: {
        label: '표준 레시피',
        desc: '기본기에 충실한 매장 표준형 — 앞다리 200g, 된장·커피 육수, 90분 삶기.',
        mult: {},
        add: [],
        remove: [],
        prep: [
          { t: '고기 손질', home: '앞다리 200g을 4cm 폭으로 잘라 찬물에 20분 담가 핏물을 뺀다.', shop: '20kg 단위로 4cm 폭 절단 후 흐르는 물에 30분 담수, 1회분씩 계량해 냉장(0~5℃) 보관.' },
          { t: '삶는 육수', home: '냄비에 물 1.5L, 된장 15g, 커피 2g, 통후추, 대파 뿌리를 넣고 끓인다.', shop: '50L 솥에 물 40L·된장 400g·커피 200g·통후추·파뿌리를 넣고 1회 20kg씩 삶는다.' },
          { t: '김치·쌈 준비', home: '보쌈김치 120g을 6쪽으로 썰고 쌈배추는 찬물에 10분 담갔다 물기를 턴다.', shop: '김치는 1일 2회 소분해 4℃ 보관, 쌈배추는 1회 서비스분만 세척해 냉장 보관한다.' }
        ],
        steps: [
          { t: '삶기', home: '센불 15분 뒤 약불로 줄여 50~60분, 젓가락이 부드럽게 들어갈 때까지 삶는다.', shop: '100℃ 15분 → 85~90℃ 60분, 중심 온도 75℃ 이상 30분 유지.' },
          { t: '뜸 들이기', home: '불을 끄고 20분 뜸 들여 육즙을 잡는다.', shop: '솥에서 30분 뜸 후 건져 0~5℃에서 2시간 내 냉각한다.' },
          { t: '썰기', home: '결 반대 방향으로 0.7cm 두께로 썬다.', shop: '1인 180g을 저울로 계량해 0.7cm 균일 두께로 슬라이스한다.' },
          { t: '상차림', home: '새우젓에 참기름 한 방울, 부추무침·마늘·쌈을 곁들인다.', shop: '1인 플레이팅 180g + 김치 100g + 쌈 70g + 소스 20g로 규격화한다.' }
        ],
        tips: {
          home: ['삶은 물은 버리지 말고 다음 김치찌개 육수로 쓰면 좋습니다.', '고기는 물이 끓기 전에 넣어야 잡내가 덜 배고 결이 부드럽습니다.'],
          shop: ['수육은 63℃ 이상 보온 2시간을 넘기지 말고, 남은 고기는 진공 소분 후 -18℃ 냉동.', '삶은 육수는 재사용하지 않고 1회 사용 후 폐기합니다.']
        }
      },
      chef: {
        label: '맛집·셰프 스타일',
        desc: '삼겹 40% + 앞다리 60% 혼합, 저온 육수와 견과류 김칫소로 결을 살린 맛집형.',
        mult: { pork_bossam: 1.1, kimchi_bossam: 1.25, chive: 1.2 },
        add: [{ id: 'mustard', g: 15, loss: 0 }, { id: 'bay', g: 1, loss: 0 }],
        remove: ['coffee'],
        prep: [
          { t: '부위 배합', home: '삼겹살 40%와 앞다리 60%를 섞어 1인 220g으로 맞춘다. 삼겹이 기름기를, 앞다리가 씹는 맛을 맡는다.', shop: '삼겹 4 : 앞다리 6 비율로 20kg 배합, 지방 두께 1cm 이내 원료만 사용.' },
          { t: '향채 육수', home: '물 2L에 월계수 1장, 통후추, 양파·대파 뿌리, 소금 1작은술. 된장은 넣지 않는다.', shop: '40L 육수에 월계수 10장·향채 2kg, 염도 0.6%로 맞춰 1회 25kg 삶기.' },
          { t: '김칫소 보강', home: '보쌈김치에 다진 밤·호두와 오징어 다짐 20g을 섞어 하루 숙성한다.', shop: '김치 10kg에 견과·오징어소 800g을 버무려 24시간 숙성 후 소분.' }
        ],
        steps: [
          { t: '저온 삶기', home: '78℃를 유지하며 4~5시간(오븐·에어프라이어 저온 조리 가능). 중심 온도 72℃ 확인.', shop: '스팀 오븐 85℃ 4시간, 중심 온도 75℃ 30분 이상. 1회 25kg 한도.' },
          { t: '아이스 쇼크', home: '건진 고기를 얼음물에 3분 담가 껍질을 탄력 있게 만든다.', shop: '아이스 배스 3분 → 0~5℃ 냉장 2시간, 표면 온도 5℃ 이하.' },
          { t: '손 찢기', home: '결대로 손으로 찢어 접시에 소복하게 담는다. 칼로 썰지 않아 육즙이 남는다.', shop: '1인 200g 계량, 결대로 찢어 60g씩 3점 플레이팅.' },
          { t: '상차림', home: '겨자소스·새우젓·부추무침·알배추를 곁들이고 김치를 위에 얹는다.', shop: '겨자소스 15g·새우젓 10g·부추 20g을 소형 볼에 규격 담기.' }
        ],
        tips: {
          home: ['고기 중심 온도가 72℃에 닿으면 바로 꺼내야 촉촉합니다.', '김치는 하루 숙성해야 견과 향이 고기에 붙습니다.'],
          shop: ['저온 조리 후 급속 냉각은 2시간 내 완료(중심 5℃).', '겨자소스는 매일 1회 배합하고 당일 소진합니다.']
        }
      },
      blogger: {
        label: '인기 블로거 스타일',
        desc: '압력솥으로 40분 단축, 커피·월계수로 잡내를 잡는 집밥 인기 레시피.',
        mult: { pork_bossam: 0.95, kimchi_bossam: 0.9, cabbage: 1.1 },
        add: [{ id: 'cheongyang', g: 5, loss: 0.05 }],
        remove: ['coffee'],
        prep: [
          { t: '핏물 빼기', home: '고기 190g을 30분 찬물에 담갔다가 키친타월로 물기를 닦는다.', shop: '10kg 단위 담수 30분, 물기 제거 후 진공 포장해 냉장 보관.' },
          { t: '향 넣기', home: '압력솥에 고기·월계수 1장·통후추·대파·양파를 넣는다.', shop: '압력솥 30L 기준 15kg까지, 향채는 1회분씩 계량해 투입.' },
          { t: '김치 무침', home: '김치 110g에 고춧가루·올리고당·참기름을 살짝 버무린다.', shop: '김치 10kg에 양념 300g을 버무려 1일 2회 소분.' }
        ],
        steps: [
          { t: '압력 조리', home: '물 1L, 압력솥 25분 후 자연 감압 15분.', shop: '압력솥 25분 + 자연 감압, 1회 15kg 초과하지 않는다.' },
          { t: '썰기', home: '한 김 식힌 뒤 0.8cm로 두툼하게 썬다.', shop: '1인 180g 계량, 0.8cm 두께로 통일.' },
          { t: '소스', home: '새우젓+다진 마늘+청양고추+참기름을 섞어 소스를 만든다.', shop: '소스는 1일 1회 배합, 4℃ 보관·당일 소진.' },
          { t: '상차림', home: '김치·쌈·부추를 곁들여 접시에 담는다.', shop: '1인 구성표에 맞춰 김치 90g·쌈 80g·소스 20g 담기.' }
        ],
        tips: {
          home: ['압력솥은 감압이 끝난 뒤 열어야 고기가 부서지지 않습니다.', '커피 대신 월계수·양파로 잡내를 잡으면 향이 깔끔합니다.'],
          shop: ['압력솥 사용 시 1회 투입량과 압력 유지 시간을 작업 표준서에 고정하세요.', '양념 김치는 산도가 올라가므로 48시간 내 사용을 권장합니다.']
        }
      }
    },
    bench: { menu: '보쌈(소)', price: 38000, serves: 2, hint: '보쌈 소자 2인 기준이 가장 흔한 가격대입니다.' }
  },

  {
    id: 'gamjatang', name: '순살 감자탕', emoji: '🍲', tag: '뼈 없이 · 들깨 육수',
    intro: '뼈를 발라낸 순살로 먹기 편하게. 사골 육수와 들깨가 원가의 핵심입니다.',
    base: [
      { id: 'pork_bone', g: 180, loss: 0.12 },
      { id: 'potato', g: 120, loss: 0.12 },
      { id: 'ugeoji', g: 60, loss: 0.10 },
      { id: 'perilla_leaf', g: 10, loss: 0.10 },
      { id: 'perilla_powder', g: 10, loss: 0 },
      { id: 'doenjang', g: 15, loss: 0 },
      { id: 'gochugaru', g: 6, loss: 0 },
      { id: 'garlic', g: 8, loss: 0.05 },
      { id: 'soup_soy', g: 8, loss: 0 },
      { id: 'green_onion', g: 20, loss: 0.10 },
      { id: 'cheongyang', g: 6, loss: 0.05 },
      { id: 'broth', g: 450, loss: 0 },
      { id: 'ginger', g: 3, loss: 0 },
      { id: 'black_pepper', g: 0.5, loss: 0 }
    ],
    styles: {
      standard: {
        label: '표준 레시피',
        desc: '등뼈를 삶아 순살을 발라내는 기본형 — 사골육수 450ml, 감자·우거지, 들깨 마무리.',
        mult: {}, add: [], remove: [],
        prep: [
          { t: '뼈 핏물', home: '등뼈 1kg을 찬물에 1시간 담갔다가 끓는 물에 5분 데쳐 씻는다.', shop: '20kg 단위 2시간 담수 후 100℃ 10분 블랜칭, 불순물 제거.' },
          { t: '감자·우거지', home: '감자는 4등분해 물에 담그고 우거지는 5분 데쳐 쓴 맛을 뺀다.', shop: '감자 1회 10kg 껍질 제거 후 냉수 보관, 우거지는 1회분만 해동.' },
          { t: '양념 계량', home: '된장 15g·고춧가루 6g·국간장 8ml·다진 마늘 8g을 1인분씩 계량한다.', shop: '1회 배합(20인분) 단위로 양념을 혼합해 라벨링 후 냉장 보관.' }
        ],
        steps: [
          { t: '1차 삶기', home: '뼈를 넣고 물 2L로 90분 삶아 살을 발라낸다.', shop: '50L 솥 100℃ 90분, 1회 20kg. 삶은 물은 폐기.' },
          { t: '육수 만들기', home: '사골육수 450ml에 된장·고춧가루·국간장을 풀고 20분 끓인다.', shop: '사골육수 40L에 양념 베이스를 풀어 90℃ 20분 유지.' },
          { t: '감자 넣기', home: '감자·우거지를 넣고 15분 더 끓인다.', shop: '감자 10kg 투입 후 15분, 중심 온도 85℃ 확인.' },
          { t: '마무리', home: '들깨가루·깻잎·대파·청양고추를 넣고 5분 끓인다.', shop: '들깨가루 1인 10g 계량, 불 끄기 5분 전 투입.' }
        ],
        tips: {
          home: ['순살은 삶은 뒤 뼈에서 발라내면 양이 줄어듭니다. 1인 180g을 기준으로 잡으세요.', '들깨가루는 마지막에 넣어야 향이 살아 있습니다.'],
          shop: ['육수는 90℃ 이상 유지, 4시간마다 15분 재가열.', '순살 1인 180g을 계량해 제공하고, 뼈 잔여물 혼입을 확인합니다.']
        }
      },
      chef: {
        label: '맛집·셰프 스타일',
        desc: '사골 12시간 베이스에 다대기·들깨를 얹은 진한 국물형. 1인 순살 200g.',
        mult: { pork_bone: 1.12, broth: 1.2, perilla_powder: 1.4, doenjang: 1.2 },
        add: [{ id: 'gochujang', g: 8, loss: 0 }],
        remove: [],
        prep: [
          { t: '사골 베이스', home: '사골·잡뼈 2kg을 6시간 우린 뒤 식혀 기름을 걷는다(시간이 없으면 시판 사골육수 2배 농축).', shop: '사골 20kg을 12시간 우려 100L 베이스 제조, 4℃에서 지방 분리.' },
          { t: '다대기', home: '고추장 8g·고춧가루 8g·마늘·생강·국간장을 섞어 다대기를 만든다.', shop: '고추장 2kg·고춧가루 2kg·마늘 1kg·생강 300g으로 1주분 다대기 제조.' },
          { t: '순살 손질', home: '삶은 목뼈에서 살을 발라 200g씩 소분한다.', shop: '순살 200g 진공 소분, 0~5℃ 24시간 내 사용.' }
        ],
        steps: [
          { t: '뼈 삶기', home: '목뼈를 2시간 삶아 순살을 발라내고 육수는 따로 받아둔다.', shop: '목뼈 30kg을 100℃ 2시간, 순살 분리 후 육수는 사골 베이스와 3:1 배합.' },
          { t: '다대기 풀기', home: '사골육수에 다대기를 풀어 15분 끓여 매운 향을 낸다.', shop: '90℃에서 다대기 투입, 15분간 저어가며 용해.' },
          { t: '감자·우거지', home: '감자·우거지를 넣고 20분, 감자가 반쯤 으깨질 때까지.', shop: '감자 10kg·우거지 5kg 투입, 20분간 90℃ 유지.' },
          { t: '완성', home: '순살·들깨·깻잎·청양고추를 올려 5분 끓인다.', shop: '1인 순살 200g·들깨 14g 계량, 서빙 직전 95℃ 유지.' }
        ],
        tips: {
          home: ['사골 육수는 하루 전에 우려두면 맛이 훨씬 깊습니다.', '다대기는 설탕을 넣지 않아야 국물이 개운합니다.'],
          shop: ['국물은 95℃ 이상 서빙, 2시간 이상 보온 시 15분 재가열.', '다대기는 매일 1회 배합하고 잔량은 폐기합니다.']
        }
      },
      blogger: {
        label: '인기 블로거 스타일',
        desc: '뼈 대신 앞다리·목살로 1시간 단축. 압력솥으로 빠르게 끓이는 집밥형.',
        mult: { pork_bone: 1.0, potato: 1.2, perilla_powder: 1.2 },
        add: [{ id: 'gochujang', g: 10, loss: 0 }],
        remove: ['ginger'],
        prep: [
          { t: '고기 손질', home: '앞다리·목살 180g을 한입 크기로 썬다.', shop: '앞다리 10kg을 3cm 큐브로 절단, 1회분 소분.' },
          { t: '감자 손질', home: '감자 140g을 큼직하게 썰어 물에 담근다.', shop: '감자 12kg 껍질 제거 후 냉수 침지.' },
          { t: '양념', home: '고추장·고춧가루·된장·마늘을 섞어 양념장을 만든다.', shop: '20인분 단위 양념장 배합 후 라벨 부착.' }
        ],
        steps: [
          { t: '압력 조리', home: '고기·감자·양념·육수 500ml를 압력솥에 넣고 20분.', shop: '압력솥 30L 기준 15kg, 20분 가압 후 자연 감압.' },
          { t: '끓이기', home: '압력이 풀리면 뚜껑을 열고 10분 더 끓인다.', shop: '개방 솥으로 옮겨 95℃ 10분 유지.' },
          { t: '마무리', home: '들깨가루·깻잎·대파를 넣고 5분.', shop: '들깨 12g/인 계량 투입, 5분 후 서빙.' },
          { t: '사리', home: '라면사리나 수제비를 추가해 마무리한다.', shop: '사리는 별도 주문 시 1인 50g 계량 제공.' }
        ],
        tips: {
          home: ['앞다리로 만들면 뼈 발라내는 시간이 없어 1시간이면 완성됩니다.', '감자는 너무 작게 썰면 으깨지니 큼직하게.'],
          shop: ['대체 부위 사용 시 원재료 표기를 매장 게시판에 정확히 표시하세요.', '사리 추가는 별도 계량해 원가에 반영합니다.']
        }
      }
    },
    bench: { menu: '순살 감자탕(소)', price: 36000, serves: 2, hint: '순살 감자탕 소자 2인 기준.' }
  },

  {
    id: 'jeyuk', name: '제육볶음', emoji: '🌶️', tag: '고추장 양념 · 불맛',
    intro: '고추장 양념과 불맛. 1인 고기량과 양념 수율이 원가와 맛을 동시에 좌우합니다.',
    base: [
      { id: 'pork_jeyuk', g: 170, loss: 0.08 },
      { id: 'gochujang', g: 18, loss: 0 },
      { id: 'gochugaru', g: 6, loss: 0 },
      { id: 'sugar', g: 8, loss: 0 },
      { id: 'oligo', g: 8, loss: 0 },
      { id: 'soy_sauce', g: 8, loss: 0 },
      { id: 'onion', g: 40, loss: 0.12 },
      { id: 'green_onion', g: 20, loss: 0.10 },
      { id: 'cabbage', g: 30, loss: 0.15 },
      { id: 'garlic', g: 8, loss: 0.05 },
      { id: 'sesame_oil', g: 4, loss: 0 },
      { id: 'perilla_leaf', g: 10, loss: 0.10 },
      { id: 'black_pepper', g: 0.5, loss: 0 }
    ],
    styles: {
      standard: {
        label: '표준 레시피',
        desc: '고추장 18g 기준의 매장 표준 양념, 30분 숙성 후 센불 3~4분 볶기.',
        mult: {}, add: [], remove: [],
        prep: [
          { t: '고기 썰기', home: '앞다리 170g을 0.5cm 두께로 썬다.', shop: '1회 10kg을 0.5cm 슬라이스, 1인 170g 계량.' },
          { t: '양념 배합', home: '고추장 18g·고춧가루 6g·설탕 8g·올리고당 8g·간장 8ml·마늘 8g·참기름 4ml를 섞는다.', shop: '20인분 양념을 한 번에 배합(고추장 360g 기준), 라벨링 후 냉장.' },
          { t: '숙성', home: '고기와 양념을 버무려 30분 숙성한다.', shop: '4℃에서 2시간 숙성, 24시간 초과 보관 금지.' }
        ],
        steps: [
          { t: '볶기', home: '센불에 양파→고기→양념 순으로 넣고 3~4분 볶는다.', shop: '400℃ 철판에 1회 4인분까지, 3분 이내 볶아 수분 손실을 줄인다.' },
          { t: '채소', home: '양배추·대파를 넣고 1분 더 볶는다.', shop: '채소는 투입 전 계량, 1분 이상 가열해 중심 온도 75℃.' },
          { t: '마무리', home: '불을 끄고 깻잎·참기름을 넣어 버무린다.', shop: '서빙 직전 깻잎 10g·참기름 4ml를 1인분씩 배합.' }
        ],
        tips: {
          home: ['양념을 먼저 볶으면 고추장이 타니 고기와 함께 넣으세요.', '고기 170g에 양념 60g이 1인 표준입니다.'],
          shop: ['철판 1회 4인분 초과 시 불맛이 떨어지고 수율이 흔들립니다.', '숙성 고기는 24시간 내 소진, 잔량은 폐기합니다.']
        }
      },
      chef: {
        label: '맛집·셰프 스타일',
        desc: '직화 불맛 + 청양고추·올리고당으로 단맛을 올린 맛집형. 1인 고기 190g.',
        mult: { pork_jeyuk: 1.12, gochugaru: 1.2, oligo: 1.3 },
        add: [{ id: 'cheongyang', g: 8, loss: 0.05 }],
        remove: [],
        prep: [
          { t: '두툼 썰기', home: '고기 190g을 0.8cm로 두툼하게 썬다.', shop: '0.8cm 슬라이스, 1인 190g 계량.' },
          { t: '양념 숙성', home: '양념에 고기를 2시간 재워 양념이 속까지 배게 한다.', shop: '4℃ 4시간 숙성, 1회 15kg 한도.' },
          { t: '쌈 준비', home: '상추·깻잎·청양고추를 씻어 물기를 턴다.', shop: '쌈 1인 80g 세척·소분, 4℃ 보관.' }
        ],
        steps: [
          { t: '직화', home: '달군 팬에 고기를 펼쳐 뒤집지 않고 2분 구워 불맛을 낸다.', shop: '직화 그릴 300℃, 1인분 190g을 90초씩 구워 불향을 입힌다.' },
          { t: '양념 볶기', home: '양념과 채소를 넣고 2분 볶아 윤기를 낸다.', shop: '양념 70g/인 투입, 2분 볶아 수분 10% 이내 감소.' },
          { t: '완성', home: '청양고추·깻잎을 올려 마무리한다.', shop: '청양 8g·깻잎 10g 계량, 중심 온도 75℃ 확인.' }
        ],
        tips: {
          home: ['고기를 먼저 구워야 불맛이 살고 양념이 타지 않습니다.', '올리고당을 늘리면 윤기가 좋아집니다.'],
          shop: ['직화 조리 시 후드와 소화 설비 점검 필수.', '1인 190g 기준으로 원가를 잡고, 추가 주문은 100g 단위로.']
        }
      },
      blogger: {
        label: '인기 블로거 스타일',
        desc: '프라이팬 하나로 완성하는 밥도둑형 — 고추장·설탕 비율을 올리고 치즈를 곁들입니다.',
        mult: { gochujang: 1.2, sugar: 1.3, cabbage: 1.3, pork_jeyuk: 0.95 },
        add: [{ id: 'cheese', g: 20, loss: 0 }],
        remove: [],
        prep: [
          { t: '고기 손질', home: '앞다리 160g을 한입 크기로 썬다.', shop: '3cm 큐브 절단, 1인 160g 계량.' },
          { t: '양념', home: '고추장 2큰술·고춧가루 1큰술·설탕 1큰술·간장 1큰술·올리고당 1큰술·마늘을 섞는다.', shop: '20인분 단위 배합, 1인 양념 65g 계량.' },
          { t: '치즈 준비', home: '슬라이스 치즈 1장을 준비한다.', shop: '치즈 20g/인 계량, 냉장 보관.' }
        ],
        steps: [
          { t: '볶기', home: '달군 팬에 고기를 먼저 볶아 겉면을 익힌다.', shop: '철판 200℃, 고기 1인 160g 2분 볶기.' },
          { t: '양념·채소', home: '양념과 양배추·양파를 넣고 3분 볶는다.', shop: '양념·채소 투입 후 3분, 90℃ 이상 유지.' },
          { t: '치즈', home: '불을 줄이고 치즈를 올려 녹인다.', shop: '치즈 20g 올린 후 30초 가열, 1회 2인분까지.' },
          { t: '마무리', home: '깻잎·참기름을 넣고 밥과 함께 낸다.', shop: '깻잎 10g·참기름 4ml 마무리, 밥은 별도 계량.' }
        ],
        tips: {
          home: ['치즈를 넣으면 매운맛이 부드러워져 아이도 먹기 좋습니다.', '양념에 배즙이나 올리고당을 넣으면 고기가 부드러워집니다.'],
          shop: ['치즈 메뉴는 원가가 20g당 약 280원 추가됩니다. 판매가에 반영하세요.', '1인 160g 기준, 리필·추가 주문은 별도 계량.']
        }
      }
    },
    bench: { menu: '제육볶음 정식', price: 12000, serves: 1, hint: '제육정식 1인 기준.' }
  },

  {
    id: 'kimchijjigae', name: '묵은지 김치찌개', emoji: '🥘', tag: '2년 묵은지 · 돼지고기',
    intro: '묵은지의 산도와 돼지고기 지방의 균형. 끓이는 시간이 깊이를 만듭니다.',
    base: [
      { id: 'kimchi_mukeunji', g: 150, loss: 0.05 },
      { id: 'pork_kimchi', g: 90, loss: 0.08 },
      { id: 'tofu', g: 80, loss: 0.05 },
      { id: 'onion', g: 25, loss: 0.12 },
      { id: 'green_onion', g: 20, loss: 0.10 },
      { id: 'gochugaru', g: 4, loss: 0 },
      { id: 'garlic', g: 6, loss: 0.05 },
      { id: 'soup_soy', g: 6, loss: 0 },
      { id: 'sugar', g: 3, loss: 0 },
      { id: 'sesame_oil', g: 3, loss: 0 },
      { id: 'broth', g: 320, loss: 0 },
      { id: 'black_pepper', g: 0.3, loss: 0 }
    ],
    styles: {
      standard: {
        label: '표준 레시피',
        desc: '묵은지 150g·목살 90g·사골육수 320ml, 25분 끓이는 기본형.',
        mult: {}, add: [], remove: [],
        prep: [
          { t: '묵은지 손질', home: '묵은지 150g을 한입 크기로 썰고 속을 살짝 털어낸다.', shop: '10kg 단위 절단, 산도 측정 후 1회분 소분.' },
          { t: '고기 준비', home: '목살 90g을 0.5cm로 썬다.', shop: '1인 90g 계량, 0.5cm 슬라이스.' },
          { t: '육수', home: '사골육수 320ml를 준비한다(멸치·다시마 육수로 대체 가능).', shop: '사골 베이스 40L 준비, 염도 0.5% 관리.' }
        ],
        steps: [
          { t: '볶기', home: '참기름에 고기→묵은지 순으로 3분 볶아 감칠맛을 낸다.', shop: '철판 180℃에 고기·묵은지 투입, 3분 볶기.' },
          { t: '끓이기', home: '육수를 붓고 고춧가루·국간장·설탕을 넣어 20분 끓인다.', shop: '90℃ 20분, 1회 30인분 한도.' },
          { t: '마무리', home: '두부·양파·대파를 넣고 5분 더 끓인다.', shop: '두부 80g·양파 25g·대파 20g 계량 투입, 5분.' }
        ],
        tips: {
          home: ['묵은지가 너무 시면 설탕 3g으로 균형을 잡으세요.', '돼지고기는 먼저 볶아야 국물이 맑고 깊습니다.'],
          shop: ['묵은지는 개봉 후 48시간 내 사용, 산도 변화 확인.', '두부는 1회분만 개봉해 4℃ 보관.']
        }
      },
      chef: {
        label: '맛집·셰프 스타일',
        desc: '2년 묵은지와 생고기, 들깨·고추기름으로 깊이를 더한 뚝배기형.',
        mult: { kimchi_mukeunji: 1.15, pork_kimchi: 1.12, broth: 1.1 },
        add: [{ id: 'perilla_powder', g: 6, loss: 0 }, { id: 'perilla_oil', g: 3, loss: 0 }],
        remove: ['sugar'],
        prep: [
          { t: '묵은지 결', home: '묵은지를 결대로 찢어 4cm로 썬다. 칼로 자르면 국물이 덜 우러납니다.', shop: '10kg 단위 손 찢기, 1회분 1.2kg 소분.' },
          { t: '생고기', home: '목살 100g을 1cm 두께로 썰어 소금·후추로 밑간한다.', shop: '1cm 슬라이스, 1인 100g 계량.' },
          { t: '고추기름', home: '참기름에 고춧가루를 넣어 약불에서 30초 고추기름을 낸다.', shop: '1일 1회 고추기름 제조, 4℃ 보관·당일 소진.' }
        ],
        steps: [
          { t: '볶기', home: '고추기름에 고기를 먼저 볶아 겉면을 익힌다.', shop: '180℃ 2분, 1회 10인분 한도.' },
          { t: '묵은지', home: '묵은지를 넣고 5분 볶아 신맛을 부드럽게 만든다.', shop: '묵은지 투입 후 5분 볶기, 중심 온도 80℃.' },
          { t: '끓이기', home: '육수를 붓고 25분 끓인 뒤 들깨가루를 푼다.', shop: '90℃ 25분, 들깨 6g/인 투입.' },
          { t: '뚝배기', home: '두부·대파를 넣고 뚝배기에 담아 한 번 더 끓인다.', shop: '주문 시 뚝배기 250g 계량, 3분 가열 후 서빙.' }
        ],
        tips: {
          home: ['설탕 대신 들깨가루로 단맛을 내면 국물이 훨씬 깔끔합니다.', '묵은지는 찢어야 섬유질이 살아 국물이 진해집니다.'],
          shop: ['뚝배기 보온 80℃ 이상 유지, 2시간 초과 보관 금지.', '고추기름은 매일 새로 만들어 잔량을 폐기합니다.']
        }
      },
      blogger: {
        label: '인기 블로거 스타일',
        desc: '참치캔을 더해 감칠맛을 올린 간단 버전. 설탕 반 스푼으로 균형 잡기.',
        mult: { kimchi_mukeunji: 1.0, pork_kimchi: 0.8, gochugaru: 1.2 },
        add: [{ id: 'tuna_can', g: 50, loss: 0 }],
        remove: [],
        prep: [
          { t: '묵은지', home: '묵은지 150g을 먹기 좋게 썬다.', shop: '1회분 절단 후 산도 확인.' },
          { t: '고기·참치', home: '목살 70g을 썰고 참치캔 1/3을 준비한다.', shop: '1인 70g 계량, 참치 50g 계량.' },
          { t: '양념', home: '고춧가루·국간장·설탕·마늘을 미리 섞어둔다.', shop: '20인분 양념 배합 후 라벨링.' }
        ],
        steps: [
          { t: '볶기', home: '냄비에 참기름을 두르고 고기·묵은지를 3분 볶는다.', shop: '180℃ 3분 볶기.' },
          { t: '끓이기', home: '육수와 양념을 넣고 15분 끓인다.', shop: '90℃ 15분, 30인분 한도.' },
          { t: '참치', home: '참치와 두부를 넣고 5분 더 끓인다.', shop: '참치 50g·두부 80g 투입, 5분.' },
          { t: '마무리', home: '대파·후추를 뿌리고 라면사리를 곁들인다.', shop: '대파 20g 마무리, 사리는 별도 계량.' }
        ],
        tips: {
          home: ['참치캔 기름을 살짝 빼야 국물이 잡내 없이 깔끔합니다.', '라면사리를 넣으면 1인 원가가 약 300원 올라갑니다.'],
          shop: ['참치캔 개봉 후 당일 사용, 남은 캔은 보관하지 않습니다.', '사리 추가는 원가에 반영해 별도 가격을 책정하세요.']
        }
      }
    },
    bench: { menu: '묵은지 김치찌개', price: 11000, serves: 1, hint: '1인 찌개·정식 기준.' }
  },

  {
    id: 'spinach', name: '시금치나물', emoji: '🌿', tag: '반찬 · 데침 · 무침',
    intro: '반찬이지만 수율이 원가를 크게 흔듭니다. 데치는 시간과 물기 제거가 전부입니다.',
    base: [
      { id: 'spinach', g: 120, loss: 0.30 },
      { id: 'soup_soy', g: 5, loss: 0 },
      { id: 'sesame_oil', g: 5, loss: 0 },
      { id: 'garlic', g: 3, loss: 0.05 },
      { id: 'sesame_seed', g: 3, loss: 0 },
      { id: 'salt', g: 1.5, loss: 0 },
      { id: 'green_onion', g: 5, loss: 0.10 }
    ],
    styles: {
      standard: {
        label: '표준 레시피',
        desc: '소금물에 30초 데쳐 찬물 헹굼, 물기 70% 제거 후 간장·참기름 무침.',
        mult: {}, add: [], remove: [],
        prep: [
          { t: '손질', home: '시금치 120g을 씻어 뿌리 끝 1cm를 자르고 흙을 털어낸다.', shop: '4kg 단위 세척, 뿌리 절단 후 3회 수조 세척.' },
          { t: '데칠 물', home: '냄비에 물 2L와 소금 1큰술을 넣고 팔팔 끓인다.', shop: '100L 솥 100℃ 유지, 소금 0.5% 농도.' },
          { t: '양념', home: '국간장 5ml·참기름 5ml·다진 마늘 3g·통깨 3g을 섞는다.', shop: '10kg용 양념 배합표로 1일 1회 제조, 4℃ 보관.' }
        ],
        steps: [
          { t: '데치기', home: '줄기부터 넣고 30초, 잎은 10초 뒤 넣어 함께 건진다.', shop: '100℃에서 줄기 40초·잎 20초, 1회 5kg 한도.' },
          { t: '헹굼', home: '찬물에 2번 헹궈 열기를 빼고 색을 고정한다.', shop: '아이스 배스 2분, 중심 온도 10℃ 이하.' },
          { t: '물기 제거', home: '두 손으로 70% 정도 물기를 짠다(너무 짜면 뻑뻑해짐).', shop: '원심 탈수 30초 후 1인 100g 계량, 수율 기록.' },
          { t: '무치기', home: '양념을 넣고 손으로 가볍게 버무려 그릇에 담는다.', shop: '1회 5kg까지 무침, 30분 이내 냉장(4℃) 보관.' }
        ],
        tips: {
          home: ['데친 뒤 찬물에 바로 담가야 색이 선명합니다.', '물기를 100% 짜면 나물이 뻑뻑하니 70%만 제거하세요.'],
          shop: ['데친 시금치는 4℃에서 24시간 내 사용, 재가열하지 않습니다.', '수율(데친 후 중량/생중량)을 매일 기록해 1인 원가를 보정하세요.']
        }
      },
      chef: {
        label: '맛집·셰프 스타일',
        desc: '사찰식에 가까운 소박한 무침 — 소금과 들기름만, 마늘은 생략해 나물 향을 살립니다.',
        mult: { spinach: 1.1, sesame_oil: 0.4 },
        add: [{ id: 'perilla_oil', g: 6, loss: 0 }],
        remove: ['garlic', 'soup_soy'],
        prep: [
          { t: '나물 손질', home: '시금치 130g을 줄기 결대로 다듬고 굵은 줄기는 반으로 가른다.', shop: '5kg 단위 결 다듬기, 굵기 선별.' },
          { t: '데침 준비', home: '소금을 넣지 않은 물을 100℃로 끓인다.', shop: '100℃ 무염수, 1회 5kg 한도.' },
          { t: '무침 양념', home: '들기름 6ml·천일염 1.5g·통깨 3g만 준비한다.', shop: '들기름·소금·깨만 사용, 계량 스푼으로 1인분 배합.' }
        ],
        steps: [
          { t: '데치기', home: '줄기 40초, 잎 20초로 나눠 데친다.', shop: '줄기 40초·잎 20초, 배치별 시간 준수.' },
          { t: '냉각', home: '찬물에 2분 담가 즉시 식힌다.', shop: '아이스 배스 2분, 10℃ 이하.' },
          { t: '물기', home: '손으로 70%만 짜 결을 살린다.', shop: '원심 탈수 25초, 1인 100g 계량.' },
          { t: '무침', home: '들기름·소금·깨를 넣고 결 방향으로 살살 버무린다.', shop: '1회 5kg, 30분 내 냉장 보관.' }
        ],
        tips: {
          home: ['마늘을 빼면 시금치 향이 훨씬 또렷합니다.', '들기름은 불을 끈 상태에서 넣어야 향이 날아가지 않습니다.'],
          shop: ['사찰식 무침은 알레르기 유발 항목(참깨) 표시를 확인하세요.', '들기름은 산화가 빨라 개봉 후 2개월 내 사용.']
        }
      },
      blogger: {
        label: '인기 블로거 스타일',
        desc: '전자레인지 1분 30초로 간단히 — 참치액과 마늘로 감칠맛을 더한 집밥형.',
        mult: { spinach: 1.0, garlic: 1.5, sesame_oil: 1.2 },
        add: [{ id: 'soy_sauce', g: 2, loss: 0 }],
        remove: ['soup_soy'],
        prep: [
          { t: '손질', home: '시금치 120g을 씻어 물기를 살짝 남긴다.', shop: '4kg 세척 후 1회분 소분.' },
          { t: '양념', home: '참치액 1작은술·참기름·마늘·깨를 섞는다.', shop: '참치액 사용 시 염도 1.2% 이하로 관리.' }
        ],
        steps: [
          { t: '전자레인지', home: '내열 용기에 담아 뚜껑을 덮고 1분 30초 가열한다.', shop: '스팀 오븐 100℃ 90초, 1회 3kg 한도.' },
          { t: '식히기', home: '꺼내 바로 찬물에 헹군다.', shop: '아이스 배스 1분.' },
          { t: '무치기', home: '물기를 짜고 양념을 넣어 버무린다.', shop: '1인 100g 계량 후 무침.' }
        ],
        tips: {
          home: ['전자레인지는 30초씩 나눠 돌리면 과숙되지 않습니다.', '참치액이 없으면 국간장+설탕 한 꼬집으로 대체하세요.'],
          shop: ['전자레인지 조리도 중심 온도 75℃ 기록을 남기세요.', '참치액 사용 시 나트륨 표시를 확인합니다.']
        }
      }
    },
    bench: { menu: '시금치나물(반찬)', price: 4000, serves: 1, hint: '반찬 1접시 기준(매장에 따라 3,000~5,000원).' }
  }
];
