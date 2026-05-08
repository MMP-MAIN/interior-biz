// 한국 인테리어 업계 표준 자재 카탈로그
// 2025-2026 시장가 기준 — 공급가는 B2B 가격대, 소비자가는 시공·부자재·마진 포함 추정
// 실제 거래처 단가는 거래량·지역에 따라 ±20% 변동
// price 단위: 원

export const CATALOG = [
  // ─────────────────── 바닥재 — 강마루 ───────────────────
  { cat: '바닥재', brand: 'LX하우시스', product: '지인 강마루 카리스', spec: 'H73 / 8mm / 다양한 컬러', unit: '㎡', supply: 38000, consumer: 65000, workType: '마루공사', note: '국산 1위 브랜드, 가성비' },
  { cat: '바닥재', brand: 'LX하우시스', product: '지인 강마루 데커스', spec: 'D시리즈 / 8mm', unit: '㎡', supply: 45000, consumer: 78000, workType: '마루공사', note: '고급형, 무늬 자연스러움' },
  { cat: '바닥재', brand: '동화자연마루', product: '나투스진 강마루', spec: 'W7·W9 / 8mm', unit: '㎡', supply: 42000, consumer: 72000, workType: '마루공사', note: '내열·내구성 우수' },
  { cat: '바닥재', brand: '이건창호', product: '카리스 강마루', spec: 'H시리즈 / 8mm', unit: '㎡', supply: 35000, consumer: 60000, workType: '마루공사', note: '대중적 선택' },
  { cat: '바닥재', brand: '한솔홈데코', product: '센스데코 강마루', spec: '8mm SPC형', unit: '㎡', supply: 33000, consumer: 58000, workType: '마루공사', note: '습기 강함' },
  { cat: '바닥재', brand: '풍산마루', product: '풍산 강마루', spec: '8mm 일반', unit: '㎡', supply: 28000, consumer: 50000, workType: '마루공사', note: '저가형' },

  // ─────────────────── 바닥재 — 원목·SPC·LVT ───────────────────
  { cat: '바닥재', brand: '구정마루', product: '구정 원목마루', spec: '15T 천연원목', unit: '㎡', supply: 95000, consumer: 145000, workType: '마루공사', note: '프리미엄' },
  { cat: '바닥재', brand: '동화자연', product: '나투스 클릭 SPC', spec: '5mm SPC 클릭', unit: '㎡', supply: 35000, consumer: 58000, workType: '마루공사', note: '욕실/주방 OK' },
  { cat: '바닥재', brand: 'LX하우시스', product: '지인 LVT 데코타일', spec: '3mm', unit: '㎡', supply: 22000, consumer: 38000, workType: '마루공사', note: '상업공간 多' },
  { cat: '바닥재', brand: 'KCC글라스', product: '데코타일 어반', spec: '3mm', unit: '㎡', supply: 20000, consumer: 35000, workType: '마루공사', note: '' },

  // ─────────────────── 바닥재 — 장판 ───────────────────
  { cat: '바닥재', brand: 'LX하우시스', product: '지인 모노륨', spec: '2.2T', unit: '㎡', supply: 9000, consumer: 18000, workType: '마루공사', note: '국민 장판' },
  { cat: '바닥재', brand: 'KCC글라스', product: '엘제이장판', spec: '2.2T', unit: '㎡', supply: 9500, consumer: 18000, workType: '마루공사', note: '' },
  { cat: '바닥재', brand: '한솔홈데코', product: '센스 모노륨', spec: '3T 친환경', unit: '㎡', supply: 16000, consumer: 32000, workType: '마루공사', note: '두꺼운 친환경' },

  // ─────────────────── 벽지 ───────────────────
  { cat: '벽지', brand: 'LG지인', product: '실크벽지 V시리즈', spec: '폭 1.06m', unit: '㎡', supply: 9000, consumer: 18000, workType: '도배공사', note: '실크 표준' },
  { cat: '벽지', brand: 'LG지인', product: '실크벽지 프리미엄', spec: '베스띠/오트 시리즈', unit: '㎡', supply: 13000, consumer: 24000, workType: '도배공사', note: '고급 텍스처' },
  { cat: '벽지', brand: '신한벽지', product: '실크벽지 메타시리즈', spec: '1.06m', unit: '㎡', supply: 8500, consumer: 16500, workType: '도배공사', note: '국산 가성비' },
  { cat: '벽지', brand: '개나리벽지', product: '실크벽지 갈락', spec: '1.06m', unit: '㎡', supply: 8000, consumer: 16000, workType: '도배공사', note: '저가 실크' },
  { cat: '벽지', brand: 'LG지인', product: '합지벽지', spec: '광폭', unit: '㎡', supply: 4500, consumer: 9500, workType: '도배공사', note: '월세/임대' },
  { cat: '벽지', brand: '신한벽지', product: '친환경 소이실크', spec: '저VOC', unit: '㎡', supply: 14000, consumer: 26000, workType: '도배공사', note: '신혼·아이방' },

  // ─────────────────── 타일 ───────────────────
  { cat: '타일', brand: 'LX하우시스 바스리움', product: '욕실 벽타일', spec: '300x600 무광', unit: '㎡', supply: 28000, consumer: 75000, workType: '타일공사', note: '국산 1위' },
  { cat: '타일', brand: 'LX하우시스 바스리움', product: '욕실 바닥타일', spec: '300x300 논슬립', unit: '㎡', supply: 32000, consumer: 85000, workType: '타일공사', note: '욕실 바닥 표준' },
  { cat: '타일', brand: '한솔케미칼', product: '폴리싱 포세린', spec: '600x600 광택', unit: '㎡', supply: 38000, consumer: 95000, workType: '타일공사', note: '거실 바닥' },
  { cat: '타일', brand: '동서타일', product: '대형 포세린', spec: '600x1200', unit: '㎡', supply: 65000, consumer: 165000, workType: '타일공사', note: '프리미엄 거실' },
  { cat: '타일', brand: 'IRIS (이태리)', product: '수입 포세린', spec: '600x1200 광택', unit: '㎡', supply: 95000, consumer: 220000, workType: '타일공사', note: '수입 고급' },
  { cat: '타일', brand: '이산타일', product: '주방 모자이크', spec: '300x300 모자이크', unit: '㎡', supply: 45000, consumer: 130000, workType: '타일공사', note: '주방 백스플래시' },
  { cat: '타일', brand: '동성타일', product: '현관 포세린', spec: '600x600 무광', unit: '㎡', supply: 35000, consumer: 95000, workType: '타일공사', note: '현관 표준' },

  // ─────────────────── 도장 (페인트) ───────────────────
  { cat: '도장', brand: '노루페인트', product: '순앤수 친환경', spec: '4L / 수성', unit: 'L', supply: 13000, consumer: 22000, workType: '도장공사', note: '국산 친환경 1위' },
  { cat: '도장', brand: '삼화페인트', product: '홈앤시티 수성', spec: '4L', unit: 'L', supply: 11000, consumer: 18000, workType: '도장공사', note: '대중 가성비' },
  { cat: '도장', brand: '던에드워드', product: 'EVERSHIELD 수성', spec: '4L 수입', unit: 'L', supply: 32000, consumer: 55000, workType: '도장공사', note: '미국 수입 프리미엄' },
  { cat: '도장', brand: '벤자민무어', product: 'AURA 수성', spec: '3.78L 수입', unit: 'L', supply: 38000, consumer: 65000, workType: '도장공사', note: '수입 최고급' },
  { cat: '도장', brand: '노루페인트', product: '수퍼유광 우레탄', spec: '문짝·가구용', unit: '㎡', supply: 8500, consumer: 18000, workType: '도장공사', note: '내구성' },

  // ─────────────────── 창호·샷시 ───────────────────
  { cat: '창호', brand: 'LX하우시스', product: '지인 수퍼세이브 5', spec: 'PVC 시스템창호 / 24mm 복층', unit: '㎡', supply: 220000, consumer: 380000, workType: '창호공사', note: '단열등급 1' },
  { cat: '창호', brand: 'LX하우시스', product: '지인 수퍼세이브 7', spec: 'PVC / 36mm 삼중', unit: '㎡', supply: 280000, consumer: 460000, workType: '창호공사', note: '프리미엄 단열' },
  { cat: '창호', brand: 'KCC글라스', product: '클렌즈투', spec: 'PVC / 24mm 복층 로이', unit: '㎡', supply: 230000, consumer: 390000, workType: '창호공사', note: '국산 표준' },
  { cat: '창호', brand: '이건창호', product: 'EAGON 시스템창', spec: 'AL+PVC 하이브리드', unit: '㎡', supply: 320000, consumer: 520000, workType: '창호공사', note: '고급형' },
  { cat: '창호', brand: '한화L&C', product: '한화 시스템창호', spec: 'PVC / 24mm 복층', unit: '㎡', supply: 200000, consumer: 350000, workType: '창호공사', note: '가성비' },
  { cat: '창호', brand: '필로브', product: '독일식 시스템창호', spec: '70mm / 삼중', unit: '㎡', supply: 450000, consumer: 720000, workType: '창호공사', note: '수입 최고급' },

  // ─────────────────── 도어 (방문) ───────────────────
  { cat: '도어', brand: '영림임업', product: 'ABS 멤브레인 도어', spec: '900x2100 표준', unit: 'EA', supply: 180000, consumer: 280000, workType: '목공사', note: '국산 표준' },
  { cat: '도어', brand: '예림임업', product: 'ABS 도어', spec: '900x2100', unit: 'EA', supply: 165000, consumer: 260000, workType: '목공사', note: '대중적' },
  { cat: '도어', brand: '우딘', product: '슬라이딩 도어', spec: '레일 포함', unit: 'EA', supply: 380000, consumer: 580000, workType: '목공사', note: '거실/주방 분리' },
  { cat: '도어', brand: '예다지', product: '히든 도어 (매립)', spec: '프레임리스', unit: 'EA', supply: 480000, consumer: 720000, workType: '목공사', note: '디자인 고급' },
  { cat: '도어', brand: '한솔홈데코', product: '강화유리 슬라이딩', spec: '8mm 강화유리', unit: 'EA', supply: 420000, consumer: 620000, workType: '목공사', note: '거실 중문' },

  // ─────────────────── 주방가구 ───────────────────
  { cat: '주방', brand: '한샘', product: '키친바흐 PET', spec: 'PET 도장 / 표준', unit: 'm', supply: 480000, consumer: 720000, workType: '주방공사', note: '대형 1위' },
  { cat: '주방', brand: '한샘', product: '유로 6000', spec: '하이그로시 / 프리미엄', unit: 'm', supply: 620000, consumer: 920000, workType: '주방공사', note: '고급형' },
  { cat: '주방', brand: '에넥스', product: '에넥스 키친', spec: 'PET 표준', unit: 'm', supply: 420000, consumer: 650000, workType: '주방공사', note: '대중적' },
  { cat: '주방', brand: '리바트', product: '리바트 키친', spec: 'PET·LPM', unit: 'm', supply: 450000, consumer: 680000, workType: '주방공사', note: '현대 계열' },
  { cat: '주방', brand: '인 데일리', product: '인 데일리 키친', spec: 'PET 표준', unit: 'm', supply: 380000, consumer: 580000, workType: '주방공사', note: '가성비' },
  { cat: '주방', brand: '라이프키친', product: '라이프 키친', spec: 'PET 보급형', unit: 'm', supply: 320000, consumer: 480000, workType: '주방공사', note: '저가' },

  // ─────────────────── 상판 ───────────────────
  { cat: '상판', brand: '한화L&C', product: '하넥스 인조대리석', spec: '13mm 엔지니어드', unit: 'm', supply: 180000, consumer: 280000, workType: '주방공사', note: '국산 표준' },
  { cat: '상판', brand: 'LX하우시스', product: '하이막스 인조대리석', spec: '12mm', unit: 'm', supply: 220000, consumer: 320000, workType: '주방공사', note: '국산 1위' },
  { cat: '상판', brand: '실레스톤', product: '실레스톤 세라믹', spec: '12mm 수입', unit: 'm', supply: 380000, consumer: 520000, workType: '주방공사', note: '스페인 수입' },
  { cat: '상판', brand: '덱톤', product: '덱톤 세라믹', spec: '12mm 수입', unit: 'm', supply: 420000, consumer: 580000, workType: '주방공사', note: '프리미엄 수입' },
  { cat: '상판', brand: '천연석', product: '화강석 상판', spec: '20mm 천연', unit: 'm', supply: 280000, consumer: 420000, workType: '주방공사', note: '천연석' },

  // ─────────────────── 욕실 — 위생도기 ───────────────────
  { cat: '욕실', brand: '대림바스', product: 'CC-700 양변기', spec: '일체형', unit: 'EA', supply: 180000, consumer: 280000, workType: '욕실공사', note: '국산 1위' },
  { cat: '욕실', brand: '대림바스', product: 'CC-303 비데일체형', spec: '스마트 비데', unit: 'EA', supply: 480000, consumer: 720000, workType: '욕실공사', note: '프리미엄' },
  { cat: '욕실', brand: '아메리칸스탠다드', product: '아카시아 양변기', spec: '일체형 미국식', unit: 'EA', supply: 320000, consumer: 480000, workType: '욕실공사', note: '수입 고급' },
  { cat: '욕실', brand: 'TOTO', product: '토토 양변기', spec: 'CW762 일체형', unit: 'EA', supply: 580000, consumer: 850000, workType: '욕실공사', note: '일본 최고급' },
  { cat: '욕실', brand: '계림요업', product: '계림 양변기', spec: '일반형', unit: 'EA', supply: 130000, consumer: 220000, workType: '욕실공사', note: '저가 대중' },

  { cat: '욕실', brand: '대림바스', product: '세면기 일체형', spec: 'CC시리즈', unit: 'EA', supply: 140000, consumer: 220000, workType: '욕실공사', note: '국산 표준' },
  { cat: '욕실', brand: '아메리칸스탠다드', product: '탑볼 세면기', spec: '카운터 위', unit: 'EA', supply: 220000, consumer: 320000, workType: '욕실공사', note: '디자인 세면기' },

  // ─────────────────── 욕실 — 수전 ───────────────────
  { cat: '수전', brand: '대림수전', product: '욕실 해바라기 수전', spec: '벽부형', unit: 'EA', supply: 120000, consumer: 180000, workType: '욕실공사', note: '국산 표준' },
  { cat: '수전', brand: 'KOHLER (콜러)', product: '콜러 해바라기', spec: '수입 프리미엄', unit: 'EA', supply: 280000, consumer: 420000, workType: '욕실공사', note: '미국 수입' },
  { cat: '수전', brand: 'GROHE (그로헤)', product: '그로헤 욕실 수전', spec: '독일 수입', unit: 'EA', supply: 320000, consumer: 480000, workType: '욕실공사', note: '독일 수입' },
  { cat: '수전', brand: '대림수전', product: '주방 수전', spec: '냉온수 일체', unit: 'EA', supply: 85000, consumer: 130000, workType: '주방공사', note: '주방 표준' },

  // ─────────────────── 조명 ───────────────────
  { cat: '조명', brand: '필립스', product: 'LED 다운라이트', spec: '4인치 8W COB', unit: '개', supply: 18000, consumer: 35000, workType: '조명공사', note: '수입 1위' },
  { cat: '조명', brand: '오스람', product: 'LED 다운라이트', spec: '4인치 9W', unit: '개', supply: 16000, consumer: 32000, workType: '조명공사', note: '독일 수입' },
  { cat: '조명', brand: '동성라이팅', product: 'LED 다운라이트', spec: '4인치 COB 국산', unit: '개', supply: 8500, consumer: 18000, workType: '조명공사', note: '국산 가성비' },
  { cat: '조명', brand: '비츠', product: '디자인 펜던트', spec: '식탁용', unit: 'EA', supply: 85000, consumer: 145000, workType: '조명공사', note: '디자인 조명' },
  { cat: '조명', brand: '루이스폴센', product: 'PH5 펜던트', spec: '수입 디자이너', unit: 'EA', supply: 380000, consumer: 580000, workType: '조명공사', note: '덴마크 명품' },
  { cat: '조명', brand: '필립스', product: 'LED 거실등', spec: '60W 직부형', unit: 'EA', supply: 95000, consumer: 165000, workType: '조명공사', note: '거실 메인' },

  // ─────────────────── 전기 (스위치·콘센트) ───────────────────
  { cat: '전기', brand: '르그랑', product: '르그랑 스위치', spec: '3구 모듈러', unit: '개', supply: 12000, consumer: 28000, workType: '전기공사', note: '프랑스 수입' },
  { cat: '전기', brand: '슈나이더', product: '아베프로 스위치', spec: '3구', unit: '개', supply: 11000, consumer: 25000, workType: '전기공사', note: '수입' },
  { cat: '전기', brand: '동양스위치', product: '동양 스위치', spec: '3구 국산', unit: '개', supply: 6500, consumer: 14000, workType: '전기공사', note: '국산 표준' },
  { cat: '전기', brand: '풍전스위치', product: '풍전 스위치', spec: '3구', unit: '개', supply: 5800, consumer: 12000, workType: '전기공사', note: '국산 가성비' },
  { cat: '전기', brand: '르그랑', product: '르그랑 콘센트', spec: '매립', unit: '개', supply: 14000, consumer: 32000, workType: '전기공사', note: '디자인' },
  { cat: '전기', brand: '동양', product: 'USB 콘센트', spec: '듀얼 USB+220V', unit: '개', supply: 32000, consumer: 65000, workType: '전기공사', note: 'USB 충전' },

  // ─────────────────── 인테리어 필름 ───────────────────
  { cat: '필름', brand: '현대L&C', product: '보닥 (Bodaq)', spec: '인테리어 필름', unit: '㎡', supply: 8500, consumer: 18000, workType: '필름공사', note: '국산 1위' },
  { cat: '필름', brand: 'LX하우시스', product: 'Z:IN 인테리어필름', spec: '국산', unit: '㎡', supply: 9000, consumer: 18000, workType: '필름공사', note: '국산 표준' },
  { cat: '필름', brand: '3M', product: '다이노크 필름', spec: '수입', unit: '㎡', supply: 15000, consumer: 28000, workType: '필름공사', note: '미국 수입 프리미엄' },
  { cat: '필름', brand: '한국3M', product: 'DI-NOC 라피', spec: '나무무늬', unit: '㎡', supply: 13000, consumer: 25000, workType: '필름공사', note: '리얼 우드 텍스처' },

  // ─────────────────── 단열·방수 ───────────────────
  { cat: '단열', brand: '벽산', product: '벽산 글라스울', spec: '50T R-19', unit: '㎡', supply: 8000, consumer: 18000, workType: '설비공사', note: '벽체 단열' },
  { cat: '단열', brand: '금강고려화학', product: '금강 EPS', spec: '50T 비드법', unit: '㎡', supply: 6500, consumer: 14000, workType: '설비공사', note: '저가 단열' },
  { cat: '방수', brand: 'KCC', product: 'KCC 우레탄 방수', spec: '욕실용 2회', unit: '㎡', supply: 9500, consumer: 22000, workType: '설비공사', note: '욕실 표준' },
  { cat: '방수', brand: '노루페인트', product: '아쿠아블록', spec: '시멘트계 방수', unit: '㎡', supply: 8000, consumer: 18000, workType: '설비공사', note: '발코니' },

  // ─────────────────── 가구 (붙박이) ───────────────────
  { cat: '가구', brand: '한샘', product: '붙박이장 PET', spec: '슬라이딩 도어', unit: 'm', supply: 380000, consumer: 580000, workType: '가구공사', note: '한샘 표준' },
  { cat: '가구', brand: '리바트', product: '드레스룸', spec: 'PET 시스템', unit: 'm', supply: 420000, consumer: 620000, workType: '가구공사', note: '드레스룸 시스템' },
  { cat: '가구', brand: '에넥스', product: '신발장 키큰장', spec: '천장형', unit: 'm', supply: 280000, consumer: 420000, workType: '가구공사', note: '현관 신발장' },
  { cat: '가구', brand: '자체 제작', product: '맞춤 붙박이', spec: 'MDF + UV 도장', unit: 'm', supply: 250000, consumer: 420000, workType: '가구공사', note: '인테리어 업체 제작' },

  // ─────────────────── 후드·환기 ───────────────────
  { cat: '주방', brand: 'LG전자', product: '오브제 슬라이드 후드', spec: 'BBA60', unit: 'EA', supply: 380000, consumer: 580000, workType: '주방공사', note: '프리미엄 후드' },
  { cat: '주방', brand: '하츠', product: '하츠 후드', spec: '슬라이드형', unit: 'EA', supply: 220000, consumer: 380000, workType: '주방공사', note: '국산 1위' },
  { cat: '주방', brand: '리홈', product: '리홈 후드', spec: '벽부형', unit: 'EA', supply: 180000, consumer: 320000, workType: '주방공사', note: '대중적' },
]

// 카테고리 목록
export const CATALOG_CATEGORIES = [
  { key: 'all', label: '전체' },
  { key: '바닥재', label: '바닥재' },
  { key: '벽지', label: '벽지' },
  { key: '타일', label: '타일' },
  { key: '도장', label: '도장' },
  { key: '창호', label: '창호' },
  { key: '도어', label: '도어' },
  { key: '주방', label: '주방' },
  { key: '상판', label: '상판' },
  { key: '욕실', label: '욕실' },
  { key: '수전', label: '수전' },
  { key: '조명', label: '조명' },
  { key: '전기', label: '전기' },
  { key: '필름', label: '필름' },
  { key: '단열', label: '단열' },
  { key: '방수', label: '방수' },
  { key: '가구', label: '가구' },
]
