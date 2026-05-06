// 자주 쓰는 인테리어 상세 품목 — 자연어 입력 자동 매칭용 (200+ 품목)
// price = 실행단가(원, 원자재+인건+부자재 표준)
// aliases: 사용자가 다르게 쓸 가능성 있는 표현들
// 2025-2026 업계 평균가. 지역·시공난이도·자재급 따라 ±20% 변동.

export const QUICK_ITEMS = [
  // ─────────────────── 철거공사 ───────────────────
  { name: '전체철거',         aliases: ['실내철거', '전체해체', '올철거'],             workType: '철거공사', unit: '평', spec: '폐기물+반출 포함', price: 85000 },
  { name: '부분철거',         aliases: ['선별철거', '일부철거'],                        workType: '철거공사', unit: '평', spec: '마감재만',         price: 45000 },
  { name: '욕실철거',         aliases: ['화장실철거'],                                  workType: '철거공사', unit: '개', spec: '타일·위생도기',   price: 450000 },
  { name: '주방철거',         aliases: ['씽크대철거', '싱크대철거'],                    workType: '철거공사', unit: '식', spec: '싱크+타일',        price: 380000 },
  { name: '바닥철거',         aliases: ['장판철거', '마루철거'],                        workType: '철거공사', unit: '㎡', spec: '몰탈 제외',        price: 8000 },
  { name: '벽체철거',         aliases: ['벽철거', '가벽철거'],                          workType: '철거공사', unit: 'm', spec: '경량/조적',        price: 55000 },
  { name: '천장철거',         aliases: ['천장해체'],                                    workType: '철거공사', unit: '㎡', spec: '석고+목상',        price: 9000 },
  { name: '샷시철거',         aliases: ['창호철거', '창문철거'],                        workType: '철거공사', unit: '㎡', spec: '구조물 유지',      price: 18000 },
  { name: '몰딩철거',         aliases: ['몰딩제거'],                                    workType: '철거공사', unit: 'm', spec: '',                  price: 3500 },
  { name: '문철거',           aliases: ['방문철거'],                                    workType: '철거공사', unit: 'EA', spec: '문짝+문틀',        price: 35000 },
  { name: '폐기물처리',       aliases: ['폐기물', '쓰레기처리'],                        workType: '철거공사', unit: '톤', spec: '건설폐기물',       price: 180000 },
  { name: '소음보양',         aliases: ['보양공사', '엘리베이터보양'],                  workType: '철거공사', unit: '식', spec: '복도+엘베',        price: 280000 },

  // ─────────────────── 목공사 - 천장 ───────────────────
  { name: '평천장',           aliases: ['평천정', '천장', '천정'],                      workType: '목공사', unit: '㎡', spec: '석고2P+다루키 (KCC/대광 합지)',      price: 35000 },
  { name: '우물천장',         aliases: ['우물천정', '단차천장'],                        workType: '목공사', unit: '㎡', spec: '단차 2단 (간접등 LX 또는 동성)',           price: 85000 },
  { name: '시스템단',         aliases: ['시스템단차', '시스템천장'],                    workType: '목공사', unit: '㎡', spec: '간접등 포함',        price: 95000 },
  { name: '다운실링',         aliases: ['다운천장', '낮은천장'],                        workType: '목공사', unit: '㎡', spec: '높이 낮춤',          price: 42000 },
  { name: '박공천장',         aliases: ['경사천장'],                                    workType: '목공사', unit: '㎡', spec: '지붕형',             price: 78000 },
  { name: '간접조명박스',     aliases: ['간접등박스', '간접박스'],                      workType: '목공사', unit: 'm', spec: 'LED 레일 포함',       price: 45000 },
  { name: '커텐박스',         aliases: ['커튼박스', '커텐박'],                          workType: '목공사', unit: 'm', spec: '블라인드 매입용 (자체 제작)',     price: 28000 },
  { name: '에어컨단',         aliases: ['에어컨 단', '에어컨박스'],                    workType: '목공사', unit: '식', spec: '시스템+배관 매립',  price: 180000 },
  { name: '점검구',           aliases: ['점검구설치', '천장점검구'],                    workType: '목공사', unit: 'EA', spec: '450x450',           price: 38000 },

  // ─────────────────── 목공사 - 벽체/가벽 ───────────────────
  { name: '가벽',             aliases: ['경량벽', '경량스터드'],                        workType: '목공사', unit: 'm', spec: '경량스터드+석고2P',   price: 95000 },
  { name: '아치형가벽',       aliases: ['아치가벽', '아치벽', '아치형벽'],              workType: '목공사', unit: 'm', spec: '곡선형 조형',         price: 210000 },
  { name: '방음가벽',         aliases: ['방음벽', '차음벽'],                            workType: '목공사', unit: 'm', spec: '흡음재+2중 석고',     price: 135000 },
  { name: '라운드벽',         aliases: ['곡선벽'],                                      workType: '목공사', unit: 'm', spec: 'R형 곡선',           price: 180000 },
  { name: '붙박이 보강',      aliases: ['벽체보강', '보강벽'],                          workType: '목공사', unit: 'm', spec: '다루키 보강',         price: 85000 },
  { name: '파티션',           aliases: ['칸막이'],                                      workType: '목공사', unit: 'm', spec: '부분 가벽',           price: 78000 },
  { name: '아트월',           aliases: ['포인트벽', 'TV아트월'],                        workType: '목공사', unit: 'm', spec: '대리석/라미네이트',   price: 320000 },
  { name: '후레싱',           aliases: ['창틀후레싱', '후레시'],                        workType: '목공사', unit: 'm', spec: '창호 마감',           price: 15000 },

  // ─────────────────── 목공사 - 몰딩 ───────────────────
  { name: '마이너스몰딩',     aliases: ['마이너스', '음각몰딩', '마이너스몰'],          workType: '목공사', unit: 'm', spec: '천장-벽 음각',        price: 22000 },
  { name: '크라운몰딩',       aliases: ['천장몰딩', '큰몰딩'],                          workType: '목공사', unit: 'm', spec: '고급형',              price: 18000 },
  { name: '일반몰딩',         aliases: ['천정몰딩', '평몰딩'],                          workType: '목공사', unit: 'm', spec: '',                   price: 11000 },
  { name: '치장몰딩',         aliases: ['디자인몰딩'],                                  workType: '목공사', unit: 'm', spec: '패턴형',              price: 25000 },
  { name: '배꼽몰딩',         aliases: ['중간몰딩', '허리몰딩'],                        workType: '목공사', unit: 'm', spec: '벽체 중간',           price: 14000 },

  // ─────────────────── 목공사 - 문선/걸레받이 ───────────────────
  { name: '걸레받이',         aliases: ['굽도리'],                                      workType: '목공사', unit: 'm', spec: '9mm/18mm',           price: 12000 },
  { name: '9mm 문선',         aliases: ['9문선', '9mm문선', '문선몰딩'],                workType: '목공사', unit: 'm', spec: '9T MDF + 보닥/Z:IN 필름',        price: 18000 },
  { name: '15mm 문선',        aliases: ['15문선', '15mm문선'],                          workType: '목공사', unit: 'm', spec: '15T MDF + 보닥/Z:IN 필름',       price: 22000 },
  { name: '히든문선',         aliases: ['히든프레임', '노문선', '매립문선'],            workType: '목공사', unit: 'm', spec: '마이너스형',          price: 35000 },

  // ─────────────────── 목공사 - 도어 ───────────────────
  { name: 'ABS도어',          aliases: ['ABS문', 'abs도어', '멤브레인도어'],            workType: '목공사', unit: 'EA', spec: '영림/예림 ABS 멤브레인 (900x2100)',          price: 280000 },
  { name: '슬라이딩도어',     aliases: ['슬라이딩문', '미닫이'],                        workType: '목공사', unit: 'EA', spec: '우딘/예다지 슬라이딩',          price: 550000 },
  { name: '3연동도어',        aliases: ['3연동', '3연동슬라이딩'],                      workType: '목공사', unit: 'EA', spec: '거실-주방',          price: 780000 },
  { name: '히든도어',         aliases: ['매립도어', '벽매립도어'],                      workType: '목공사', unit: 'EA', spec: '프레임리스',          price: 680000 },
  { name: '유리문',           aliases: ['유리도어', '프레임도어'],                      workType: '목공사', unit: 'EA', spec: '강화유리',            price: 520000 },
  { name: '중문',             aliases: ['현관중문'],                                    workType: '목공사', unit: 'EA', spec: '2연동 슬라이딩',      price: 780000 },
  { name: '폴딩도어',         aliases: ['접이문', '폴딩문'],                            workType: '창호공사', unit: 'EA', spec: 'LX/한솔 강화유리 2~3연동',         price: 850000 },
  { name: '팬트리 반폴딩도어', aliases: ['팬트리', '반폴딩', '팬트리도어'],             workType: '가구공사', unit: 'EA', spec: '자체제작 PET / 반폴딩',price: 650000 },

  // ─────────────────── 창호공사 ───────────────────
  { name: 'PVC샷시',          aliases: ['피브이씨샷시', 'PVC창호'],                     workType: '샷시공사', unit: '㎡', spec: 'LG지인/KCC',        price: 380000 },
  { name: 'AL샷시',           aliases: ['알루미늄샷시', '알미늄샷시'],                  workType: '샷시공사', unit: '㎡', spec: '이건/LG',           price: 520000 },
  { name: '시스템창호',       aliases: ['시스템창', '독일식창호'],                      workType: '창호공사', unit: '㎡', spec: 'LX 수퍼세이브 / KCC 클렌즈',   price: 420000 },
  { name: '복층유리',         aliases: ['2중유리'],                                     workType: '창호공사', unit: '㎡', spec: '24mm',              price: 95000 },
  { name: '삼중유리',         aliases: ['3중유리'],                                     workType: '창호공사', unit: '㎡', spec: '로이/저방사',       price: 180000 },
  { name: '로이유리',         aliases: ['로이'],                                        workType: '창호공사', unit: '㎡', spec: '단열코팅',          price: 145000 },
  { name: '방범창',           aliases: ['방범창살'],                                    workType: '창호공사', unit: '㎡', spec: '격자형',            price: 85000 },
  { name: '현관문 교체',      aliases: ['현관문', '입구문'],                            workType: '창호공사', unit: 'EA', spec: '단열현관문',        price: 1200000 },
  { name: '방충망',           aliases: ['방충망교체'],                                  workType: '창호공사', unit: '㎡', spec: '롤방충망',          price: 28000 },

  // ─────────────────── 타일공사 ───────────────────
  { name: '벽타일',           aliases: ['벽 타일', '욕실벽타일'],                       workType: '타일공사', unit: '㎡', spec: 'LX바스리움 300x600 무광',      price: 85000 },
  { name: '바닥타일',         aliases: ['바닥 타일', '욕실바닥'],                       workType: '타일공사', unit: '㎡', spec: '한솔/동서 폴리싱 600x600',            price: 95000 },
  { name: '대형타일',         aliases: ['포세린', '대리석타일', '600x1200타일'],        workType: '타일공사', unit: '㎡', spec: '동서/이태리수입 600x1200',           price: 180000 },
  { name: '초대형타일',       aliases: ['900x1800타일', '라르지타일'],                  workType: '타일공사', unit: '㎡', spec: '900x1800',           price: 280000 },
  { name: '현관타일',         aliases: ['현관 타일'],                                   workType: '타일공사', unit: '㎡', spec: '동성 무광 포세린 600x600',        price: 120000 },
  { name: '발코니타일',       aliases: ['베란다타일'],                                  workType: '타일공사', unit: '㎡', spec: '외장용',              price: 68000 },
  { name: '모자이크타일',     aliases: ['모자이크'],                                    workType: '타일공사', unit: '㎡', spec: '포인트 시공',         price: 145000 },
  { name: '석재타일',         aliases: ['대리석바닥', '화강석'],                        workType: '석공사', unit: '㎡', spec: '두께 20mm',          price: 280000 },
  { name: '에폭시 줄눈',      aliases: ['에폭시줄눈', '컬러줄눈'],                      workType: '타일공사', unit: '㎡', spec: '고급',                price: 18000 },
  { name: '줄눈시공',         aliases: ['줄눈', '일반줄눈'],                            workType: '타일공사', unit: '㎡', spec: '일반',                price: 8000 },
  { name: '실리콘 코킹',      aliases: ['실리콘', '코킹'],                              workType: '타일공사', unit: 'm', spec: '',                    price: 4500 },

  // ─────────────────── 도배공사 ───────────────────
  { name: '합지도배',         aliases: ['합지', '합지벽지'],                            workType: '도배공사', unit: '㎡', spec: '',                   price: 8500 },
  { name: '실크도배',         aliases: ['실크', '실크벽지'],                            workType: '도배공사', unit: '㎡', spec: 'LG지인 V시리즈 / 신한 메타',             price: 15000 },
  { name: '친환경도배',       aliases: ['소이실크', '친환경벽지'],                      workType: '도배공사', unit: '㎡', spec: '신한 소이실크 / LG 친환경',               price: 22000 },
  { name: '뮤럴벽지',         aliases: ['포인트벽지', '대형벽지'],                      workType: '도배공사', unit: '㎡', spec: '주문제작',            price: 85000 },
  { name: '초배지',           aliases: ['초배'],                                        workType: '도배공사', unit: '㎡', spec: '부직포',              price: 3500 },
  { name: '부분도배',         aliases: ['부분교체'],                                    workType: '도배공사', unit: '㎡', spec: '일부만',              price: 18000 },
  { name: '천장도배',         aliases: ['천장벽지'],                                    workType: '도배공사', unit: '㎡', spec: '',                   price: 12000 },

  // ─────────────────── 도장공사 ───────────────────
  { name: '수성페인트',       aliases: ['수성', '벽도장'],                              workType: '도장공사', unit: '㎡', spec: '노루 순앤수 / 삼화 홈앤시티',          price: 12000 },
  { name: '친환경도장',       aliases: ['저VOC도장', '무공해도장'],                     workType: '도장공사', unit: '㎡', spec: '3회',                price: 18000 },
  { name: '문짝도장',         aliases: ['문도장', 'ABS도장'],                           workType: '도장공사', unit: 'EA', spec: '노루 수퍼유광 우레탄',         price: 65000 },
  { name: '가구도장',         aliases: ['붙박이도장'],                                  workType: '도장공사', unit: 'm', spec: '',                    price: 58000 },
  { name: '몰딩도장',         aliases: ['몰딩페인트'],                                  workType: '도장공사', unit: 'm', spec: '',                    price: 3800 },
  { name: '에폭시 바닥',      aliases: ['에폭시'],                                      workType: '도장공사', unit: '㎡', spec: '주차장/창고',         price: 45000 },
  { name: '우레탄 도장',      aliases: ['우레탄'],                                      workType: '도장공사', unit: '㎡', spec: '외부/욕실',           price: 28000 },
  { name: '투톤 도장',        aliases: ['2color', '톤도장'],                            workType: '도장공사', unit: '㎡', spec: '포인트',              price: 18000 },

  // ─────────────────── 필름공사 ───────────────────
  { name: '필름시공',         aliases: ['필름', '인테리어필름'],                        workType: '필름공사', unit: '㎡', spec: '현대 보닥 / LX Z:IN',            price: 18000 },
  { name: '문짝 필름',        aliases: ['도어필름', '문필름'],                          workType: '필름공사', unit: 'EA', spec: '양면',               price: 95000 },
  { name: '싱크대 상판 필름', aliases: ['상판필름', '주방상판필름'],                    workType: '필름공사', unit: 'm', spec: '하이그로시',          price: 35000 },
  { name: '창틀 필름',        aliases: ['샷시필름'],                                    workType: '필름공사', unit: 'm', spec: '',                    price: 18000 },
  { name: '몰딩 필름',        aliases: ['몰딩랩핑'],                                    workType: '필름공사', unit: 'm', spec: '',                    price: 8500 },
  { name: '가구 필름',        aliases: ['장롱필름', '붙박이필름'],                      workType: '필름공사', unit: '㎡', spec: '',                   price: 22000 },

  // ─────────────────── 전기공사 ───────────────────
  { name: '전선배관',         aliases: ['배선', '전기배선'],                            workType: '전기공사', unit: '㎡', spec: '매립',                price: 18000 },
  { name: '콘센트',           aliases: ['콘센트추가', '콘센트증설'],                    workType: '전기공사', unit: '개', spec: '매입',                price: 52000 },
  { name: 'USB 콘센트',       aliases: ['유에스비콘센트'],                              workType: '전기공사', unit: '개', spec: '듀얼 USB',            price: 78000 },
  { name: '220V 콘센트',      aliases: ['에어컨콘센트', '220콘센트'],                   workType: '전기공사', unit: '개', spec: '에어컨/건조기',       price: 98000 },
  { name: '스위치',           aliases: ['스위치교체'],                                  workType: '전기공사', unit: '개', spec: '동양/풍전 3구 (또는 르그랑)',                 price: 31000 },
  { name: '리모컨 스위치',    aliases: ['리모컨스위치', '무선스위치'],                  workType: '전기공사', unit: '개', spec: '',                   price: 135000 },
  { name: '분전반 교체',      aliases: ['분전반'],                                      workType: '전기공사', unit: '식', spec: '20회로',              price: 320000 },
  { name: '인터폰',           aliases: ['인터폰교체', '도어폰'],                        workType: '전기공사', unit: '식', spec: '컬러',                price: 280000 },
  { name: '현관 도어락',      aliases: ['도어락', '디지털도어락'],                      workType: '전기공사', unit: 'EA', spec: '지문+번호',           price: 220000 },
  { name: 'TV 배선',          aliases: ['케이블배선', 'TV선'],                          workType: '전기공사', unit: 'EA', spec: '',                   price: 48000 },
  { name: '인터넷 배선',      aliases: ['랜선', 'LAN배선'],                             workType: '전기공사', unit: 'EA', spec: 'CAT6',                price: 58000 },
  { name: '전기 증설',        aliases: ['전기용량증설'],                                workType: '전기공사', unit: '식', spec: '한전 접속',           price: 680000 },

  // ─────────────────── 조명공사 ───────────────────
  { name: 'LED 다운라이트',   aliases: ['다운라이트', '매입등', 'LED매입'],             workType: '조명공사', unit: '개', spec: '필립스/오스람 또는 동성 8W COB',           price: 45000 },
  { name: '레일조명',         aliases: ['레일등', '트랙조명', '트랙등'],                workType: '조명공사', unit: 'm', spec: '필립스/비츠 LED 레일',                 price: 58000 },
  { name: '거실등',           aliases: ['메인등'],                                      workType: '조명공사', unit: 'EA', spec: 'LED 직부',            price: 180000 },
  { name: '방등',             aliases: ['안방등'],                                      workType: '조명공사', unit: 'EA', spec: 'LED',                 price: 85000 },
  { name: '주방등',           aliases: ['씽크등'],                                      workType: '조명공사', unit: 'EA', spec: '',                   price: 75000 },
  { name: '싱크등',           aliases: ['주방후레싱등'],                                workType: '조명공사', unit: '개', spec: 'LED 매입',             price: 35000 },
  { name: '벽부등',           aliases: ['브라켓', '벽조명'],                            workType: '조명공사', unit: 'EA', spec: '디자인',               price: 85000 },
  { name: '펜던트등',         aliases: ['펜던트', '식탁등'],                            workType: '조명공사', unit: 'EA', spec: '',                   price: 120000 },
  { name: '간접조명 LED',     aliases: ['간접등', 'LED바', '간접LED'],                  workType: '조명공사', unit: 'm', spec: '12V',                 price: 28000 },
  { name: '센서등',           aliases: ['움직임감지등'],                                workType: '조명공사', unit: 'EA', spec: '현관/복도',           price: 68000 },
  { name: '욕실등',           aliases: ['방수등'],                                      workType: '조명공사', unit: 'EA', spec: '방습형',               price: 58000 },

  // ─────────────────── 설비공사 ───────────────────
  { name: '급수배관',         aliases: ['수도배관', '상수관'],                          workType: '설비공사', unit: 'm', spec: 'PB/동관',             price: 35000 },
  { name: '배수배관',         aliases: ['하수관'],                                      workType: '설비공사', unit: 'm', spec: 'PVC 50A',             price: 28000 },
  { name: '온수배관',         aliases: ['난방배관'],                                    workType: '설비공사', unit: 'm', spec: 'XL파이프',            price: 32000 },
  { name: '보일러 교체',      aliases: ['보일러'],                                      workType: '설비공사', unit: '대', spec: '25평 기준',           price: 1200000 },
  { name: '보일러 이전',      aliases: ['보일러위치변경'],                              workType: '설비공사', unit: '식', spec: '배관 포함',           price: 450000 },
  { name: '가스배관',         aliases: ['가스관'],                                      workType: '설비공사', unit: 'm', spec: '도시가스',            price: 42000 },
  { name: '에어컨 배관',      aliases: ['에어컨배관', '냉매배관'],                      workType: '설비공사', unit: '대', spec: '매립 설치',           price: 280000 },
  { name: '환풍기',           aliases: ['환기팬'],                                      workType: '설비공사', unit: 'EA', spec: '욕실/주방',           price: 85000 },
  { name: '배수 트랩',        aliases: ['트랩'],                                        workType: '설비공사', unit: 'EA', spec: '바닥',                price: 22000 },

  // ─────────────────── 주방공사 ───────────────────
  { name: '싱크대',           aliases: ['주방가구', '싱크'],                            workType: '주방공사', unit: 'm', spec: '한샘 키친바흐 / 에넥스 / 리바트',          price: 650000 },
  { name: '하부장',           aliases: ['주방하부'],                                    workType: '주방공사', unit: 'm', spec: '',                    price: 380000 },
  { name: '상부장',           aliases: ['주방상부'],                                    workType: '주방공사', unit: 'm', spec: '',                    price: 320000 },
  { name: '키큰장',           aliases: ['키큰수납장', '냉장고장'],                      workType: '주방공사', unit: '개', spec: '천장형',               price: 850000 },
  { name: '인조대리석 상판',  aliases: ['상판', '엔지니어드석'],                        workType: '주방공사', unit: 'm', spec: '한화 하넥스 / LX 하이막스',       price: 280000 },
  { name: '세라믹 상판',      aliases: ['세라믹'],                                      workType: '주방공사', unit: 'm', spec: '실레스톤/덱톤 세라믹 12T',             price: 480000 },
  { name: '천연석 상판',      aliases: ['대리석상판', '화강석상판'],                    workType: '주방공사', unit: 'm', spec: '화강석/대리석 천연 20T',                  price: 380000 },
  { name: '아일랜드',         aliases: ['섬', '주방섬'],                                workType: '주방공사', unit: '식', spec: '',                   price: 1850000 },
  { name: '후드',             aliases: ['렌지후드'],                                    workType: '주방공사', unit: 'EA', spec: '슬라이드형',           price: 380000 },
  { name: '식기세척기 공간',  aliases: ['식세기공간'],                                  workType: '주방공사', unit: '식', spec: '배관+공간',           price: 220000 },
  { name: '홈바',             aliases: ['조리대', '간이주방'],                          workType: '주방공사', unit: 'm', spec: '',                    price: 550000 },

  // ─────────────────── 욕실공사 ───────────────────
  { name: '양변기',           aliases: ['변기', '좌변기'],                              workType: '욕실공사', unit: 'EA', spec: '대림 CC-700 / 아메리칸스탠다드',               price: 280000 },
  { name: '비데 일체형',      aliases: ['비데변기'],                                    workType: '욕실공사', unit: 'EA', spec: '대림 CC-303 비데일체형',               price: 680000 },
  { name: '세면기',           aliases: ['세면대'],                                      workType: '욕실공사', unit: 'EA', spec: '일체형',               price: 220000 },
  { name: '탑볼 세면기',      aliases: ['탑볼'],                                        workType: '욕실공사', unit: 'EA', spec: '상부형',               price: 320000 },
  { name: '욕조',             aliases: ['욕조설치'],                                    workType: '욕실공사', unit: 'EA', spec: '아크릴',               price: 580000 },
  { name: '욕실수전',         aliases: ['샤워수전', '해바라기'],                        workType: '욕실공사', unit: 'EA', spec: '대림수전 해바라기 / KOHLER',       price: 180000 },
  { name: '세면수전',         aliases: ['세면대수전'],                                  workType: '욕실공사', unit: 'EA', spec: '',                   price: 95000 },
  { name: '샤워부스',         aliases: ['유리샤워부스'],                                workType: '욕실공사', unit: '식', spec: '강화유리',             price: 850000 },
  { name: '욕실장',           aliases: ['욕실수납장'],                                  workType: '욕실공사', unit: 'EA', spec: '슬라이딩',             price: 280000 },
  { name: '젠다이',           aliases: ['선반', '젠다이선반'],                          workType: '욕실공사', unit: 'm', spec: '인조대리석',           price: 85000 },
  { name: '타올걸이',         aliases: ['수건걸이'],                                    workType: '욕실공사', unit: 'EA', spec: 'SUS',                price: 45000 },
  { name: '휴지걸이',         aliases: ['휴지거치대'],                                  workType: '욕실공사', unit: 'EA', spec: '',                   price: 28000 },
  { name: '액자거울',         aliases: ['욕실거울'],                                    workType: '욕실공사', unit: 'EA', spec: 'LED',                price: 180000 },
  { name: '욕실 히터',        aliases: ['욕실히터', '난방기'],                          workType: '욕실공사', unit: 'EA', spec: '타이머',               price: 220000 },
  { name: '욕실 환풍기',      aliases: ['욕실팬'],                                      workType: '욕실공사', unit: 'EA', spec: '',                   price: 95000 },
  { name: '수도꼭지',         aliases: ['싱글레버'],                                    workType: '욕실공사', unit: 'EA', spec: '',                   price: 68000 },

  // ─────────────────── 마루공사 ───────────────────
  { name: '강마루',           aliases: ['강마루바닥'],                                  workType: '마루공사', unit: '㎡', spec: '이건 카리스 H73 / 동화 W7',           price: 55000 },
  { name: '원목마루',         aliases: ['원목바닥'],                                    workType: '마루공사', unit: '㎡', spec: '구정마루 천연원목 15T',            price: 120000 },
  { name: '합판마루',         aliases: ['합판바닥'],                                    workType: '마루공사', unit: '㎡', spec: '7T',                 price: 42000 },
  { name: 'SPC마루',          aliases: ['SPC'],                                         workType: '마루공사', unit: '㎡', spec: '석재 기반',           price: 58000 },
  { name: 'LVT마루',          aliases: ['LVT', '럭셔리비닐타일'],                       workType: '마루공사', unit: '㎡', spec: '고급 비닐',           price: 48000 },
  { name: '엔지니어드 우드',  aliases: ['엔지니어드'],                                  workType: '마루공사', unit: '㎡', spec: '프리미엄',             price: 145000 },
  { name: '장판',             aliases: ['모노륨', '엘장판'],                            workType: '마루공사', unit: '㎡', spec: 'LX 모노륨 / KCC 엘제이 2.2T',                price: 18000 },
  { name: '고급장판',         aliases: ['3T장판'],                                      workType: '마루공사', unit: '㎡', spec: '한솔 친환경 3T',           price: 32000 },
  { name: '데코타일',         aliases: ['LG데코', '장판타일'],                          workType: '마루공사', unit: '㎡', spec: '3T 친환경',           price: 32000 },
  { name: '계단마루',         aliases: ['계단바닥'],                                    workType: '마루공사', unit: '단', spec: '원목',                price: 95000 },
  { name: '몰탈 작업',        aliases: ['수평몰탈', '바닥몰탈'],                        workType: '마루공사', unit: '㎡', spec: '바닥 평탄화',         price: 18000 },

  // ─────────────────── 단열/방수 ───────────────────
  { name: '벽체단열',         aliases: ['단열공사', '열반사단열'],                      workType: '설비공사', unit: '㎡', spec: 'EPS 50T',             price: 28000 },
  { name: '천장단열',         aliases: [],                                              workType: '설비공사', unit: '㎡', spec: '',                   price: 25000 },
  { name: '바닥단열',         aliases: [],                                              workType: '설비공사', unit: '㎡', spec: 'XPS 30T',             price: 22000 },
  { name: '결로방지',         aliases: ['결로방지공사'],                                workType: '설비공사', unit: '㎡', spec: '단열필름',             price: 32000 },
  { name: '욕실 방수',        aliases: ['욕실방수', '방수공사'],                        workType: '설비공사', unit: '㎡', spec: '우레탄 2회',           price: 28000 },
  { name: '옥상 방수',        aliases: ['옥상방수'],                                    workType: '설비공사', unit: '㎡', spec: '우레탄',              price: 35000 },

  // ─────────────────── 가구/수납 ───────────────────
  { name: '붙박이장',         aliases: ['붙박이', '수납장'],                            workType: '가구공사', unit: 'm', spec: 'PET 마감',             price: 480000 },
  { name: '드레스룸',         aliases: ['드레스'],                                      workType: '가구공사', unit: 'm', spec: '전체 붙박이',         price: 520000 },
  { name: '현관 신발장',      aliases: ['신발장'],                                      workType: '가구공사', unit: 'm', spec: '천장형',               price: 420000 },
  { name: '화장대',           aliases: [],                                              workType: '가구공사', unit: 'EA', spec: '수납+거울',           price: 680000 },
  { name: 'TV장',             aliases: ['티비장', 'TV보드'],                            workType: '가구공사', unit: 'm', spec: '',                    price: 380000 },
  { name: '책장',             aliases: ['책꽂이'],                                      workType: '가구공사', unit: 'm', spec: '벽면형',               price: 320000 },
  { name: '수납벤치',         aliases: ['벤치'],                                        workType: '가구공사', unit: 'm', spec: '',                    price: 280000 },
  { name: '콘솔',             aliases: ['현관콘솔'],                                    workType: '가구공사', unit: 'EA', spec: '',                   price: 450000 },
  { name: '식탁',             aliases: ['주방식탁'],                                    workType: '가구공사', unit: 'EA', spec: '맞춤형',               price: 780000 },
  { name: '팬트리',           aliases: ['팬트리장', '팬트리수납'],                      workType: '가구공사', unit: 'm', spec: '',                    price: 580000 },
  { name: '아일랜드 테이블',  aliases: ['홈바테이블'],                                  workType: '가구공사', unit: '식', spec: '맞춤형',               price: 1280000 },

  // ─────────────────── 발코니/확장 ───────────────────
  { name: '발코니 확장',      aliases: ['거실확장', '베란다확장'],                      workType: '인테리어공사', unit: '평', spec: '전체 공사',      price: 380000 },
  { name: '발코니 타일',      aliases: ['베란다타일공사'],                              workType: '타일공사', unit: '㎡', spec: '',                   price: 75000 },
  { name: '창고 제작',        aliases: ['다용도실'],                                    workType: '목공사', unit: '식', spec: '수납형',               price: 780000 },

  // ─────────────────── 커튼/블라인드 ───────────────────
  { name: '커튼',             aliases: ['커텐', '암막커튼'],                            workType: '인테리어공사', unit: 'm', spec: '원단+봉 포함',    price: 125000 },
  { name: '롤블라인드',       aliases: ['롤스크린'],                                    workType: '인테리어공사', unit: 'EA', spec: '',                price: 95000 },
  { name: '허니콤 블라인드',  aliases: ['허니콤'],                                      workType: '인테리어공사', unit: 'EA', spec: '단열',             price: 180000 },
  { name: '우드블라인드',     aliases: ['우드'],                                        workType: '인테리어공사', unit: 'EA', spec: '원목',             price: 220000 },
  { name: '리넨 커튼',        aliases: ['린넨커튼'],                                    workType: '인테리어공사', unit: 'm', spec: '',                  price: 145000 },

  // ─────────────────── 전체 공사 범위 ───────────────────
  { name: '올수리',           aliases: ['풀리모델링', '전체리모델링'],                  workType: '인테리어공사', unit: '평', spec: '전체',           price: 1900000 },
  { name: '반리모델링',       aliases: ['부분리모델링', '부분수리'],                    workType: '인테리어공사', unit: '평', spec: '주요부만',        price: 1100000 },
  { name: '입주청소',         aliases: ['청소'],                                        workType: '인테리어공사', unit: '평', spec: '준공청소',         price: 18000 },
  { name: '정리/운반',        aliases: ['현장정리', '양중'],                            workType: '인테리어공사', unit: '식', spec: '',                 price: 250000 },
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
      if (ck === key) return { ...item, score: 100 }  // 완전일치 최우선
      if (ck.includes(key) && key.length >= 2) {
        const score = Math.round(key.length / ck.length * 95)
        if (!best || score > best.score) best = { ...item, score }
      } else if (key.includes(ck) && ck.length >= 2) {
        const score = Math.round(ck.length / key.length * 90)
        if (!best || score > best.score) best = { ...item, score }
      }
    }
  }
  return best
}
