// 공정별 하자보수 책임기간 (건설산업기본법 시행령 별표4 및 업계 관행 기준)
// 인테리어 공사 기준으로 재구성. 법정 최소기간 이상으로 설정.
export const WARRANTY_BY_TRADE = [
  { trade: '철거공사',     period: '1년',  note: '구조 훼손 없는 범위' },
  { trade: '미장·방수공사', period: '3년',  note: '누수·균열 포함' },
  { trade: '타일공사',     period: '2년',  note: '탈락·크랙' },
  { trade: '석공사',       period: '2년',  note: '부착·파손' },
  { trade: '목공사',       period: '2년',  note: '변형·틈새' },
  { trade: '창호·샷시공사', period: '2년',  note: '작동·기밀' },
  { trade: '도장공사',     period: '1년',  note: '박리·변색' },
  { trade: '도배공사',     period: '1년',  note: '들뜸·이음' },
  { trade: '필름공사',     period: '1년',  note: '박리·기포' },
  { trade: '마루공사',     period: '2년',  note: '들뜸·수축' },
  { trade: '전기공사',     period: '3년',  note: '배선·조명기구 작동' },
  { trade: '설비공사(급배수)', period: '3년', note: '누수·배관' },
  { trade: '주방공사',     period: '2년',  note: '싱크·가구' },
  { trade: '욕실공사',     period: '2년',  note: '방수·배수' },
  { trade: '가구·붙박이',  period: '1년',  note: '변형·경첩' },
  { trade: '조명공사',     period: '1년',  note: '점등 불량' },
  { trade: '인테리어공사(일반)', period: '1년', note: '기타 마감재' },
]

// 계약서/문서 내 표준 고지문구
export const WARRANTY_NOTICE = [
  '하자보수 기간은 준공(검수 완료)일로부터 기산합니다.',
  '기간 내 통상 사용 범위의 하자에 한해 무상 보수합니다.',
  '천재지변, 사용자의 부주의·고의·과실, 사용자 임의 변경, 통상 수명에 따른 자연 마모는 제외합니다.',
  '하자 발생 시 사진과 함께 서면(문자·이메일 포함)으로 통지해야 합니다.',
]
