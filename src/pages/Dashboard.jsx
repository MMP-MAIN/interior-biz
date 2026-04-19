import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useAuth } from '../contexts/AuthContext'
import { docProfitability, withVat } from '../utils/finance'

export default function Dashboard() {
  const { get, fmt, modifiedInfo } = useData()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [showVat, setShowVat] = useState(false)
  const vatCalc = (amount) => withVat(amount, showVat)

  const projects = get('projects')
  const finances = get('finances')
  const schedules = get('schedules')
  const activities = get('activities')
  const documents = get('documents')
  const docExpenses = get('docExpenses')

  const activeProjects = projects.filter(p => ['설계', '시공', '마감'].includes(p.status))
  const now = new Date()
  const thisMonth = now.toISOString().slice(0, 7)

  // 이번달 수입·지출: Finance 등록 금액 기준 (중복합산 방지)
  const finIncome = finances.filter(f => f.type === 'income' && (f.date || '').startsWith(thisMonth)).reduce((s, f) => s + Number(f.amount || 0), 0)
  const finExpense = finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(thisMonth)).reduce((s, f) => s + Number(f.amount || 0), 0)
  const monthIncome = finIncome
  const monthExpense = finExpense

  // 미수금·미지급금 집계 (전체 문서 기준) — 공통 헬퍼 사용
  let totalReceivable = 0
  let totalPayable = 0
  documents.forEach(doc => {
    const s = docProfitability(doc, docExpenses)
    totalReceivable += s.receivable
    totalPayable += s.payable
  })

  // This week's schedule
  const today = new Date()
  const dayOfWeek = today.getDay()
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - dayOfWeek)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  const weekSchedules = schedules.filter(s => {
    const d = new Date(s.date)
    return d >= weekStart && d <= weekEnd
  }).sort((a, b) => a.date.localeCompare(b.date))

  // 월별 차트 (최근 6개월) - Finance 등록 수입·지출 기준
  const chartData = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const ym = d.toISOString().slice(0, 7)
    const fInc = finances.filter(f => f.type === 'income' && (f.date || '').startsWith(ym)).reduce((s, f) => s + Number(f.amount || 0), 0)
    const exp = finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(ym)).reduce((s, f) => s + Number(f.amount || 0), 0)
    chartData.push({ label: (d.getMonth() + 1) + '월', income: fInc, expense: exp })
  }
  const maxChart = Math.max(...chartData.map(c => Math.max(c.income, c.expense)), 1)

  const clients = get('clients')
  const getClient = (cid) => clients.find(c => c.id === cid) || {}

  return (
    <div>
      <div className="page-header">
        <h2>대시보드</h2>
        <span style={{ fontSize: 14, color: 'var(--gray-500)' }}>
          {now.getFullYear()}년 {now.getMonth() + 1}월 {now.getDate()}일
        </span>
      </div>

      <div className="quick-grid">
        <div className="quick-card" onClick={() => navigate('/documents')}>
          <span className="qc-icon">&#128203;</span>
          <div className="qc-title">견적서 작성</div>
          <div className="qc-sub">견적서/상세견적서/계약서</div>
        </div>
        <div className="quick-card" onClick={() => navigate('/projects')}>
          <span className="qc-icon">&#128100;&#128736;</span>
          <div className="qc-title">고객/프로젝트 등록</div>
          <div className="qc-sub">고객 + 프로젝트 한번에</div>
        </div>
        <div className="quick-card" onClick={() => navigate('/schedule')}>
          <span className="qc-icon">&#128197;</span>
          <div className="qc-title">일정 추가</div>
          <div className="qc-sub">시공/상담/미팅 일정</div>
        </div>
        <div className="quick-card" onClick={() => navigate('/finance')}>
          <span className="qc-icon">&#128176;</span>
          <div className="qc-title">수입/지출 등록</div>
          <div className="qc-sub">입금/수금/지출 기록</div>
        </div>
      </div>

      {/* 빈 상태 안내 */}
      {projects.length === 0 && documents.length === 0 && (
        <div style={{ padding: '16px 20px', marginBottom: 16, border: '1.5px dashed #111', borderRadius: 10, background: '#fafafa' }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>시작 가이드</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>
            1. <b>프로젝트</b>에서 고객·현장 등록 → 2. <b>새 문서</b>에서 견적서 작성 → 3. <b>수입/지출</b>에 금액 기록
          </div>
        </div>
      )}

      {/* VAT 토글 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '8px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <input type="checkbox" checked={showVat} onChange={e => setShowVat(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#111' }} />
          부가세(VAT 10%) 포함 표시
        </label>
        <span style={{ fontSize: 11, color: '#999' }}>{showVat ? 'VAT 포함 금액' : 'VAT 별도 (공급가액)'}</span>
      </div>

      <div className="stat-grid">
        <div className="stat-card blue">
          <div className="label">진행 중 프로젝트</div>
          <div className="value">{activeProjects.length}</div>
        </div>
        <div className="stat-card green">
          <div className="label">이번달 수입 {showVat ? '(VAT포함)' : '(공급가액)'}</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(vatCalc(monthIncome))}원</div>
        </div>
        <div className="stat-card orange">
          <div className="label">이번달 지출 {showVat ? '(VAT포함)' : '(공급가액)'}</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(vatCalc(monthExpense))}원</div>
        </div>
        <div className="stat-card">
          <div className="label">총 프로젝트</div>
          <div className="value">{projects.length}</div>
        </div>
      </div>

      {/* 미수금·미지급금 요약 (관리 알림) */}
      {(totalReceivable > 0 || totalPayable > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
          <div onClick={() => navigate('/finance')} style={{ cursor: 'pointer', padding: '14px 18px', background: '#fff', border: '1.5px solid #111', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: '#737373', fontWeight: 600 }}>받을 돈 (미수금)</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#111', marginTop: 2 }}>{fmt(vatCalc(totalReceivable))}원</div>
            </div>
            <span style={{ fontSize: 11, color: '#737373' }}>상세 보기 →</span>
          </div>
          <div onClick={() => navigate('/finance')} style={{ cursor: 'pointer', padding: '14px 18px', background: '#fafafa', border: '1.5px solid #d4d4d4', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: '#737373', fontWeight: 600 }}>줄 돈 (미지급)</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#111', marginTop: 2 }}>{fmt(vatCalc(totalPayable))}원</div>
            </div>
            <span style={{ fontSize: 11, color: '#737373' }}>상세 보기 →</span>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header"><h3>진행 중 프로젝트</h3></div>
          <div className="card-body">
            {activeProjects.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20 }}>진행 중인 프로젝트가 없습니다</div>
            ) : activeProjects.slice(0, 5).map(p => {
              const prog = Number(p.progress || 0)
              const color = prog >= 80 ? 'green' : prog >= 40 ? 'blue' : 'orange'
              return (
                <div key={p.id} style={{ marginBottom: 12, cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong style={{ fontSize: 14 }}>{p.name}</strong>
                    <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{prog}%</span>
                  </div>
                  <div className="progress-bar"><div className={`fill ${color}`} style={{ width: `${prog}%` }}></div></div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>이번 주 일정</h3></div>
          <div className="card-body">
            {weekSchedules.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20 }}>이번 주 일정이 없습니다</div>
            ) : weekSchedules.slice(0, 5).map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10, padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <span style={{ fontSize: 12, color: 'var(--gray-500)', minWidth: 80 }}>{s.date}</span>
                <span className={`badge badge-${s.category === '시공' ? 'blue' : 'gray'}`}>{s.category}</span>
                <span style={{ fontSize: 14 }}>{s.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
        <div className="card">
          <div className="card-header"><h3>월별 매출</h3></div>
          <div className="card-body">
            <div style={{ height: 200, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              {chartData.map((c, i) => (
                <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 2, justifyContent: 'center', alignItems: 'flex-end', height: 160 }}>
                    <div style={{ width: '40%', background: '#111', borderRadius: '4px 4px 0 0', height: `${(c.income / maxChart) * 100}%`, minHeight: 2 }}></div>
                    <div style={{ width: '40%', background: '#ddd', borderRadius: '4px 4px 0 0', height: `${(c.expense / maxChart) * 100}%`, minHeight: 2 }}></div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--gray-500)', marginTop: 4 }}>{c.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>최근 활동</h3></div>
          <div className="card-body">
            {activities.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20 }}>활동 기록이 없습니다</div>
            ) : activities.slice(0, 8).map((a, i) => {
              // Parse [name] prefix
              const match = (a.text || '').match(/^\[(.+?)\]\s*(.*)/)
              const who = match ? match[1] : ''
              const what = match ? match[2] : a.text
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--gray-100)', fontSize: 13 }}>
                  {who && <span style={{ background: '#111', color: '#fff', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{who}</span>}
                  <span style={{ flex: 1 }}>{what}</span>
                  <span style={{ color: 'var(--gray-400)', fontSize: 11, whiteSpace: 'nowrap' }}>
                    {a.date ? new Date(a.date).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
