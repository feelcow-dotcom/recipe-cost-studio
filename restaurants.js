/* =========================================================
   맛집 벤치마킹 데이터 + 시장성/키워드 분석(프로토타입 예시)
   - 매장·주소·메뉴 가격은 web_search로 조사한 실제 정보입니다.
   - 가격은 조사 시점(2026-11) 기준이며 방문 전 변동될 수 있습니다.
   - MARKET의 매출·검색량은 실제 데이터가 아닌 화면 동작 확인용
     '프로토타입 시뮬레이션 수치'입니다.
   ========================================================= */

const SRC = {
  siksinBossam: 'https://www.siksinhot.com/theme/magazine/6108',
  siksinBossam2026: 'https://issuefeed.viewus.co.kr/content/2352561',
  siksinGamja: 'https://www.siksinhot.com/theme/liking/737',
  siksinKimchi: 'https://issuefeed.dcinside.com/content/2200316'
};

const RESTAURANTS = {
  bossam: [
    {
      name: '은성보쌈', kind: 'individual', region: '서울', gu: '성동구', area: '금호동',
      address: '서울 성동구 독서당로 297-6 (금남시장)',
      evidence: ['블루리본 수록', '맛있는 녀석들·백반기행', '식신 보쌈 TOP5'],
      menus: [
        { name: '은성보쌈 (소·300g)', price: 38000, serves: 2 },
        { name: '삼겹보쌈 (소·300g)', price: 50000, serves: 2 },
        { name: '섞어보쌈 (소·300g)', price: 45000, serves: 2 },
        { name: '보쌈 정식', price: 19000, serves: 1 }
      ],
      point: '앞다리·삼겹·섞어로 부위를 골라 주문하는 구조. 300g 단위 가격이라 1인 원가·판가 계산의 기준점으로 쓰기 좋습니다. 김칫소에 밤·호두·잣과 생오징어를 넣어 김치单价을 올린 대신 고기 추가(100g 9,000원)로 객단가를 방어합니다.',
      src: 'https://www.siksinhot.com/P/252362', srcLabel: '식신'
    },
    {
      name: '각시보쌈 합정본점', kind: 'individual', region: '서울', gu: '마포구', area: '합정동',
      address: '서울 마포구 성지길 25 보광빌딩',
      evidence: ['당근 후기 4.9(24)', '뽈레 4.2', '합정 웨이팅 맛집'],
      menus: [
        { name: '각시보쌈 정식', price: 11000, serves: 1 },
        { name: '반반보쌈 (소)', price: 32000, serves: 2 },
        { name: '반반보쌈 (중)', price: 38000, serves: 3 },
        { name: '굴보쌈 (대)', price: 53000, serves: 4 }
      ],
      point: '1인 정식 11,000원(오후 5시 이전)으로 점심 회전을 만들고, 저녁엔 반반보쌈·굴보쌈으로 객단가를 올리는 이중 구조. 참치김치찌개가 기본으로 나와 정식 체감가를 높입니다.',
      src: 'https://www.siksinhot.com/P/373595', srcLabel: '식신·뽈레'
    },
    {
      name: '삼해집', kind: 'individual', region: '서울', gu: '종로구', area: '종로3가',
      address: '서울 종로구 수표로20길 16-15',
      evidence: ['식신 서울 보쌈 TOP5(2025)', '종로 보쌈골목'],
      menus: [
        { name: '고기보쌈 (대)', price: 42000, serves: 3 },
        { name: '굴보쌈 (대)', price: 42000, serves: 3 },
        { name: '마늘보쌈 (대)', price: 42000, serves: 3 }
      ],
      point: '메뉴별 대자 가격을 42,000원으로 통일해 주문을 단순화. 감자탕 서비스와 오픈주방으로 대기 불만을 낮추는 구성이 벤치마킹 포인트입니다.',
      src: SRC.siksinBossam, srcLabel: '식신'
    },
    {
      name: '만배아리랑보쌈 등촌본점', kind: 'chain', region: '서울', gu: '강서구', area: '등촌동',
      address: '서울 강서구 등촌로51길 17 1층',
      evidence: ['블루리본 서울 수록', '35년 2대째', '네이버 리뷰 다수'],
      menus: [
        { name: '김치보쌈 (소/중/대)', price: 41000, serves: 2 },
        { name: '배추보쌈 (소/중/대)', price: 42000, serves: 2 },
        { name: '생굴보쌈 (소/중/대)', price: 50000, serves: 2 }
      ],
      point: '가브리살만 사용해 부위 차별화. 해물바지락칼국수를 서비스로 내 2인 객단가 4만원대를 유지합니다. 소/중/대 3단 가격(41,000~52,000원).',
      src: 'https://after40.kr/manbae-arirang-bossam-deungchon/', srcLabel: '방문 후기(2026-08)'
    },
    {
      name: '훼미리손칼국수보쌈', kind: 'individual', region: '서울', gu: '성동구', area: '성수동1가',
      address: '서울 성동구 왕십리로 134',
      evidence: ['1988년 3대째', '서울 공식 관광정보 등재', '식신 3.7'],
      menus: [
        { name: '보쌈 정식', price: 15000, serves: 1 },
        { name: '보쌈 (중)', price: 38000, serves: 2 },
        { name: '보쌈 (대)', price: 45000, serves: 3 }
      ],
      point: '사골 손칼국수와 보쌈을 묶은 정식 15,000원이 핵심. 단품 보쌈(중 38,000원)과 정식의 가격 간격을 넓혀 점심·저녁 수요를 분리합니다.',
      src: 'https://www.siksinhot.com/P/370637', srcLabel: '식신'
    },
    {
      name: '박만배아리랑보쌈 성수점', kind: 'chain', region: '서울', gu: '성동구', area: '성수동',
      address: '서울 성동구 뚝섬로3길 13 1층',
      evidence: ['네이버 방문자 리뷰 220', '블로그 리뷰 214', '서울숲역 도보 9분'],
      menus: [
        { name: '김치보쌈', price: 43000, serves: 2 },
        { name: '배추보쌈', price: 44000, serves: 2 },
        { name: '보쌈 정식(평일 3시 이전)', price: 13000, serves: 1 }
      ],
      point: '성수·서울숲 상권에서 13,000원 평일 점심 정식으로 유입을 만들고, 저녁엔 43,000~44,000원 보쌈과 룸 단체로 전환. 상권별 가격 설계 사례.',
      src: 'https://eatrank.co.kr/매장/박만배아리랑보쌈-성수점', srcLabel: '네이버플레이스(2026-10-24)'
    },
    {
      name: '청담보쌈', kind: 'individual', region: '서울', gu: '강남구', area: '논현동',
      address: '서울 강남구 선릉로 649 1층',
      evidence: ['다이닝코드 4.8', '강남구청역 3번 출구'],
      menus: [
        { name: '청담보쌈 (소·2인)', price: 40000, serves: 2 },
        { name: '청담보쌈 (중·3인)', price: 50000, serves: 3 },
        { name: '청담보쌈 (대·4인)', price: 60000, serves: 4 },
        { name: '보쌈 정식', price: 14000, serves: 1 }
      ],
      point: '사이즈를 인원(2·3·4인)으로 표기해 주문 실수를 줄였습니다. 소 40,000원·대 60,000원으로 인원이 늘수록 1인당 가격이 낮아지는 구조.',
      src: 'https://www.diningcode.com/profile.php?rid=K6oAzU1pOyVg', srcLabel: '다이닝코드'
    },
    {
      name: '유장원보쌈', kind: 'individual', region: '서울', gu: '강남구', area: '논현동',
      address: '서울 강남구 논현동 129-4',
      evidence: ['식신 서울 보쌈 BEST5(2026-10)', '학동역 인근'],
      menus: [
        { name: '보쌈', price: 42000, serves: 2 },
        { name: '홍어삼합보쌈', price: 57000, serves: 2 },
        { name: '쭈꾸미보쌈', price: 49000, serves: 2 }
      ],
      point: '홍어·쭈꾸미·굴을 얹어 기본 보쌈(42,000원)에서 57,000원까지 객단가를 확장. 강남 점심 보쌈정식도 함께 운영합니다.',
      src: SRC.siksinBossam2026, srcLabel: '식신(2026-10)'
    },
    {
      name: '보쌈마을 본점', kind: 'individual', region: '서울', gu: '강남구', area: '대치동',
      address: '서울 강남구 테헤란로104길 11 2층',
      evidence: ['식신 등록', '삼성역 회식 수요'],
      menus: [
        { name: '보쌈 (소)', price: 41000, serves: 2 },
        { name: '보쌈 (중)', price: 50000, serves: 3 },
        { name: '보쌈 정식', price: 12000, serves: 1 },
        { name: '족발+보쌈 세트 (대)', price: 84000, serves: 4 }
      ],
      point: '족발·보쌈 세트(84,000원)와 큰 룸으로 회식 수요를 잡는 구조. 점심 보쌈정식 12,000원으로 낮 시간 매출을 보완합니다.',
      src: 'https://www.siksinhot.com/P/419673', srcLabel: '식신'
    },
    {
      name: '전봇대', kind: 'individual', region: '서울', gu: '강남구', area: '역삼동',
      address: '서울 강남구 논현로98길 12',
      evidence: ['다이닝코드 4.3', '역삼 노포·분식집 감성'],
      menus: [
        { name: '보쌈 (중)', price: 37500, serves: 2 },
        { name: '보쌈 (대)', price: 45500, serves: 3 },
        { name: '보쌈 정식', price: 16500, serves: 1 },
        { name: '홍어삼합', price: 40500, serves: 2 }
      ],
      point: '분식집 컨셉에 홍어삼합·생굴을 얹어 술 수요를 흡수. 보쌈정식 16,500원으로 점심 객단가를 높게 유지합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=s5njXPyr2RmG', srcLabel: '다이닝코드'
    },
    {
      name: '이조보쌈', kind: 'individual', region: '서울', gu: '영등포구', area: '당산동',
      address: '서울 영등포구 당산로 244',
      evidence: ['식신 서울 보쌈 TOP5(2025)', '당산역'],
      menus: [
        { name: '보쌈 (중)', price: 33000, serves: 2 },
        { name: '오징어보쌈 (중)', price: 36000, serves: 2 },
        { name: '보쌈 정식', price: 12000, serves: 1 }
      ],
      point: '오징어보쌈(36,000원)이라는 이색 메뉴로 차별화. 2인당 청국장 1뚝배기를 기본 제공해 체감 가치를 높입니다.',
      src: SRC.siksinBossam, srcLabel: '식신'
    },
    {
      name: '옥천보쌈(옥주막)', kind: 'individual', region: '서울', gu: '마포구', area: '대흥동',
      address: '서울 마포구 백범로24길 1-10',
      evidence: ['블루리본 수록', '다이닝코드 4.4', '경의선숲길'],
      menus: [
        { name: '돌 한돈가브리 마늘보쌈', price: 52000, serves: 2 },
        { name: '가브리버섯전골', price: 38000, serves: 2 }
      ],
      point: '가브리살+돌판+마늘소스로 52,000원 프리미엄 포지션. 백김치·무김치·부추김치 3종을 내어 반찬 원가를 김치 구성으로 차별화합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=DWERtnHnUNDJ', srcLabel: '다이닝코드'
    },
    {
      name: '개성집', kind: 'individual', region: '서울', gu: '양천구', area: '목동',
      address: '서울 양천구 목동중앙서로 48',
      evidence: ['식신 서울 보쌈 BEST5(2026-10)', '2대째 운영'],
      menus: [
        { name: '보쌈 (소)', price: 36000, serves: 2 },
        { name: '보쌈 (대)', price: 42000, serves: 3 },
        { name: '빈대떡 (소)', price: 12000, serves: 2 }
      ],
      point: '10년간 가격을 유지한 가성비 포지션. 익은 김치와 겉절이를 함께 내는 반찬 구성이 재방문 포인트입니다.',
      src: SRC.siksinBossam2026, srcLabel: '식신(2026-10)'
    },
    {
      name: '한돈보쌈', kind: 'individual', region: '서울', gu: '구로구', area: '구로동',
      address: '서울 구로구 새말로 32',
      evidence: ['식신 서울 보쌈 BEST5(2026-10)', '구로역 1번 출구'],
      menus: [
        { name: '한돈보쌈 (소)', price: 29000, serves: 2 },
        { name: '굴보쌈 (소)', price: 39000, serves: 2 },
        { name: '오징어보쌈 (소)', price: 39000, serves: 2 }
      ],
      point: '한돈보쌈 소 29,000원으로 가격 장벽을 낮추고, 겨울 굴보쌈(39,000원)로 시즌 객단가를 올립니다. 떡만두국 서비스.',
      src: SRC.siksinBossam2026, srcLabel: '식신(2026-10)'
    },
    {
      name: '함흥보쌈', kind: 'individual', region: '부산', gu: '영도구', area: '남항동',
      address: '부산 영도구 남항로 42',
      evidence: ['백년가게', '모범음식점', '50년 이상 전통'],
      menus: [
        { name: '보쌈 정식(2인 이상)', price: 11000, serves: 1 },
        { name: '비빔냉면', price: 11000, serves: 1 },
        { name: '갈비탕', price: 11000, serves: 1 }
      ],
      point: '보쌈+냉면을 1인 11,000원에 묶은 지방 노포형. 단품보다 정식·세트 중심으로 회전과 객단가를 동시에 잡습니다.',
      src: 'https://realkoreaneats.com/food/jokbal-bossam', srcLabel: '공공데이터 기반 정리'
    },
    {
      name: '물레방아', kind: 'individual', region: '인천', gu: '동구', area: '화수동',
      address: '인천 동구 화수로 80-1',
      evidence: ['인천투데이 보쌈 BEST3', '한치보쌈 전문'],
      menus: [
        { name: '한치보쌈 (중)', price: 40000, serves: 2 },
        { name: '한치보쌈 (대)', price: 50000, serves: 3 },
        { name: '한치무침', price: 40000, serves: 2 }
      ],
      point: '한치를 얹은 지역 특화 보쌈. 중 40,000원·대 50,000원으로 인원별 가격 계단을 단순하게 운영합니다.',
      src: 'https://www.incheontoday.com/news/articleView.html?idxno=214331', srcLabel: '인천투데이'
    },
    {
      name: '칡산에', kind: 'individual', region: '강원', gu: '원주시', area: '금불',
      address: '강원 원주시 금불4길 25-5',
      evidence: ['27년 전통', '공공데이터 업무추진비 검증'],
      menus: [
        { name: '문어보쌈 (2인)', price: 45000, serves: 2 },
        { name: '문어보쌈 (3인)', price: 59000, serves: 3 },
        { name: '문어보쌈 (4인)', price: 78000, serves: 4 }
      ],
      point: '문어보쌈을 인원별로만 판매(2인 45,000 → 4인 78,000원). 한옥 인테리어와 고체연료 화로로 지방 관광 수요를 붙잡습니다.',
      src: 'https://realkoreaneats.com/food/jokbal-bossam', srcLabel: '공공데이터 기반 정리'
    }
  ],

  gamjatang: [
    {
      name: '본가감자탕', kind: 'individual', region: '서울', gu: '중랑구', area: '상봉동',
      address: '서울 중랑구 봉우재로33길 40 1층',
      evidence: ['KBS 생생정보(2026-10-28)', '2001년~', '순살감자탕 원조'],
      menus: [
        { name: '순살감자탕 (소)', price: 36000, serves: 2 },
        { name: '순살감자탕 (중)', price: 42000, serves: 3 },
        { name: '순살감자탕 (대)', price: 48000, serves: 4 },
        { name: '목뼈감자탕 (소)', price: 33000, serves: 2 }
      ],
      point: '목뼈를 주문 즉시 직접 발라 순살 98%로 제공. 같은 소 사이즈에서 목뼈 33,000원 vs 순살 36,000원으로 3,000원 프리미엄을 받습니다. 순살 추가 200g 11,000원.',
      src: 'https://www.diningcode.com/profile.php?rid=kDEpmc0x3TN6', srcLabel: '다이닝코드·생생정보'
    },
    {
      name: '일미집', kind: 'individual', region: '서울', gu: '용산구', area: '후암동',
      address: '서울 용산구 후암로 1-1',
      evidence: ['블루리본·레드리본', '수요미식회·맛있는 녀석들', '60년 노포'],
      menus: [
        { name: '감자탕 (소)', price: 23000, serves: 2 },
        { name: '감자탕 (중)', price: 31000, serves: 3 },
        { name: '감자탕 (대)', price: 39000, serves: 4 },
        { name: '감자탕 백반', price: 10000, serves: 1 }
      ],
      point: '평일 점심 감자탕 백반 10,000원으로 1인 수요를 잡고, 저녁엔 소 23,000원부터 시작하는 낮은 진입가. 뼈 추가 14,000원으로 객단가를 올립니다.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '소문난성수감자탕', kind: 'individual', region: '서울', gu: '성동구', area: '성수동',
      address: '서울 성동구 성수동 (성수역 인근)',
      evidence: ['식신 인기 1위권', '성수 대표 감자탕'],
      menus: [
        { name: '감자탕 (소)', price: 32000, serves: 2 },
        { name: '감자탕 (중)', price: 37000, serves: 3 },
        { name: '감자탕 (대)', price: 49000, serves: 4 },
        { name: '감자국 식사', price: 12000, serves: 1 }
      ],
      point: '옛날식 뼈 감자탕을 유지하면서 감자국 식사 12,000원·포장 1인 15,000원으로 배달·포장 수요를 함께 잡습니다.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '태조감자국', kind: 'individual', region: '서울', gu: '강북구', area: '돈암동',
      address: '서울 강북구 돈암동 일대',
      evidence: ['3대째', '식신 인기 27,000+'],
      menus: [
        { name: '전통 감자탕 (좋~다)', price: 25000, serves: 2 },
        { name: '묵은지 감자탕 (좋~다)', price: 27000, serves: 2 },
        { name: '뼈찜 (좋~다)', price: 29000, serves: 2 }
      ],
      point: '사이즈 이름을 좋~다 / 최고다 / 무진장으로 바꿔 주문을 재미있게 만들고, 전통 25,000원·묵은지 27,000원·시래기 27,000원으로 변형 메뉴 프리미엄을 2,000원만 둡니다.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '방아다리감자국', kind: 'individual', region: '서울', gu: '종로구', area: '종로',
      address: '서울 종로구 방아다리 일대',
      evidence: ['식신 등록', '감자국 전문'],
      menus: [
        { name: '감자국', price: 10000, serves: 1 }
      ],
      point: '감자국 단일 메뉴 10,000원. 메뉴를 하나로 좁혀 조리 동선과 재고를 최소화한 1인 식사 모델.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '닭한마리감자탕', kind: 'individual', region: '서울', gu: '강남구', area: '신사동',
      address: '서울 강남구 신사역 인근',
      evidence: ['식신 등록', '신사역'],
      menus: [
        { name: '감자탕 (2인)', price: 34000, serves: 2 },
        { name: '닭한마리 (2인)', price: 30000, serves: 2 },
        { name: '뼈해장국', price: 11000, serves: 1 }
      ],
      point: '감자탕과 닭한마리를 함께 운영해 여름·겨울 수요를 분산. 2인 34,000원으로 강남에서 낮은 진입가를 유지합니다.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '주은감자탕', kind: 'individual', region: '서울', gu: '송파구', area: '잠실',
      address: '서울 송파구 잠실·석촌호수 인근',
      evidence: ['식신 등록', '가마솥 2회 삶기'],
      menus: [
        { name: '감자탕 (소)', price: 33000, serves: 2 },
        { name: '감자탕 (중)', price: 45000, serves: 3 },
        { name: '감자탕 (대)', price: 55000, serves: 4 },
        { name: '뼈사리', price: 18000, serves: 2 }
      ],
      point: '중·대 사이즈 가격을 높게 잡아(중 45,000·대 55,000원) 단체 객단가를 끌어올림. 뼈사리 18,000원이 추가 매출의 핵심.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '광화문뚝감', kind: 'individual', region: '서울', gu: '종로구', area: '광화문',
      address: '서울 종로구 광화문 일대',
      evidence: ['식신 등록', '직장인 점심'],
      menus: [
        { name: '감자탕 (소)', price: 32000, serves: 2 },
        { name: '뚝감(뚝배기 감자탕)', price: 12000, serves: 1 },
        { name: '김치찌개', price: 11000, serves: 1 }
      ],
      point: '1인 뚝배기 감자탕 12,000원으로 오피스 점심을 장악하고, 저녁엔 소 32,000원 전골로 전환. 점심·저녁 메뉴 이원화 사례.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '다다감자탕', kind: 'individual', region: '서울', gu: '강동구', area: '천호동',
      address: '서울 강동구 천중로51길 77 1층',
      evidence: ['다이닝코드 5.0', '셀프바 운영'],
      menus: [
        { name: '순살 해장국', price: 12000, serves: 1 },
        { name: '우거지 감자탕 (소)', price: 38000, serves: 2 },
        { name: '곤드레 감자탕 (소)', price: 40000, serves: 2 }
      ],
      point: '곤드레·고구마순·무청시래기 등 나물 변형으로 40,000~52,000원까지 올림. 순살 해장국 12,000원으로 1인 수요도 확보.',
      src: 'https://www.diningcode.com/profile.php?rid=Xqce36vsX6zJ', srcLabel: '다이닝코드'
    },
    {
      name: '서울감자탕', kind: 'individual', region: '경기', gu: '성남시 분당구', area: '서현',
      address: '경기 성남시 분당구 서현·율동공원 인근',
      evidence: ['식신 등록', '주차 가능'],
      menus: [
        { name: '감자탕 (소)', price: 30000, serves: 2 },
        { name: '묵은지 감자탕 (소)', price: 33000, serves: 2 },
        { name: '뼈해장국', price: 11000, serves: 1 }
      ],
      point: '묵은지 감자탕을 기본보다 3,000원 높게 설정해 김치 숙성 원가를 회수. 뼈해장국 11,000원으로 아침·점심을 보완합니다.',
      src: SRC.siksinGamja, srcLabel: '식신'
    },
    {
      name: '인생감자탕 수원인계점', kind: 'individual', region: '경기', gu: '수원시 팔달구', area: '인계동',
      address: '경기 수원시 팔달구 인계로94번길 39-22 1층',
      evidence: ['다이닝코드 4.7', '24시간 운영'],
      menus: [
        { name: '우거지 감자탕 (소)', price: 38000, serves: 2 },
        { name: '순살 묵은지 해장국', price: 13000, serves: 1 },
        { name: '인생 파김치 감자탕 (대)', price: 56000, serves: 4 }
      ],
      point: '파김치·갓김치·묵은지 등 김치 축을 여러 개로 나눠 재방문 이유를 만듦. 순살 해장국 13,000원으로 24시간 1인 수요를 받습니다.',
      src: 'https://www.diningcode.com/profile.php?rid=opKrT4AJViYA', srcLabel: '다이닝코드'
    },
    {
      name: '이유있는감자탕 만촌점', kind: 'individual', region: '대구', gu: '수성구', area: '만촌동',
      address: '대구 수성구 만촌동 일대',
      evidence: ['다이닝코드 4.5', '하얀감자탕'],
      menus: [
        { name: '이유있는 감자탕 (소)', price: 32000, serves: 2 },
        { name: '묵은지 감자탕 (소)', price: 35000, serves: 2 },
        { name: '순살 해장국', price: 11000, serves: 1 }
      ],
      point: '고추장을 뺀 하얀감자탕으로 차별화. 순살 해장국 11,000원(순살 150g 명시)으로 중량을 투명하게 표기합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=n2PI5q7nQ50K', srcLabel: '다이닝코드'
    },
    {
      name: '진사골감자탕 울산달동점', kind: 'individual', region: '울산', gu: '남구', area: '달동',
      address: '울산 남구 신정로 31 1층',
      evidence: ['다이닝코드 4.5', '24시간'],
      menus: [
        { name: '사골 감자탕 (소)', price: 32000, serves: 2 },
        { name: '순살 해장국 SET', price: 16000, serves: 1 },
        { name: '묵은지 감자탕 (소)', price: 36000, serves: 2 }
      ],
      point: '사골 베이스와 묵은지 라인을 분리. 순살 해장국 SET 16,000원(군만두 3개 포함)으로 세트 구성을 단순화했습니다.',
      src: 'https://www.diningcode.com/profile.php?rid=AliHu80pPPtB', srcLabel: '다이닝코드'
    },
    {
      name: '청년감자탕 양주점', kind: 'individual', region: '경기', gu: '양주시', area: '옥정동',
      address: '경기 양주시 옥정동로7다길 108 101호',
      evidence: ['다이닝코드 5.0', '08:30~05:00'],
      menus: [
        { name: '묵은지 감자탕 (소)', price: 35000, serves: 2 },
        { name: '국내산 묵은지 순살 해장국', price: 12000, serves: 1 },
        { name: '청년감자탕 (소)', price: 32000, serves: 2 }
      ],
      point: '묵은지·순살을 전면에 세운 가격표(소 32,000/35,000원). 해장국 12,000원으로 새벽 수요까지 확보합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=voUfK8XlLr9Q', srcLabel: '다이닝코드'
    }
  ],

  jeyuk: [
    {
      name: '산호', kind: 'individual', region: '서울', gu: '강남구', area: '신사동',
      address: '서울 강남구 논현로175길 111',
      evidence: ['블루리본 12년 연속', '수요미식회', '가로수길'],
      menus: [
        { name: '제육볶음 (점심 한정)', price: 9000, serves: 1 }
      ],
      point: '한식 비스트로가 점심에만 9,000원 제육을 내 점심 유입을 만들고, 저녁엔 주류·안주로 객단가를 올리는 구조. 반찬 퀄리티로 가격 저항을 낮춥니다.',
      src: 'https://www.diningcode.com/profile.php?rid=EOKFnO5pvk8H', srcLabel: '다이닝코드'
    },
    {
      name: '굴다리식당', kind: 'individual', region: '서울', gu: '마포구', area: '공덕동',
      address: '서울 마포구 새창로 8-1',
      evidence: ['30년 노포', '여러 매체 소개'],
      menus: [
        { name: '제육볶음', price: 12000, serves: 1 },
        { name: '김치찌개', price: 9000, serves: 1 }
      ],
      point: '얇게 썬 고기 대신 숭덩숭덩 썬 고기로 차별화. 김치찌개 9,000원·제육 12,000원의 단순한 가격표와 두툼한 계란말이 반찬이 핵심.',
      src: SRC.siksinKimchi, srcLabel: '식신(2026-03)'
    },
    {
      name: '성일정육식당', kind: 'individual', region: '서울', gu: '성동구', area: '성수동',
      address: '서울 성동구 아차산로3길 9',
      evidence: ['청계천 40여년', '식신 김치찌개 BEST5(2026-03)'],
      menus: [
        { name: '철판제육', price: 8000, serves: 1 },
        { name: '김치찌개', price: 8000, serves: 1 }
      ],
      point: '정육식당 모델 — 고기를 500g 단위로 팔고 식사 메뉴는 8,000원. 원료를 직접 들여와 식사 가격을 낮추고 고기 판매로 마진을 냅니다.',
      src: SRC.siksinKimchi, srcLabel: '식신(2026-03)'
    },
    {
      name: '도마 중림동점', kind: 'individual', region: '서울', gu: '중구', area: '중림동',
      address: '서울 중구 중림로 31 이화빌딩',
      evidence: ['다이닝코드 4.3', '마약된장찌개'],
      menus: [
        { name: '제육볶음 정식', price: 14000, serves: 1 },
        { name: '갈비 솥밥 정식', price: 16000, serves: 1 }
      ],
      point: '정식에 마약된장찌개를 포함하고 솥밥 선택 시 2,000원 추가. 제육은 평일만 판매해 재료 회전을 관리합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=DfjkcdcmvUXE', srcLabel: '다이닝코드'
    },
    {
      name: '일이삼식당', kind: 'individual', region: '서울', gu: '동작구', area: '흑석동',
      address: '서울 동작구 흑석로13마길 65-3 1층',
      evidence: ['중앙대 앞', '2026-07 방문 후기'],
      menus: [
        { name: '제육볶음 정식', price: 9000, serves: 1 },
        { name: '김치제육볶음 정식', price: 9000, serves: 1 }
      ],
      point: '제육·김치제육·닭볶음·쭈꾸미를 1인 9,000원에 통일하고 섞어 주문을 허용. 현금 결제 시 볶음밥 서비스로 재방문을 유도합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=PvEBmjlnp2FC', srcLabel: '다이닝코드'
    },
    {
      name: '소녀방앗간 서울숲시작점', kind: 'individual', region: '서울', gu: '성동구', area: '성수동1가',
      address: '서울 성동구 왕십리로5길 9-16 1층',
      evidence: ['식신 등록', '서울숲·저염 건강식'],
      menus: [
        { name: '고춧가루 제육볶음', price: 13800, serves: 1 },
        { name: '산나물밥', price: 9800, serves: 1 },
        { name: '산나물밥+제육볶음', price: 13800, serves: 1 }
      ],
      point: '국산 고춧가루·저염 컨셉으로 13,800원을 받는 건강식 포지션. 산나물밥(9,800원)과 묶어 채식·육식 수요를 함께 받습니다.',
      src: 'https://www.diningcode.com/profile.php?rid=mMyeOMLzOOAK', srcLabel: '다이닝코드'
    },
    {
      name: '오빠네골목식당', kind: 'individual', region: '부산', gu: '중구', area: '중앙동',
      address: '부산 중구 충장대로5번길 32',
      evidence: ['다이닝코드 4.7', '점심 밥 무한리필'],
      menus: [
        { name: '제육볶음', price: 9000, serves: 1 },
        { name: '김치찜', price: 9000, serves: 1 },
        { name: '계란말이', price: 7000, serves: 2 }
      ],
      point: '제육·김치찜을 9,000원으로 통일하고 점심 공기밥 무한리필. 불맛 제육과 두툼한 계란말이(7,000원)로 사이드 매출을 만듭니다.',
      src: 'https://www.diningcode.com/profile.php?rid=SI5aXklfLqap', srcLabel: '다이닝코드'
    },
    {
      name: '밥이보약 65', kind: 'individual', region: '부산', gu: '부산진구', area: '전포동',
      address: '부산 부산진구 서전로38번길 65',
      evidence: ['다이닝코드 4.7', '밥·반찬 무한리필'],
      menus: [
        { name: '제육볶음 정식', price: 11000, serves: 1 },
        { name: '고등어구이', price: 12000, serves: 1 }
      ],
      point: '11,000원 정식에 밥·반찬 무한리필을 얹어 가성비를 강조. 반찬 6종을 매일 바꿔 재방문을 만듭니다.',
      src: 'https://www.diningcode.com/profile.php?rid=3JYLEZKZ7bl'.replace('KZ7bl', 'KH7bl'), srcLabel: '다이닝코드'
    },
    {
      name: '한뚝배기', kind: 'individual', region: '부산', gu: '부산진구', area: '서면',
      address: '부산 부산진구 중앙대로692번길 45-4',
      evidence: ['서면 24시간', '다이닝코드 4.0'],
      menus: [
        { name: '제육볶음과 된장찌개 정식', price: 12000, serves: 1 },
        { name: '제육볶음', price: 11000, serves: 1 },
        { name: '돼지김치찌개', price: 9000, serves: 1 }
      ],
      point: '24시간 운영으로 심야 수요를 흡수. 뚝배기 제육 11,000원·정식 12,000원으로 1,000원 차이의 세트 설계.',
      src: 'https://www.diningcode.com/profile.php?rid=1cccyNqclXWm', srcLabel: '다이닝코드'
    },
    {
      name: '제육천하', kind: 'individual', region: '부산', gu: '수영구', area: '수영동',
      address: '부산 수영구 연수로392번길 72',
      evidence: ['2004년~', '고기 중량 표기'],
      menus: [
        { name: '듬뿍 제육볶음 (2인·650g)', price: 19500, serves: 2 },
        { name: '1인 제육 실속', price: 14000, serves: 1 },
        { name: '듬뿍 제육볶음 (3인·1kg)', price: 28500, serves: 3 }
      ],
      point: '고기 중량(650g/1kg)과 밥 개수를 가격표에 명시. 1인 실속 14,000원, 2인 19,500원으로 인원별 원가를 투명하게 보여줍니다.',
      src: 'https://www.diningcode.com/profile.php?rid=lJfCJK7RvnPe', srcLabel: '다이닝코드'
    },
    {
      name: '산해진미', kind: 'individual', region: '부산', gu: '연제구', area: '거제동',
      address: '부산 연제구 법원남로16번길 24 남도빌딩 201호',
      evidence: ['다이닝코드 5.0', '1인 정식 다품목'],
      menus: [
        { name: '제육볶음', price: 10000, serves: 1 },
        { name: '보쌈 정식', price: 14000, serves: 1 }
      ],
      point: '제육·보쌈·꼬막을 모두 1인 주문 가능하게 해 법원·오피스 점심을 공략. 반찬 6종 리필로 만족도를 높입니다.',
      src: 'https://www.diningcode.com/profile.php?rid=kJIEESQ93O8i', srcLabel: '다이닝코드'
    },
    {
      name: '주도락 전포점', kind: 'individual', region: '부산', gu: '부산진구', area: '전포동',
      address: '부산 부산진구 전포대로210번길 23 1층',
      evidence: ['다이닝코드 4.4', '점심·저녁 가격 이원화'],
      menus: [
        { name: '제육볶음 (점심)', price: 11500, serves: 1 },
        { name: '제육볶음 (저녁)', price: 20000, serves: 1 }
      ],
      point: '같은 제육을 점심 11,500원·저녁 20,000원으로 이원화. 저녁엔 주류·안주 구성으로 객단가를 크게 올리는 전포 상권 모델.',
      src: 'https://www.diningcode.com/profile.php?rid=wt9ZJWUhGe4l', srcLabel: '다이닝코드'
    },
    {
      name: '김근고령식육식당', kind: 'individual', region: '대구', gu: '수성구', area: '수성동',
      address: '대구 수성구 명덕로 452',
      evidence: ['수성시장역 도보 5분', '2026 후기'],
      menus: [
        { name: '제육볶음 정식(1인)', price: 9000, serves: 1 },
        { name: '돼지찌개', price: 7000, serves: 1 }
      ],
      point: '정육식당이 제육정식 9,000원·돼지찌개 7,000원으로 식사 수요를 받고, 100g 단위 고기 판매로 저녁 매출을 만듭니다.',
      src: 'https://www.diningcode.com/profile.php?rid=cXENvuurI3lN', srcLabel: '다이닝코드'
    },
    {
      name: '날마다좋은날', kind: 'individual', region: '대구', gu: '동구', area: '입석동',
      address: '대구 동구 아양로 327-1',
      evidence: ['다이닝코드 5.0', '1인 제육정식 8,000원'],
      menus: [
        { name: '제육 정식', price: 8000, serves: 1 },
        { name: '김치찌개 정식', price: 7000, serves: 1 }
      ],
      point: '8,000원 제육정식에 반찬 7종·국·쌈을 붙여 압도적 가성비. 1인 주문을 허용해 인근 직장인 점심을 독점합니다.',
      src: 'https://www.diningcode.com/profile.php?rid=Hr3Wmwdpzywm', srcLabel: '다이닝코드'
    },
    {
      name: '동아리분식', kind: 'individual', region: '대구', gu: '북구', area: '대현동',
      address: '대구 북구 대현로19길 31',
      evidence: ['경북대 정문', '7,000원 균일가'],
      menus: [
        { name: '제육볶음', price: 7000, serves: 1 },
        { name: '삼겹구이', price: 7000, serves: 1 }
      ],
      point: '제육·삼겹·찌개를 7,000원 균일가로 운영하는 대학가 모델. 메뉴 수를 줄이고 회전으로 수익을 내는 구조.',
      src: 'https://www.diningcode.com/profile.php?rid=jLNczqyZ4MeM', srcLabel: '다이닝코드'
    }
  ],

  kimchijjigae: [
    {
      name: '한옥집 김치찜 서대문본점', kind: 'individual', region: '서울', gu: '서대문구', area: '냉천동',
      address: '서울 서대문구 통일로9길 12 1층',
      evidence: ['블루리본 4년 연속', '23년 전통', '방송 다수'],
      menus: [
        { name: '6개월 숙성 묵은지 김치찜', price: 11500, serves: 1 },
        { name: '김치찌개', price: 11500, serves: 1 },
        { name: '한옥집 도시락', price: 15000, serves: 1 }
      ],
      point: '김치찜·김치찌개를 같은 11,500원으로 묶고 공기밥 무한리필. 김치 5kg 49,000원 소매까지 붙여 브랜드 자산을 판매합니다.',
      src: 'https://www.siksinhot.com/P/255225', srcLabel: '식신'
    },
    {
      name: '김북순큰남비집 신사본점', kind: 'individual', region: '서울', gu: '강남구', area: '신사동',
      address: '서울 강남구 압구정로2길 15 신사아이빌',
      evidence: ['신사 대표 김치찌개', 'tvN 식스센스'],
      menus: [
        { name: '돼지고기 김치찌개', price: 11000, serves: 1 },
        { name: '참치 김치찌개', price: 11000, serves: 1 },
        { name: '계란말이', price: 9000, serves: 2 }
      ],
      point: '고랭지 김치+사골 육수를 양은냄비에 내는 단일 콘셉트. 찌개 11,000원·계란말이 9,000원으로 1인 객단가 15,000원 안팎을 만듭니다.',
      src: 'https://www.diningcode.com/profile.php?rid=e0kSYSDhlMWx', srcLabel: '다이닝코드'
    },
    {
      name: '성일정육식당', kind: 'individual', region: '서울', gu: '성동구', area: '성수동',
      address: '서울 성동구 아차산로3길 9',
      evidence: ['청계천 40여년', '정육식당'],
      menus: [
        { name: '김치찌개', price: 8000, serves: 1 },
        { name: '철판제육', price: 8000, serves: 1 }
      ],
      point: '돼지 반·김치 반을 넣은 꾸덕한 김치찌개 8,000원. 정육 판매와 식사 메뉴를 결합해 원가를 낮춥니다.',
      src: SRC.siksinKimchi, srcLabel: '식신(2026-03)'
    },
    {
      name: '은주정', kind: 'individual', region: '서울', gu: '중구', area: '을지로',
      address: '서울 중구 창경궁로8길 32',
      evidence: ['1985년~', '식신 김치찌개 BEST5(2026-03)'],
      menus: [
        { name: '쌈싸먹는 김치찌개 (점심)', price: 13000, serves: 1 },
        { name: '삼겹살+김치찌개 (저녁)', price: 19000, serves: 1 }
      ],
      point: '김치찌개에 쌈채소를 붙여 13,000원, 저녁엔 삼겹살을 더해 19,000원. 같은 메뉴로 점심·저녁 가격을 올리는 구성.',
      src: SRC.siksinKimchi, srcLabel: '식신(2026-03)'
    },
    {
      name: '굴다리식당', kind: 'individual', region: '서울', gu: '마포구', area: '공덕동',
      address: '서울 마포구 새창로 8-1',
      evidence: ['30년 전통', '매체 다수'],
      menus: [
        { name: '김치찌개', price: 9000, serves: 1 },
        { name: '제육볶음', price: 12000, serves: 1 }
      ],
      point: '사골 베이스에 생고기를 넣은 김치찌개 9,000원. 스테인리스 그릇과 두툼한 계란말이로 9,000원 이상의 체감 가치를 만듭니다.',
      src: SRC.siksinKimchi, srcLabel: '식신(2026-03)'
    },
    {
      name: '앵춘', kind: 'individual', region: '서울', gu: '마포구', area: '상수동',
      address: '서울 마포구 독막로 81 1층',
      evidence: ['2026-10 블로그 26건 분석', '상수역 1번 출구'],
      menus: [
        { name: '1인 김치찌개+밥', price: 9500, serves: 1 },
        { name: '양푼이 김치찌개 (중)', price: 21000, serves: 2 },
        { name: '제육 계란말이', price: 14900, serves: 2 }
      ],
      point: '1인 9,500원이지만 양이 2인분 수준이라는 입소문. 낮엔 식사, 밤엔 술집으로 전환되는 상수 상권 모델.',
      src: 'https://gilpost.com/ko/서울/상수동/맛집/앵춘/', srcLabel: '길포스트(2026-10)'
    },
    {
      name: '고양진김치찌개 당산직영점', kind: 'individual', region: '서울', gu: '영등포구', area: '당산동',
      address: '서울 영등포구 당산로49길 27 1·2층',
      evidence: ['다이닝코드 등록', '묵은지 5종'],
      menus: [
        { name: '생고기 묵은지 김치찌개', price: 11000, serves: 1 },
        { name: '참치 묵은지 김치찌개', price: 12000, serves: 1 },
        { name: '김치 묵은지 짜글이', price: 14000, serves: 2 }
      ],
      point: '생고기·참치·꽁치·부대·짜글이로 묵은지 변형을 5종 운영. 기본 11,000원에서 1,000~2,000원씩 올려 선택 폭과 객단가를 함께 만듭니다.',
      src: 'https://www.diningcode.com/profile.php?rid=juKfKwZ710a9', srcLabel: '다이닝코드'
    },
    {
      name: '양푼이돈사랑', kind: 'individual', region: '경기', gu: '성남시 중원구', area: '모란동',
      address: '경기 성남시 중원구 성남대로1140번길 7',
      evidence: ['맛있는 녀석들 279회', '모란역 3번 출구 98m'],
      menus: [
        { name: '김치찌개 (소·2인)', price: 20000, serves: 2 },
        { name: '김치찌개 (중·3인)', price: 28000, serves: 3 },
        { name: '김치찌개 (대·4인)', price: 36000, serves: 4 },
        { name: '묵은지 김치찜', price: 13000, serves: 1 }
      ],
      point: '통김치와 통돼지고기를 양푼에 내는 한 가지 메뉴 집중형. 소 20,000원·대 36,000원으로 인원이 늘수록 1인당 가격이 낮아집니다.',
      src: 'https://www.diningcode.com/profile.php?rid=4VwB0zI7m9UN', srcLabel: '다이닝코드'
    },
    {
      name: '군봉묵은지김치찜', kind: 'individual', region: '인천', gu: '연수구', area: '옥련동',
      address: '인천 연수구 비류대로150번길 13 지상1층',
      evidence: ['백종원 3대천왕', '백반기행', '다이닝코드 4.5'],
      menus: [
        { name: '국내산 묵은지 김치찜', price: 13000, serves: 1 },
        { name: '묵은지 등갈비찜', price: 14000, serves: 1 },
        { name: '묵은지 모듬찜', price: 15000, serves: 1 }
      ],
      point: '2년 숙성 국내산 묵은지를 고춧가루 없이 맑게 끓이는 차별화. 13,000원 기본에서 모듬찜 15,000원까지 1,000원 단위로 올립니다.',
      src: 'https://www.diningcode.com/profile.php?rid=ZManosZQmOth', srcLabel: '다이닝코드'
    },
    {
      name: '나들목', kind: 'individual', region: '부산', gu: '남구', area: '대연동',
      address: '부산 남구 유엔로157번길 48',
      evidence: ['블루리본 2개', '대연동 현지인 맛집'],
      menus: [
        { name: '묵은지 김치찜 (2인)', price: 28000, serves: 2 },
        { name: '김치전골', price: 30000, serves: 2 }
      ],
      point: '묵은지 김치찜 2인 28,000원에 밥 1.6인분·밑반찬을 푸짐하게. 블루리본 2개로 지역 프리미엄을 형성한 사례.',
      src: 'https://m.blog.naver.com/seulda__/224126306569', srcLabel: '방문 후기(2025-12)'
    }
  ],

  spinach: [
    {
      name: '산촌', kind: 'individual', region: '서울', gu: '종로구', area: '인사동',
      address: '서울 종로구 인사동길 30-13',
      evidence: ['서울미식 100선', '사찰음식(정산 스님)', '나물 7종 리필'],
      menus: [
        { name: '산촌 정식', price: 29000, serves: 1 },
        { name: '산촌 비빔밥', price: 18000, serves: 1 }
      ],
      point: '산채 모둠나물 7종(시금치·고사리·도라지 등)을 중심으로 29,000원 코스. 나물 리필(잡채 제외)로 채소 원가를 서비스 가치로 전환합니다.',
      src: 'https://tasteofseoul.visitseoul.net/restaurants/view?txt_search=&wm_id=754', srcLabel: '서울미식 100선'
    },
    {
      name: '발우공양', kind: 'individual', region: '서울', gu: '종로구', area: '견지동',
      address: '서울 종로구 우정국로 56 (템플스테이 통합정보센터 5층)',
      evidence: ['한국불교문화사업단 운영', '미쉐린 가이드', '사찰음식 코스'],
      menus: [
        { name: '선식 코스(평일 점심)', price: 36000, serves: 1 },
        { name: '원식 코스', price: 50000, serves: 1 },
        { name: '마음식 코스', price: 70000, serves: 1 }
      ],
      point: '나물 2종이 매일 코스에 고정으로 들어가는 사찰음식 파인다이닝. 36,000~120,000원 코스 구조로 반찬 하나의 가치를 극대화합니다.',
      src: 'http://www.balwoo.or.kr/responsible_foodmenu_winter.php', srcLabel: '공식 메뉴'
    },
    {
      name: '걸구쟁이네', kind: 'individual', region: '경기', gu: '여주시', area: '강천면',
      address: '경기 여주시 강천면 강문로 707',
      evidence: ['블루리본 수록', '방송 다수', '나물 반찬 26가지'],
      menus: [
        { name: '나물밥상', price: 20000, serves: 1 },
        { name: '사찰정식', price: 20000, serves: 1 },
        { name: '제육볶음', price: 15000, serves: 1 }
      ],
      point: '20,000원에 앞상·본상 26가지 나물 반찬. 오신채를 쓰지 않아 시금치·취·곤드레 등 나물의 개별 맛을 살립니다. 매장에 제육(15,000원)도 있어 비채식 동반 손님을 받습니다.',
      src: 'https://gnews.gg.go.kr/news/news_detail.do?number=202512031038112411C049&s_code=C401', srcLabel: '경기도 뉴스룸(2025-12)'
    },
    {
      name: '천황식당', kind: 'individual', region: '경남', gu: '진주시', area: '대안동',
      address: '경남 진주시 촉석로207번길 3',
      evidence: ['블루리본 2개(2024 전국)', '110년 3대째', '전현무계획2'],
      menus: [
        { name: '육회비빔밥', price: 13000, serves: 1 },
        { name: '석쇠불고기', price: 30000, serves: 2 }
      ],
      point: '진주비빔밥에 시금치·호박·무·콩나물·숙주·고사리 등 나물 8종을 올립니다. 13,000원 한 그릇에 나물 가짓수로 가치를 만드는 전통 모델.',
      src: 'https://www.diningcode.com/profile.php?rid=DM8NyPQ44J2J', srcLabel: '다이닝코드'
    },
    {
      name: '소녀방앗간 서울숲시작점', kind: 'individual', region: '서울', gu: '성동구', area: '성수동1가',
      address: '서울 성동구 왕십리로5길 9-16 1층',
      evidence: ['서울숲', '산나물밥 전문'],
      menus: [
        { name: '산나물밥', price: 9800, serves: 1 },
        { name: '채소영양밥', price: 10800, serves: 1 }
      ],
      point: '뽕잎·취나물로 지은 산나물밥 9,800원. 나물밥을 주력으로 두고 반찬으로 시금치나물을 순환 구성하는 저염 건강식 모델.',
      src: 'https://www.diningcode.com/profile.php?rid=mMyeOMLzOOAK', srcLabel: '다이닝코드'
    },
    {
      name: '날마다좋은날', kind: 'individual', region: '대구', gu: '동구', area: '입석동',
      address: '대구 동구 아양로 327-1',
      evidence: ['다이닝코드 5.0', '반찬에 시금치나물(2026 후기)'],
      menus: [
        { name: '제육 정식', price: 8000, serves: 1 },
        { name: '김치찌개 정식', price: 7000, serves: 1 }
      ],
      point: '7~8천원 정식에 시금치·우엉·오이무침 등 나물 반찬을 매일 바꿔 냅니다. 반찬 원가를 낮게 유지하면서 가짓수로 만족을 만드는 가성비 모델.',
      src: 'https://www.diningcode.com/profile.php?rid=Hr3Wmwdpzywm', srcLabel: '다이닝코드'
    }
  ]
};

/* ---------------------------------------------------------
   시장성·키워드 분석 — 프로토타입 예시 수치
   실제 API/공공데이터가 아니며, 실서비스에서 연동할 자리입니다.
   --------------------------------------------------------- */
const MARKET = {
  bossam: {
    keyword: { total: 168400, pcRatio: 0.25, change: 8.2 },
    sub: [
      { kw: '수육 삶는법', vol: 28600, trend: 'up' },
      { kw: '보쌈 밀키트', vol: 6300, trend: 'up' }
    ],
    related: [
      { kw: '마늘보쌈 레시피', vol: 12100, trend: 'flat' },
      { kw: '금호동 보쌈', vol: 2400, trend: 'down' }
    ],
    commerce: { index: 68, label: '밀키트·간편식 수요 보통', change: 5 },
    sns: { mentions: 24800, change: 14 },
    insight: '검색은 "삶는법" 같은 조리 정보가 크고, 밀키트 검색이 함께 오르는 구간입니다. 매장은 2인 이상 비중이 높으니 1인 반상·소용량 밀키트를 별도 라인으로 두면 검색 수요를 매출로 바꾸기 쉽습니다.',
    stores: [
      { name: '은성보쌈', tables: 9, turns: 2.6, growth: 0.07, demand: 82 },
      { name: '각시보쌈 합정본점', tables: 14, turns: 3.2, growth: 0.11, demand: 90 },
      { name: '삼해집', tables: 12, turns: 2.8, growth: 0.03, demand: 76 },
      { name: '청담보쌈', tables: 10, turns: 2.2, growth: 0.05, demand: 71 },
      { name: '전봇대', tables: 8, turns: 2.4, growth: -0.02, demand: 64 }
    ]
  },
  gamjatang: {
    keyword: { total: 74200, pcRatio: 0.22, change: 5.4 },
    sub: [
      { kw: '감자탕 황금레시피', vol: 19800, trend: 'up' },
      { kw: '순살 감자탕 밀키트', vol: 4100, trend: 'up' }
    ],
    related: [
      { kw: '뼈 없는 감자탕', vol: 8900, trend: 'up' },
      { kw: '사골 감자탕', vol: 6200, trend: 'flat' }
    ],
    commerce: { index: 74, label: '밀키트 수요 높음', change: 9 },
    sns: { mentions: 9600, change: 9 },
    insight: '"뼈 없는·순살" 검색이 계속 오르는 시장입니다. 순살을 기본으로 두고 뼈 감자탕을 병행하면 조리 인력 부담을 낮추면서 검색 수요를 그대로 받을 수 있습니다.',
    stores: [
      { name: '본가감자탕', tables: 11, turns: 3.0, growth: 0.13, demand: 88 },
      { name: '일미집', tables: 10, turns: 2.5, growth: 0.02, demand: 80 },
      { name: '소문난성수감자탕', tables: 16, turns: 3.4, growth: 0.08, demand: 92 },
      { name: '태조감자국', tables: 12, turns: 2.6, growth: 0.01, demand: 70 }
    ]
  },
  jeyuk: {
    keyword: { total: 132000, pcRatio: 0.27, change: 6.1 },
    sub: [
      { kw: '제육볶음 양념장', vol: 33500, trend: 'up' },
      { kw: '제육볶음 밀키트', vol: 7800, trend: 'up' }
    ],
    related: [
      { kw: '제육볶음 황금레시피', vol: 21000, trend: 'flat' },
      { kw: '성수 제육볶음', vol: 3100, trend: 'down' }
    ],
    commerce: { index: 81, label: '밀키트 수요 매우 높음', change: 12 },
    sns: { mentions: 18300, change: 11 },
    insight: '양념장·밀키트 검색이 강해 소스만 따로 상품화하기 좋은 메뉴입니다. 매장은 점심 1인 정식, 저녁 안주·쌈 구성으로 이원화하면 같은 원가로 객단가를 두 배 가까이 올릴 수 있습니다.',
    stores: [
      { name: '산호', tables: 12, turns: 2.4, growth: 0.06, demand: 78 },
      { name: '굴다리식당', tables: 8, turns: 3.1, growth: 0.04, demand: 74 },
      { name: '성일정육식당', tables: 15, turns: 2.9, growth: 0.09, demand: 85 },
      { name: '일이삼식당', tables: 7, turns: 3.6, growth: 0.05, demand: 68 }
    ]
  },
  kimchijjigae: {
    keyword: { total: 96500, pcRatio: 0.23, change: 3.2 },
    sub: [
      { kw: '묵은지 김치찌개 끓이는법', vol: 22400, trend: 'up' },
      { kw: '김치찌개 밀키트', vol: 5200, trend: 'down' }
    ],
    related: [
      { kw: '참치 김치찌개', vol: 14700, trend: 'flat' },
      { kw: '묵은지 김치찜', vol: 9300, trend: 'up' }
    ],
    commerce: { index: 63, label: '밀키트 수요 보통', change: 2 },
    sns: { mentions: 7400, change: 4 },
    insight: '조리법 검색은 꾸준하지만 밀키트 수요는 정체 구간입니다. 매장에서는 김치찜·김치전골로 변형을 늘리고, 포장은 2인용 양푼 형태가 검색·구매 전환에 유리합니다.',
    stores: [
      { name: '한옥집 김치찜 서대문본점', tables: 13, turns: 3.3, growth: 0.05, demand: 84 },
      { name: '김북순큰남비집 신사본점', tables: 14, turns: 3.0, growth: 0.02, demand: 80 },
      { name: '은주정', tables: 10, turns: 2.7, growth: 0.03, demand: 72 },
      { name: '앵춘', tables: 9, turns: 2.8, growth: 0.08, demand: 69 }
    ]
  },
  spinach: {
    keyword: { total: 41300, pcRatio: 0.30, change: 4.8 },
    sub: [
      { kw: '시금치나물 무침', vol: 12900, trend: 'up' },
      { kw: '시금치 데치는법', vol: 8600, trend: 'flat' }
    ],
    related: [
      { kw: '나물 반찬', vol: 5100, trend: 'up' },
      { kw: '시금치나물 보관', vol: 2300, trend: 'down' }
    ],
    commerce: { index: 46, label: '밀키트 수요 낮음', change: 1 },
    sns: { mentions: 3200, change: 6 },
    insight: '단품 검색은 반찬·조리법 중심이라 밀키트보다는 "반찬 세트" 구성이 맞습니다. 시금치나물은 단독 판매보다 도시락·반찬 5종 세트의 수율 관리 항목으로 두는 편이 안정적입니다.',
    stores: [
      { name: '산촌', tables: 10, turns: 2.0, growth: 0.04, demand: 76 },
      { name: '걸구쟁이네', tables: 16, turns: 2.2, growth: 0.06, demand: 72 },
      { name: '발우공양', tables: 9, turns: 1.8, growth: 0.02, demand: 68 },
      { name: '소녀방앗간 서울숲시작점', tables: 8, turns: 3.0, growth: 0.07, demand: 70 }
    ]
  }
};

/* ---------------------------------------------------------
   계절지수 (평균 100 기준) — 프로토타입 참고 지수
   --------------------------------------------------------- */
const SEASON = {
  bossam:       [106, 104, 98, 96, 108, 94, 88, 86, 97, 103, 115, 118],
  gamjatang:    [120, 114, 104, 98, 94, 90, 84, 82, 96, 102, 112, 122],
  jeyuk:        [94, 96, 102, 106, 110, 100, 92, 89, 104, 105, 103, 99],
  kimchijjigae: [110, 107, 101, 98, 95, 93, 89, 87, 97, 105, 116, 114],
  spinach:      [99, 103, 112, 110, 108, 96, 93, 91, 95, 98, 104, 101]
};

const SEASON_INFO = {
  bossam: { note: '연말 회식·김장철(11~12월)과 가정의 달(5월)에 수요가 몰리고, 혹서기 7~8월은 연평균보다 12~14% 낮습니다. 11월 김장철에는 보쌈김치·수육 세트 수요가 함께 올라갑니다.' },
  gamjatang: { note: '11~2월 동절기가 성수기(지수 112~122)로, 7~8월 대비 약 40% 높습니다. 9월에 겨울 보양 라인을 준비해 11월부터 올리는 흐름이 맞습니다.' },
  jeyuk: { note: '5월 가정의 달과 4·10월에 강하고 7~8월이 약합니다. 여름엔 쌈·냉면 세트로 전환하면 하락 폭을 줄일 수 있습니다.' },
  kimchijjigae: { note: '11월 김장철과 12~1월에 가장 강하고 7~8월이 가장 약합니다. 묵은지 숙성 재고를 여름에 어떻게 소진하느냐가 연매출을 가릅니다.' },
  spinach: { note: '봄나물 철인 3~5월에 강하고 7~8월에 약합니다. 시금치는 겨울 물량이 안정적이어서 원가 관리에는 유리하지만 판매는 봄에 집중됩니다.' }
};

/* ---------------------------------------------------------
   대략적 위경도 (직선거리 계산용 · 실제 매장 좌표와 수십 m 차이 가능)
   --------------------------------------------------------- */
const GEO = {
  '은성보쌈': [37.5565, 127.0228],
  '각시보쌈 합정본점': [37.5493, 126.9140],
  '삼해집': [37.5704, 126.9910],
  '만배아리랑보쌈 등촌본점': [37.5628, 126.8556],
  '훼미리손칼국수보쌈': [37.5446, 127.0560],
  '박만배아리랑보쌈 성수점': [37.5414, 127.0492],
  '청담보쌈': [37.5172, 127.0410],
  '유장원보쌈': [37.5142, 127.0305],
  '보쌈마을 본점': [37.5085, 127.0630],
  '전봇대': [37.5000, 127.0360],
  '이조보쌈': [37.5348, 126.9025],
  '옥천보쌈(옥주막)': [37.5480, 126.9415],
  '개성집': [37.5360, 126.8760],
  '한돈보쌈': [37.5030, 126.8820],
  '함흥보쌈': [35.0775, 129.0430],
  '물레방아': [37.4720, 126.6300],
  '칡산에': [37.3420, 127.9200],

  '본가감자탕': [37.5960, 127.0855],
  '일미집': [37.5480, 126.9760],
  '소문난성수감자탕': [37.5445, 127.0557],
  '태조감자국': [37.5928, 127.0190],
  '방아다리감자국': [37.5790, 126.9840],
  '닭한마리감자탕': [37.5165, 127.0200],
  '주은감자탕': [37.5085, 127.1000],
  '광화문뚝감': [37.5715, 126.9760],
  '다다감자탕': [37.5445, 127.0700],
  '서울감자탕': [37.3850, 127.1230],
  '인생감자탕 수원인계점': [37.2630, 127.0320],
  '이유있는감자탕 만촌점': [35.8580, 128.6400],
  '진사골감자탕 울산달동점': [35.5370, 129.3100],
  '청년감자탕 양주점': [37.8200, 127.0900],

  '산호': [37.5165, 127.0200],
  '굴다리식당': [37.5440, 126.9510],
  '성일정육식당': [37.5480, 127.0620],
  '도마 중림동점': [37.5590, 126.9670],
  '일이삼식당': [37.5090, 126.9600],
  '소녀방앗간 서울숲시작점': [37.5450, 127.0450],
  '오빠네골목식당': [35.1010, 129.0340],
  '밥이보약 65': [35.1580, 129.0630],
  '한뚝배기': [35.1570, 129.0590],
  '제육천하': [35.1450, 129.1130],
  '산해진미': [35.1720, 129.0900],
  '주도락 전포점': [35.1580, 129.0630],
  '김근고령식육식당': [35.8480, 128.6180],
  '날마다좋은날': [35.8790, 128.6520],
  '동아리분식': [35.8880, 128.5880],

  '한옥집 김치찜 서대문본점': [37.5655, 126.9665],
  '김북순큰남비집 신사본점': [37.5175, 127.0230],
  '은주정': [37.5665, 126.9905],
  '앵춘': [37.5475, 126.9230],
  '고양진김치찌개 당산직영점': [37.5330, 126.9050],
  '양푼이돈사랑': [37.4330, 127.1300],
  '군봉묵은지김치찜': [37.4230, 126.6570],
  '나들목': [35.1350, 129.0830],

  '산촌': [37.5740, 126.9860],
  '발우공양': [37.5730, 126.9885],
  '걸구쟁이네': [37.2900, 127.6200],
  '천황식당': [35.1880, 128.0750]
};

/* 거리 정렬 기준점 (위치 권한이 없을 때 선택) */
const BASE_POINTS = [
  { id: 'seoul', label: '서울시청', lat: 37.5665, lng: 126.9780 },
  { id: 'gangnam', label: '강남역', lat: 37.4979, lng: 127.0276 },
  { id: 'seongsu', label: '성수역', lat: 37.5445, lng: 127.0557 },
  { id: 'busan', label: '부산 서면', lat: 35.1578, lng: 129.0595 },
  { id: 'daegu', label: '대구 동성로', lat: 35.8690, lng: 128.5950 }
];

/* ---------------------------------------------------------
   지역별 업종 폐업률 — 프로토타입 예시 수치
   (공공데이터포털·서울시 우리마을가게 상권분석·소상공인365 연동 전)
   --------------------------------------------------------- */
const REGION_CLOSURE = {
  '서울 성동구': {
    avg: 9.8,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 15.6, note: '성수·서울숲 유동인구 의존, 임대료 상승 부담' },
      { cat: '치킨·호프', type: '일반음식점·주점', rate: 13.9, note: '배달 앱 수수료·야간 매출 변동성' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 12.7, note: '트렌드 교체 빠름, 원재료·인건비 비중 높음' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 6.2, note: '고정 단골·점심 회전으로 매출 안정' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 7.0, note: '낮은 객단가·높은 회전, 재료 단순' },
      { cat: '고기·구이', type: '일반음식점', rate: 7.6, note: '저녁 모임 수요, 주류 동반 객단가' }
    ]
  },
  '서울 마포구': {
    avg: 10.4,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 16.8, note: '홍대·연남·망원 카페 경쟁 과열' },
      { cat: '주점·이자카야', type: '주점', rate: 14.1, note: '유행 주류 메뉴 교체, 야간 인력난' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 13.2, note: 'SNS 유행 의존, 재방문 전환 어려움' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 6.8, note: '직장·주민 고정 수요' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 7.4, note: '가성비 수요 견고' },
      { cat: '고기·구이', type: '일반음식점', rate: 8.0, note: '모임·회식 수요로 객단가 방어' }
    ]
  },
  '서울 강남구': {
    avg: 9.1,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 14.8, note: '높은 임대료, 테이크아웃 경쟁' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 13.4, note: '프리미엄 소재지 의존' },
      { cat: '주점·이자카야', type: '주점', rate: 12.6, note: '회식 축소·주류 소비 감소' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 5.9, note: '오피스 점심 고정 수요' },
      { cat: '고기·구이', type: '일반음식점', rate: 6.7, note: '법인·회식 수요' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 7.2, note: '직장인 가성비 수요' }
    ]
  },
  '서울 종로구': {
    avg: 8.7,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 13.5, note: '관광 수요 변동, 주말·평일 편차' },
      { cat: '치킨·호프', type: '일반음식점·주점', rate: 12.2, note: '야간 상권 축소' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 11.6, note: '관광객 의존, 재방문 낮음' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 5.4, note: '수십 년 단골·오피스 수요' },
      { cat: '고기·구이', type: '일반음식점', rate: 6.5, note: '업무 점심·저녁 회식' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 6.9, note: '유동인구+가성비' }
    ]
  },
  '부산 부산진구': {
    avg: 10.9,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 16.1, note: '서면·전포 카페 경쟁 과열' },
      { cat: '주점·이자카야', type: '주점', rate: 14.6, note: '유행 주점 교체 빠름' },
      { cat: '치킨·호프', type: '일반음식점·주점', rate: 13.8, note: '배달 의존, 수수료 부담' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 7.1, note: '서면 직장·주민 고정 수요' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 7.8, note: '학원가·유동인구' },
      { cat: '고기·구이', type: '일반음식점', rate: 8.4, note: '회식·모임 수요' }
    ]
  },
  '대구 수성구': {
    avg: 8.9,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 14.2, note: '대형 카페·프랜차이즈 경쟁' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 12.1, note: '트렌드 민감, 원가 부담' },
      { cat: '주점·이자카야', type: '주점', rate: 11.8, note: '야간 상권 분산' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 5.8, note: '학원가·주거 상권 고정 수요' },
      { cat: '고기·구이', type: '일반음식점', rate: 6.9, note: '가족·모임 수요' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 7.3, note: '학생·학원 수요' }
    ]
  },
  '경기 성남시 분당구': {
    avg: 8.2,
    high: [
      { cat: '카페·디저트', type: '휴게음식점', rate: 13.7, note: '프랜차이즈·대형 카페 경쟁' },
      { cat: '치킨·호프', type: '일반음식점·주점', rate: 12.4, note: '배달 수요 변동' },
      { cat: '베이커리·브런치', type: '휴게음식점', rate: 11.2, note: '주말 의존, 평일 매출 약함' }
    ],
    low: [
      { cat: '한식 백반·노포', type: '일반음식점', rate: 5.2, note: '오피스·주거 복합 수요' },
      { cat: '분식·김밥', type: '휴게음식점', rate: 6.8, note: '학원가 수요' },
      { cat: '고기·구이', type: '일반음식점', rate: 7.1, note: '가족 외식 수요' }
    ]
  }
};

const MENU_INDUSTRY = {
  bossam: '한식 일반음식점(육류 요리)',
  gamjatang: '한식 일반음식점(탕·찌개)',
  jeyuk: '한식 일반음식점(백반·구이)',
  kimchijjigae: '한식 일반음식점(찌개 전문)',
  spinach: '한식 일반음식점(반찬·백반)'
};
