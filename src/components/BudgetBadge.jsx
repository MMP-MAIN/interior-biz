import { budgetAlertLevel } from '../utils/finance'

// 예산 사용률 경고 뱃지 — 흑백 전용 (회색 농도만)
// level: none(0~89) 연회색 / warn(90~99) 회색+진한테두리 / over(100+) 검정배경 흰글자
export default function BudgetBadge({ pct, size = 'sm', showLabel = false }) {
  const level = budgetAlertLevel(pct)
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: size === 'lg' ? '4px 10px' : '2px 8px',
    borderRadius: 10,
    fontSize: size === 'lg' ? 12 : 11,
    fontWeight: 700,
    whiteSpace: 'nowrap',
    lineHeight: 1.4,
  }
  if (level === 'over') {
    return <span style={{ ...base, background: '#111', color: '#fff', border: '1px solid #111' }}>
      ⚠ 예산 초과 {pct}%
    </span>
  }
  if (level === 'warn') {
    return <span style={{ ...base, background: '#e5e5e5', color: '#111', border: '1.5px solid #111' }}>
      ⚠ {showLabel ? '예산 근접 ' : ''}{pct}%
    </span>
  }
  return <span style={{ ...base, background: '#fafafa', color: '#525252', border: '1px solid #d4d4d4' }}>
    {pct}%
  </span>
}

// 프로그레스바 — 흑백, 90% 이상 진한 색조
export function BudgetBar({ pct, height = 8 }) {
  const level = budgetAlertLevel(pct)
  const clamped = Math.min(100, Math.max(0, pct))
  const fillColor = level === 'over' ? '#111' : level === 'warn' ? '#525252' : '#737373'
  const trackStyle = {
    width: '100%',
    height,
    background: '#f5f5f5',
    border: level === 'over' ? '1.5px solid #111' : '1px solid #e5e5e5',
    borderRadius: height / 2,
    overflow: 'hidden',
    position: 'relative',
  }
  const fillStyle = {
    width: clamped + '%',
    height: '100%',
    background: fillColor,
    transition: 'width .25s ease',
  }
  return (
    <div style={trackStyle}>
      <div style={fillStyle}></div>
    </div>
  )
}
