import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { badgeClass } from '../utils/format'
import { projectProfitability, withVat, budgetUsagePct, budgetAlertLevel, docProfitability } from '../utils/finance'
import BudgetBadge, { BudgetBar } from '../components/BudgetBadge'
import { calcProjectProgress } from '../utils/progress'

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { get, fmt } = useData()
  const [tab, setTab] = useState('docs')
  const [showVat, setShowVat] = useState(false)
  const v = (amount) => withVat(amount, showVat)

  const projects = get('projects')
  const clients = get('clients')
  const documents = get('documents')
  const docExpenses = get('docExpenses')
  const finances = get('finances')
  const constructionSchedules = get('constructionSchedules') || []

  const p = projects.find(x => x.id === id)
  if (!p) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>프로젝트를 찾을 수 없습니다.</div>

  const c = clients.find(x => x.id === p.clientId) || {}
  const docs = documents.filter(d => d.projectId === id)

  // Payment status helper (탭 표시용)
  const getPayStatus = (docId) => {
    const all = docExpenses.filter(e => e.docId === docId && e.type === 'payStatus')
    return all.length > 0 ? (all[0].data || {}) : {}
  }

  // 수익성 — 공통 헬퍼 사용 (Finance/Dashboard와 일치)
  const prof = projectProfitability(id, documents, docExpenses, finances)
  const totalContract = prof.contract
  const totalConfIncome = prof.paidIn
  const totalBudget = prof.execution
  const totalPaid = prof.paidOut

  // 실이익 = 계약가 − 실행가 − 프로젝트 연결 Finance 지출 (= prof.realMargin)
  const planMargin = prof.planMargin
  const planMarginPct = prof.planMarginPct
  const realMargin = prof.realMargin
  const realMarginPct = totalContract > 0 ? Math.round(realMargin / totalContract * 100) : 0
  const usagePct = budgetUsagePct(totalBudget, prof.expenseLinked)
  const usageLevel = budgetAlertLevel(usagePct)

  const payLabels = ['계약금', '착수금', '중도금', '잔금']

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-outline" onClick={() => navigate('/projects')} style={{ padding: '8px 12px' }}>&#9664; 목록</button>
          <h2>{p.name}</h2>
          <span className={`badge ${badgeClass(p.status)}`}>{p.status}</span>
        </div>
      </div>

      <div className="project-info-grid">
        <div className="project-info-item"><div className="pi-label">고객명</div><div className="pi-value">{c.name || '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">연락처</div><div className="pi-value">{c.phone || '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">주소</div><div className="pi-value">{c.address || '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">유형</div><div className="pi-value">{p.type || '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">기간</div><div className="pi-value">{p.startDate || '-'} ~ {p.endDate || '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">면적</div><div className="pi-value">{p.area ? p.area + '평' : '-'}</div></div>
        <div className="project-info-item"><div className="pi-label">진행률 <span style={{ fontSize: 9, color: '#888', fontWeight: 400 }}>(자동)</span></div><div className="pi-value">{calcProjectProgress(p, constructionSchedules)}%</div></div>
      </div>

      {/* ── 수익성 위젯 ───────────────────────────── */}
      <div className="card" style={{ marginBottom: 16, border: usageLevel === 'over' ? '1.5px solid #111' : '1px solid #e5e5e5' }}>
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h3 style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 10 }}>
            수익성 요약
            {totalBudget > 0 && <BudgetBadge pct={usagePct} size="lg" showLabel />}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
              <input type="checkbox" checked={showVat} onChange={e => setShowVat(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#111' }} />
              VAT 포함
            </label>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/finance')}>자세히 보기 →</button>
          </div>
        </div>
        <div className="card-body" style={{ padding: '16px 20px' }}>
          {docs.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20 }}>
              견적서 없음 — 먼저 견적서를 작성하면 계약가·실행가가 집계됩니다.
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 14 }}>
                <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#737373', fontWeight: 600 }}>계약가 {showVat ? '(VAT포함)' : '(공급가액)'}</div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{fmt(v(totalContract))}원</div>
                </div>
                <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#737373', fontWeight: 600 }}>실행가 (예산)</div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{fmt(v(totalBudget))}원</div>
                </div>
                <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#737373', fontWeight: 600 }}>지출 누적</div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>
                    {prof.expenseLinked > 0 ? fmt(v(prof.expenseLinked)) + '원' : <span style={{ color: '#a3a3a3', fontSize: 13 }}>지출 없음</span>}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#737373', fontWeight: 600 }}>예상이익 <span style={{ fontSize: 10, color: '#a3a3a3' }}>(계약가−실행가)</span></div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {fmt(v(planMargin))}원
                    <span style={{ padding: '2px 8px', borderRadius: 10, background: planMarginPct >= 20 ? '#111' : planMarginPct >= 10 ? '#525252' : '#a3a3a3', color: '#fff', fontSize: 11 }}>{planMarginPct}%</span>
                  </div>
                </div>
                <div style={{ padding: '10px 12px', background: '#f5f5f5', border: '1.5px solid #111', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#111', fontWeight: 700 }}>실이익 <span style={{ fontSize: 10, color: '#525252', fontWeight: 500 }}>(계약가−실행가−지출)</span></div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {fmt(v(realMargin))}원
                    <span style={{ padding: '2px 8px', borderRadius: 10, background: realMarginPct >= 20 ? '#111' : realMarginPct >= 10 ? '#525252' : '#a3a3a3', color: '#fff', fontSize: 11 }}>{realMarginPct}%</span>
                  </div>
                </div>
                <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#737373', fontWeight: 600 }}>미수금 / 미지급</div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4, lineHeight: 1.6 }}>
                    받을 돈 {fmt(v(prof.receivable))}원<br/>
                    <span style={{ color: '#525252' }}>줄 돈 {fmt(v(prof.payable))}원</span>
                  </div>
                </div>
              </div>

              {/* 예산 사용률 프로그레스바 */}
              {totalBudget > 0 && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>예산 사용률</span>
                    <span style={{ fontWeight: 700 }}>
                      {fmt(prof.expenseLinked)} / {fmt(totalBudget)}원 ({usagePct}%)
                    </span>
                  </div>
                  <BudgetBar pct={usagePct} height={10} />
                  {usageLevel === 'over' && (
                    <div style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: '#111' }}>⚠ 예산 초과 — 실이익이 줄어들고 있습니다.</div>
                  )}
                  {usageLevel === 'warn' && (
                    <div style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: '#111' }}>⚠ 예산 90% 근접 — 남은 {fmt(Math.max(0, totalBudget - prof.expenseLinked))}원</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="project-detail-tabs">
        <button className={`pd-tab${tab === 'docs' ? ' active' : ''}`} onClick={() => setTab('docs')}>&#128203; 견적서 / 계약서</button>
        <button className={`pd-tab${tab === 'money' ? ' active' : ''}`} onClick={() => setTab('money')}>&#128176; 수입 / 지출</button>
      </div>

      {tab === 'docs' && (
        <div>
          {docs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>이 프로젝트에 작성된 문서가 없습니다.</div>
          ) : docs.map(d => {
            const margin = (d.conTotal || 0) - (d.exTotal || 0)
            return (
              <div key={d.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{d.number} - {d.workName || '-'}</div>
                    <div style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 4 }}>
                      소비자가: {fmt(d.conTotal)}원 | 실행가: {fmt(d.exTotal)}원 | 마진: {fmt(margin)}원 | {d.date || '-'}
                    </div>
                  </div>
                  <div className="btn-group">
                    <button className="btn btn-outline btn-sm" onClick={() => navigate(`/documents/${d.id}`)}>수정</button>
                    <button className="btn btn-outline btn-sm" onClick={() => navigate(`/expenses/${d.id}`)}>수입/지출</button>
                  </div>
                </div>
              </div>
            )
          })}
          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => navigate('/documents', { state: { projectId: id } })}>+ 이 프로젝트에 문서 작성</button>
          </div>
        </div>
      )}

      {tab === 'money' && (
        <div>
          <div className="expense-summary-grid" style={{ marginBottom: 20 }}>
            <div className="expense-summary-card"><div className="es-label">계약금액 {showVat ? '(VAT포함)' : '(공급가액)'}</div><div className="es-value">{fmt(v(totalContract))}원</div></div>
            <div className="expense-summary-card"><div className="es-label">입금확인</div><div className="es-value">{fmt(v(totalConfIncome))}원</div><div className="es-sub">미수금 {fmt(v(Math.max(0, totalContract - totalConfIncome)))}원</div></div>
            <div className="expense-summary-card"><div className="es-label">결제완료</div><div className="es-value">{fmt(v(totalPaid))}원</div><div className="es-sub">미결제 {fmt(v(Math.max(0, totalBudget - totalPaid)))}원</div></div>
            <div className={`expense-summary-card${totalConfIncome - totalPaid < 0 ? ' over' : ''}`}><div className="es-label">순이익(현금)</div><div className="es-value">{fmt(v(totalConfIncome - totalPaid))}원</div></div>
          </div>

          {docs.map(d => {
            const payStatus = getPayStatus(d.id)
            return (
              <div key={d.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-header">
                  <h3 style={{ fontSize: 14 }}>{d.number} - {d.workName || '-'}</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => navigate(`/expenses/${d.id}`)}>상세 관리</button>
                </div>
                <div className="card-body" style={{ padding: '12px 20px' }}>
                  <div style={{ marginBottom: 8 }}>
                    {['pay1', 'pay2', 'pay3', 'pay4'].map((k, i) => {
                      const ps = payStatus[k] || {}
                      return <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 12, fontSize: 12 }}>
                        {ps.confirmed ? '\u2705' : '\u2B1C'} {payLabels[i]}
                      </span>
                    })}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
