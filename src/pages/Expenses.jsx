import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'

export default function Expenses() {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { get, set, fmt } = useData()
  const { showToast } = useToast()

  const documents = get('documents')
  const docExpenses = get('docExpenses')
  const clients = get('clients')

  const [selectedDocId, setSelectedDocId] = useState(docId || '')
  const [showVat, setShowVat] = useState(false)
  const v = (amount) => showVat ? amount + Math.round(amount * 0.1) : amount
  const doc = documents.find(d => d.id === selectedDocId)

  // Payment status helpers
  const getPayStatus = () => {
    const item = docExpenses.find(e => e.docId === selectedDocId && e.type === 'payStatus')
    return item ? (item.data || {}) : {}
  }
  const getItemStatus = () => {
    const item = docExpenses.find(e => e.docId === selectedDocId && e.type === 'itemStatus')
    return item ? (item.data || {}) : {}
  }

  const updatePayStatus = (key, field, value) => {
    const all = [...docExpenses]
    let idx = all.findIndex(e => e.docId === selectedDocId && e.type === 'payStatus')
    if (idx < 0) { all.push({ docId: selectedDocId, type: 'payStatus', data: {} }); idx = all.length - 1 }
    const data = { ...(all[idx].data || {}) }
    data[key] = { ...(data[key] || {}), [field]: value }
    all[idx] = { ...all[idx], data }
    set('docExpenses', all)
  }

  const updateItemStatus = (key, field, value) => {
    const all = [...docExpenses]
    let idx = all.findIndex(e => e.docId === selectedDocId && e.type === 'itemStatus')
    if (idx < 0) { all.push({ docId: selectedDocId, type: 'itemStatus', data: {} }); idx = all.length - 1 }
    const data = { ...(all[idx].data || {}) }
    data[key] = { ...(data[key] || {}), [field]: value }
    all[idx] = { ...all[idx], data }
    set('docExpenses', all)
  }

  if (!selectedDocId || !doc) {
    return (
      <div>
        <div className="page-header"><h2>수입/지출 관리</h2></div>
        <div className="card"><div className="card-body">
          <div className="form-group"><label>문서 선택</label>
            <select value={selectedDocId} onChange={e => { setSelectedDocId(e.target.value); if (e.target.value) navigate(`/expenses/${e.target.value}`, { replace: true }) }}>
              <option value="">-- 문서를 선택하세요 --</option>
              {documents.map(d => <option key={d.id} value={d.id}>{d.number} - {d.workName || '-'}</option>)}
            </select>
          </div>
          {documents.length === 0 && <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>먼저 견적서를 작성해주세요.</div>}
        </div></div>
      </div>
    )
  }

  const payStatus = getPayStatus()
  const itemStatus = getItemStatus()
  const ct = doc.conTotal || 0
  const payLabels = ['계약금', '착수금', '중도금', '잔금']
  const payKeys = ['pay1', 'pay2', 'pay3', 'pay4']

  let totalIncome = 0
  payKeys.forEach(k => {
    const ps = payStatus[k] || {}
    const pct = doc[k] || 0
    const amt = ps.amount !== undefined ? Number(ps.amount) : Math.round(ct * pct / 100)
    if (ps.confirmed) totalIncome += amt
  })

  let totalExpense = 0
  ;(doc.sections || []).forEach((sec, si) => {
    sec.items.forEach((it, ii) => {
      const key = `${si}_${ii}`
      if ((itemStatus[key] || {}).confirmed) {
        totalExpense += Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0))
      }
    })
  })

  const budget = (doc.sections || []).reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)), 0), 0)

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2>수입/지출 관리</h2>
          <span className="badge badge-blue">{doc.number}</span>
        </div>
        <select style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }} value={selectedDocId} onChange={e => { setSelectedDocId(e.target.value); navigate(`/expenses/${e.target.value}`, { replace: true }) }}>
          {documents.map(d => <option key={d.id} value={d.id}>{d.number} - {d.workName || '-'}</option>)}
        </select>
      </div>

      {/* VAT 토글 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '8px 14px', background: '#fffbe6', border: '1px solid #ffe58f', borderRadius: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <input type="checkbox" checked={showVat} onChange={e => setShowVat(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#111' }} />
          부가세(VAT 10%) 포함 표시
        </label>
        <span style={{ fontSize: 11, color: '#999' }}>{showVat ? 'VAT 포함 금액' : 'VAT 별도 (공급가액)'}</span>
      </div>

      <div className="expense-summary-grid">
        <div className="expense-summary-card"><div className="es-label">계약금액 {showVat ? '(VAT포함)' : '(공급가액)'}</div><div className="es-value">{fmt(v(ct))}원</div></div>
        <div className="expense-summary-card"><div className="es-label">입금확인</div><div className="es-value">{fmt(v(totalIncome))}원</div><div className="es-sub">미수금 {fmt(v(ct - totalIncome))}원</div></div>
        <div className="expense-summary-card"><div className="es-label">결제완료</div><div className="es-value">{fmt(v(totalExpense))}원</div><div className="es-sub">미결제 {fmt(v(budget - totalExpense))}원</div></div>
        <div className={`expense-summary-card${totalIncome - totalExpense < 0 ? ' over' : ''}`}><div className="es-label">순이익</div><div className="es-value">{fmt(v(totalIncome - totalExpense))}원</div></div>
      </div>

      {/* Income tracking */}
      <div className="card">
        <div className="card-header"><h3>&#128176; 수입 (입금 관리)</h3></div>
        <div className="card-body">
          <table>
            <thead><tr><th>단계</th><th>비율</th><th>금액</th><th>입금일</th><th>확인</th></tr></thead>
            <tbody>
              {payKeys.map((k, i) => {
                const pct = doc[k] || 0
                const ps = payStatus[k] || {}
                const amt = ps.amount !== undefined ? Number(ps.amount) : Math.round(ct * pct / 100)
                return (
                  <tr key={k}>
                    <td><strong>{payLabels[i]}</strong></td>
                    <td>{pct}%</td>
                    <td><input type="number" value={amt} onChange={e => updatePayStatus(k, 'amount', Number(e.target.value))} style={{ width: 120, textAlign: 'right', padding: '6px 8px', border: '1px solid var(--gray-200)', borderRadius: 6 }} /></td>
                    <td><input type="date" value={ps.date || ''} onChange={e => updatePayStatus(k, 'date', e.target.value)} style={{ padding: '6px 8px', border: '1px solid var(--gray-200)', borderRadius: 6 }} /></td>
                    <td><input type="checkbox" checked={!!ps.confirmed} onChange={e => updatePayStatus(k, 'confirmed', e.target.checked)} style={{ width: 20, height: 20, accentColor: '#111' }} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expense tracking */}
      <div className="card">
        <div className="card-header"><h3>&#128179; 지출 (결제 관리)</h3></div>
        <div className="card-body">
          {(doc.sections || []).map((sec, si) => (
            <div key={si} style={{ marginBottom: 16 }}>
              <h4 style={{ fontSize: 14, padding: '8px 12px', background: 'var(--gray-100)', borderRadius: 6, marginBottom: 8 }}>{sec.workType} ({sec.area})</h4>
              <table>
                <thead><tr><th>품명</th><th>실행금액</th><th>결제일</th><th>결제확인</th></tr></thead>
                <tbody>
                  {sec.items.map((it, ii) => {
                    const key = `${si}_${ii}`
                    const is = itemStatus[key] || {}
                    const exAmt = Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0))
                    return (
                      <tr key={ii}>
                        <td>{it.name || '-'}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(v(exAmt))}원</td>
                        <td><input type="date" value={is.date || ''} onChange={e => updateItemStatus(key, 'date', e.target.value)} style={{ padding: '6px 8px', border: '1px solid var(--gray-200)', borderRadius: 6 }} /></td>
                        <td><input type="checkbox" checked={!!is.confirmed} onChange={e => updateItemStatus(key, 'confirmed', e.target.checked)} style={{ width: 20, height: 20, accentColor: '#111' }} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
