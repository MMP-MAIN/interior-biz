// 자주 쓰는 인테리어 상세 품목 — 자연어 입력 자동 매칭용
// price = 실행단가 (원), 분배 비율은 공종별 DEFAULT_RATIO 사용
// aliases: 사용자가 다르게 쓸 가능성 있는 표현들

export const QUICK_ITEMS = [
  // 목공 - 천장
  { name: '평천장',           aliases: ['평천정', '천장', '천정'],                  workType: '목공사', unit: '㎡', spec: '석고2P+다루키',  price: 35000 },
  { name: '우물천장',         aliases: ['우물천정', '단차천장'],                    workType: '목공사', unit: '㎡', spec: '단차 2단',         price: 85000 },
  { name: '시스템단',         aliases: ['시스템단차', '시스템천장'],                workType: '목공사', unit: '㎡', spec: '간접등 포함',      price: 95000 },
  { name: '간접조명박스',     aliases: ['간접등박스', '간접박스'],                  workType: '목공사', unit: 'm',  spec: 'LED 레일 포함',     price: 45000 },
  { name: '커텐박스',         aliases: ['커튼박스', '커텐박'],                      workType: '목공사', unit: 'm',  spec: '블라인드 매입용',   price: 28000 },

  // 목공 - 벽체/가벽
  { name: '가벽',             aliases: ['경량벽', '경량스터드'],                    workType: '목공사', unit: 'm',  spec: '경량스터드+석고2P', price: 95000 },
  { name: '아치형가벽',       aliases: ['아치가벽', '아치벽', '아치형벽'],          workType: '목공사', unit: 'm',  spec: '곡선형 조형',       price: 210000 },
  { name: '붙박이 보강',      aliases: ['벽체보강', '보강벽'],                      workType: '목공사', unit: 'm',  spec: '다루키 보강',       price: 85000 },
  { name: '파티션',           aliases: ['칸막이'],                                  workType: '목공사', unit: 'm',  spec: '부분 가벽',         price: 78000 },

  // 목공 - 몰딩/걸레받이
  { name: '마이너스몰딩',     aliases: ['마이너스', '음각몰딩', '마이너스몰'],      workType: '목공사', unit: 'm',  spec: '천장-벽 음각',      price: 22000 },
  { name: '일반몰딩',         aliases: ['천장몰딩', '크라운몰딩'],                  workType: '목공사', unit: 'm',  spec: '',                 price: 11000 },
  { name: '걸레받이',         aliases: ['굽도리'],                                  workType: '목공사', unit: 'm',  spec: '9mm/18mm',         price: 12000 },
  { name: '9mm 문선',         aliases: ['9문선', '9mm문선', '문선몰딩'],            workType: '목공사', unit: 'm',  spec: '9T 필름 마감',     price: 18000 },
  { name: '15mm 문선',        aliases: ['15문선', '15mm문선'],                      workType: '목공사', unit: 'm',  spec: '15T 문틀 몰딩',    price: 22000 },
  { name: '히든문선',         aliases: ['히든프레임', '노문선'],                    workType: '목공사', unit: 'm',  spec: '마이너스형',        price: 35000 },

  // 도어/창호
  { name: 'ABS도어',          aliases: ['ABS문', 'abs도어'],                        workType: '목공사', unit: 'EA', spec: '일반 규격',         price: 280000 },
  { name: '슬라이딩도어',     aliases: ['슬라이딩문', '미닫이'],                    workType: '목공사', unit: 'EA', spec: '레일 포함',         price: 550000 },
  { name: '폴딩도어',         aliases: ['접이문', '폴딩문'],                        workType: '창호공사', unit: 'EA', spec: '2~3연동',           price: 850000 },
  { name: '팬트리 반폴딩도어', aliases: ['팬트리', '반폴딩', '팬트리도어'],         workType: '가구공사', unit: 'EA', spec: '팬트리 수납 도어',  price: 650000 },
  { name: '시스템창호',       aliases: ['시스템창', '독일식창호'],                  workType: '창호공사', unit: '㎡', spec: 'LG/KCC 프리미엄',   price: 420000 },

  // 타일
  { name: '벽타일',           aliases: ['벽 타일', '욕실벽타일'],                   workType: '타일공사', unit: '㎡', spec: '300x600 국산',     price: 85000 },
  { name: '바닥타일',         aliases: ['바닥 타일', '욕실바닥'],                   workType: '타일공사', unit: '㎡', spec: '600x600',           price: 95000 },
  { name: '대형타일',         aliases: ['포세린', '대리석타일'],                    workType: '타일공사', unit: '㎡', spec: '600x1200',          price: 180000 },
  { name: '현관타일',         aliases: ['현관 타일'],                               workType: '타일공사', unit: '㎡', spec: '무광 포세린',       price: 120000 },

  // 도배/도장
  { name: '합지도배',         aliases: ['합지', '합지벽지'],                        workType: '도배공사', unit: '㎡', spec: '',                 price: 8500 },
  { name: '실크도배',         aliases: ['실크', '실크벽지'],                        workType: '도배공사', unit: '㎡', spec: 'LG/신한',           price: 15000 },
  { name: '친환경도배',       aliases: ['소이실크', '친환경벽지'],                  workType: '도배공사', unit: '㎡', spec: '저VOC',             price: 22000 },
  { name: '수성페인트',       aliases: ['수성', '벽도장'],                          workType: '도장공사', unit: '㎡', spec: '친환경 2회',        price: 12000 },
  { name: '문짝도장',         aliases: ['문도장', 'ABS도장'],                       workType: '도장공사', unit: 'EA', spec: '우레탄 2회',        price: 65000 },

  // 바닥
  { name: '강마루',           aliases: ['강마루바닥'],                              workType: '마루공사', unit: '㎡', spec: '이건/동화',         price: 55000 },
  { name: '원목마루',         aliases: ['원목바닥'],                                workType: '마루공사', unit: '㎡', spec: '15T 원목',          price: 120000 },
  { name: '장판',             aliases: ['모노륨', '엘장판'],                        workType: '마루공사', unit: '㎡', spec: '2.2T',              price: 18000 },
  { name: '데코타일',         aliases: ['LG데코', '장판타일'],                      workType: '마루공사', unit: '㎡', spec: '3T 친환경',         price: 32000 },

  // 필름
  { name: '필름시공',         aliases: ['필름', '인테리어필름'],                    workType: '필름공사', unit: '㎡', spec: '현대/LG',           price: 18000 },
  { name: '싱크대상판 필름',  aliases: ['상판필름'],                                workType: '필름공사', unit: 'm',  spec: '하이그로시',        price: 35000 },

  // 전기
  { name: '콘센트',           aliases: ['콘센트추가', '콘센트증설'],                workType: '전기공사', unit: '개', spec: '매입',              price: 52000 },
  { name: '스위치',           aliases: ['스위치교체'],                              workType: '전기공사', unit: '개', spec: '3구',               price: 31000 },
  { name: 'LED 다운라이트',   aliases: ['다운라이트', '매입등', 'LED매입'],         workType: '조명공사', unit: '개', spec: '4인치 COB',         price: 45000 },
  { name: '레일조명',         aliases: ['레일등', '트랙조명'],                      workType: '조명공사', unit: 'm',  spec: 'LED',               price: 58000 },
  { name: '분전반 교체',      aliases: ['분전반'],                                  workType: '전기공사', unit: '식', spec: '20회로',            price: 320000 },

  // 주방
  { name: '싱크대',           aliases: ['주방가구', '싱크'],                        workType: '주방공사', unit: 'm',  spec: 'PET/UV 도장',       price: 650000 },
  { name: '하부장',           aliases: ['주방하부'],                                workType: '주방공사', unit: 'm',  spec: '',                 price: 380000 },
  { name: '상부장',           aliases: ['주방상부'],                                workType: '주방공사', unit: 'm',  spec: '',                 price: 320000 },
  { name: '인조대리석 상판',  aliases: ['상판', '엔지니어드석'],                    workType: '주방공사', unit: 'm',  spec: '10T 엔지니어드',    price: 280000 },

  // 욕실
  { name: '양변기',           aliases: ['변기'],                                    workType: '욕실공사', unit: 'EA', spec: '일체형',            price: 280000 },
  { name: '세면기',           aliases: ['세면대'],                                  workType: '욕실공사', unit: 'EA', spec: '일체형',            price: 220000 },
  { name: '욕실수전',         aliases: ['샤워수전', '해바라기'],                    workType: '욕실공사', unit: 'EA', spec: '해바라기+샤워',     price: 180000 },
  { name: '젠다이',           aliases: ['선반', '젠다이선반'],                      workType: '욕실공사', unit: 'm',  spec: '인조대리석',        price: 85000 },

  // 철거
  { name: '철거공사',         aliases: ['전체철거', '실내철거'],                    workType: '철거공사', unit: '평', spec: '폐기물 포함',       price: 85000 },
  { name: '부분철거',         aliases: ['선별철거'],                                workType: '철거공사', unit: '평', spec: '마감재만',          price: 45000 },

  // 가구
  { name: '붙박이장',         aliases: ['붙박이', '수납장'],                        workType: '가구공사', unit: 'm',  spec: 'PET 마감',          price: 480000 },
  { name: '드레스룸',         aliases: ['드레스'],                                  workType: '가구공사', unit: 'm',  spec: '전체 붙박이',       price: 520000 },
  { name: '화장대',           aliases: [],                                          workType: '가구공사', unit: 'EA', spec: '수납+거울',         price: 680000 },
  { name: 'TV장',             aliases: ['티비장', 'TV보드'],                        workType: '가구공사', unit: 'm',  spec: '',                 price: 380000 },
]

// 자연어 품목명에서 가장 잘 맞는 QuickItem을 찾음
export const findQuickItem = (rawName) => {
  if (!rawName) return null
  const key = rawName.replace(/\s+/g, '').toLowerCase()
  if (!key) return null

  let best = null
  for (const item of QUICK_ITEMS) {
    const candidates = [item.name, ...(item.aliases || [])]
    for (const c of candidates) {
      const ck = c.replace(/\s+/g, '').toLowerCase()
      if (ck === key) return { ...item, score: 100 }  // 완전일치
      if (ck.includes(key) || key.includes(ck)) {
        const score = Math.round(Math.min(ck.length, key.length) / Math.max(ck.length, key.length) * 90)
        if (!best || score > best.score) best = { ...item, score }
      }
    }
  }
  return best
}
