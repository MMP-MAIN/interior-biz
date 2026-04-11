import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { badgeClass } from '../utils/format'

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { get, fmt } = useData()
  const [tab, setTab] = useState('docs')

  const projects = get('projects')
  const clients = get('clients')
  const documents = get('documents')
  const docExpenses = get('docExpenses')

  const p = projects.find(x => x.id === id)
  if (!p) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>프로젝트를 찾을 수 없습니다.</div>

  const c = clients.find(x => x.id === p.clientId) || {}
  const docs = documents.filter(d => d.projectId === id)

  // Payment status helper
  const getPayStatus = (docId) => {
    const all = docExpenses.filter(e => e.docId === docId && e.type === 'payStatus')
    return all.length > 0 ? (all[0].data || {}) : {}
  }
  const getItemStatus = (docId) => {
    const all = docExpenses.filter(e => e.docId === docId && e.type === 'itemStatus')
    return all.length > 0 ? (all[0].data || {}) : {}
  }

  // Money calculations
  let totalContract = 0, totalConfIncome = 0, totalBudget = 0, totalPaid = 0
  docs.forEach(d => {
    const payStatus = getPayStatus(d.id)
    const itemStatus = getItemStatus(d.id)
    const ct = d.conTotal || 0
    let dConfIncome = 0
    ;['pay1', 'pay2', 'pay3', 'pay4'].forEach(k => {
      const pct = d[k] || 0
      const ps = payStatus[k] || {}
      const amt = ps.amount !== undefined ? Number(ps.amount) : Math.round(ct * pct / 100)
      if (ps.confirmed) dConfIncome += amt
    })
    const budget = (d.sections || []).reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + it.qty * ((it.exMat || 0) + (it.exLab || 0) + (it.exExp || 0)), 0), 0)
    let dPaid = 0
    ;(d.sections || []).forEach((sec, si) => {
      sec.items.forEach((it, ii) => {
        if ((itemStatus[si + '_' + ii] || {}).confirmed) dPaid += it.qty * ((it.exMat || 0) + (it.exLab || 0) + (it.exExp || 0))
      })
    })
    totalContract += ct; totalConfIncome += dConfIncome; totalBudget += budget; totalPaid += dPaid
  })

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
        <div className="project-info-item"><div className="pi-label">진행률</div><div className="pi-value">{p.progress || 0}%</div></div>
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
            <div className="expense-summary-card"><div className="es-label">계약금액</div><div className="es-value">{fmt(totalContract)}원</div></div>
            <div className="expense-summary-card"><div className="es-label">입금확인</div><div className="es-value">{fmt(totalConfIncome)}원</div><div className="es-sub">미수금 {fmt(totalContract - totalConfIncome)}원</div></div>
            <div className="expense-summary-card"><div className="es-label">결제완료</div><div className="es-value">{fmt(totalPaid)}원</div><div className="es-sub">미결제 {fmt(totalBudget - totalPaid)}원</div></div>
            <div className={`expense-summary-card${totalConfIncome - totalPaid < 0 ? ' over' : ''}`}><div className="es-label">순이익</div><div className="es-value">{fmt(totalConfIncome - totalPaid)}원</div></div>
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
