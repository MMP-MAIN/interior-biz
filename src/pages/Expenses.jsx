import { useState, Fragment } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { docExecutionTotal, withVat, budgetUsagePct, budgetAlertLevel } from '../utils/finance'
import BudgetBadge from '../components/BudgetBadge'

export default function Expenses() {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { get, set, fmt } = useData()
  const { showToast } = useToast()

  const documents = get('documents')
  const cmContracts = get('cmContracts') || []
  const docExpenses = get('docExpenses')
  const finances = get('finances')
  const projects = get('projects')
  const clients = get('clients')

  // CM 감리 계약을 doc 형태로 변환 (Expenses 호환)
  const cmAsDoc = (cm) => {
    const stages = cm.stages || []
    return {
      ...cm,
      number: 'CM-' + String(cm.id || '').slice(-6),
      workName: cm.workName,
      conTotal: Number(cm.fee) || 0,
      sections: [], extraItems: [],
      pay1: stages[0]?.pct || 0, pay2: stages[1]?.pct || 0,
      pay3: stages[2]?.pct || 0, pay4: stages[3]?.pct || 0,
      pay1Date: stages[0]?.date || '', pay2Date: stages[1]?.date || '',
      pay3Date: stages[2]?.date || '', pay4Date: stages[3]?.date || '',
      _stageLabels: stages.map(s => s.label || ''),
      _kind: 'cm',
    }
  }
  const allDocs = [
    ...documents,
    ...cmContracts.map(cmAsDoc),
  ]

  const [selectedDocId, setSelectedDocId] = useState(docId || '')
  const [showVat, setShowVat] = useState(false)
  const v = (amount) => withVat(amount, showVat)
  const doc = allDocs.find(d => d.id === selectedDocId)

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
        <div style={{ padding: '14px 18px', marginBottom: 16, border: '1.5px dashed #111', borderRadius: 10, background: '#fafafa' }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>이 페이지는 견적서별 입금·지출을 기록합니다</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>
            먼저 <strong>견적서(문서)</strong>를 골라야 그 공사의 계약금·착수금·중도금·잔금 입금 현황과 자재·인건비 지출을 추적할 수 있어요.
          </div>
        </div>
        {allDocs.length === 0 ? (
          <div className="card"><div className="card-body" style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontSize: 14, color: '#666', marginBottom: 12 }}>아직 작성된 견적서·계약서가 없습니다.</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/documents')}>+ 견적서 작성</button>
              <button className="btn btn-outline" onClick={() => navigate('/cm-fee')}>+ CM 감리 계약</button>
            </div>
          </div></div>
        ) : (
          <div className="card"><div className="card-body">
            <div className="form-group"><label>어떤 견적서·계약서의 입출금을 관리할까요?</label>
              <select value={selectedDocId} onChange={e => { setSelectedDocId(e.target.value); if (e.target.value) navigate(`/expenses/${e.target.value}`, { replace: true }) }}>
                <option value="">-- 견적서·계약서를 선택하세요 --</option>
                {documents.length > 0 && <optgroup label="📄 도급 견적서">
                  {documents.map(d => <option key={d.id} value={d.id}>{d.number} - {d.workName || '-'}</option>)}
                </optgroup>}
                {cmContracts.length > 0 && <optgroup label="📜 CM 감리 계약">
                  {cmContracts.map(cm => <option key={cm.id} value={cm.id}>CM-{String(cm.id).slice(-6)} - {cm.workName || '-'}</option>)}
                </optgroup>}
              </select>
            </div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 8 }}>견적서 {documents.length}건 · CM 계약 {cmContracts.length}건</div>
          </div></div>
        )}
      </div>
    )
  }

  const payStatus = getPayStatus()
  const itemStatus = getItemStatus()
  const ct = doc.conTotal || 0
  const isCm = doc._kind === 'cm'
  const payLabels = isCm
    ? (doc._stageLabels && doc._stageLabels.length === 4 ? doc._stageLabels : ['1단계', '2단계', '3단계', '4단계'])
    : ['계약금', '착수금', '중도금', '잔금']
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

  const budget = docExecutionTotal(doc)

  // 이 문서가 속한 프로젝트의 Finance 지출 합계 (자유 지출 등록분)
  const finOutLinked = doc.projectId
    ? finances.filter(f => f.type === 'expense' && f.projectId === doc.projectId)
      .reduce((s, f) => s + Number(f.amount || 0), 0)
    : 0
  // 총 지출 누적 = 결제확인 + Finance 지출 등록분 (VAT 별도 기준)
  const spentTotal = totalExpense + finOutLinked
  const usagePct = budgetUsagePct(budget, spentTotal)
  const usageLevel = budgetAlertLevel(usagePct)

  return (
    <div>
      <div className="page-header">
        <h2>수입/지출 관리</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-gray">{doc.number}</span>
          <BudgetBadge pct={usagePct} size="lg" showLabel />
        </div>
      </div>

      {/* 문서 선택 + 공사명 */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>관리 중:</label>
        <span style={{ fontSize: 11, padding: '2px 8px', background: isCm ? '#111' : '#555', color: '#fff', borderRadius: 10, fontWeight: 700 }}>{isCm ? 'CM 감리' : '도급'}</span>
        <select style={{ flex: 1, minWidth: 200, padding: '6px 10px', border: '1px solid #d4d4d4', borderRadius: 6, fontSize: 13 }} value={selectedDocId} onChange={e => { setSelectedDocId(e.target.value); navigate(`/expenses/${e.target.value}`, { replace: true }) }}>
          {documents.length > 0 && <optgroup label="📄 도급 견적서">
            {documents.map(d => <option key={d.id} value={d.id}>{d.number} - {d.workName || '-'}</option>)}
          </optgroup>}
          {cmContracts.length > 0 && <optgroup label="📜 CM 감리 계약">
            {cmContracts.map(cm => <option key={cm.id} value={cm.id}>CM-{String(cm.id).slice(-6)} - {cm.workName || '-'}</option>)}
          </optgroup>}
        </select>
        <span style={{ fontSize: 12, color: '#888' }}>견적 {documents.length} · CM {cmContracts.length}</span>
      </div>

      {/* 예산 미니 상태바 */}
      <div style={{
        padding: '10px 14px', marginBottom: 12,
        border: usageLevel === 'over' ? '1.5px solid #111' : usageLevel === 'warn' ? '1.5px solid #111' : '1px solid #e5e5e5',
        background: usageLevel === 'over' ? '#111' : usageLevel === 'warn' ? '#f5f5f5' : '#fafafa',
        color: usageLevel === 'over' ? '#fff' : '#111',
        borderRadius: 8, fontSize: 13,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <strong style={{ fontWeight: 700 }}>
            {usageLevel === 'over' ? '⚠ 예산 초과' : usageLevel === 'warn' ? '⚠ 예산 근접' : '📊 예산 현황'}
          </strong>
          <span style={{ fontWeight: 700, fontSize: 16 }}>{usagePct}%</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4, fontSize: 12, color: usageLevel === 'over' ? '#ddd' : '#666' }}>
          <span>예산 {fmt(v(budget))}원</span>
          <span>지출 {fmt(v(spentTotal))}원 (결제확인 {fmt(v(totalExpense))} + 추가 {fmt(v(finOutLinked))})</span>
        </div>
      </div>

      {/* VAT 토글 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '8px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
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
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <table style={{ minWidth: 500 }}>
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
        <div className="card-body" style={{ overflowX: 'auto' }}>
          {(!doc.sections || doc.sections.length === 0 || doc.sections.every(s => !s.items || s.items.length === 0 || s.items.every(it => !it.name && !((Number(it.exMat)||0) + (Number(it.exLab)||0) + (Number(it.exExp)||0))))) ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#888' }}>
              이 견적서에 등록된 항목이 없습니다. 견적 작성 페이지에서 항목을 추가하세요.
            </div>
          ) : (
            <table style={{ minWidth: 600, tableLayout: 'fixed', width: '100%' }}>
              <colgroup>
                <col style={{ width: '40%' }} />
                <col style={{ width: '20%' }} />
                <col style={{ width: '25%' }} />
                <col style={{ width: '15%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>품명</th>
                  <th style={{ textAlign: 'right' }}>실행금액</th>
                  <th style={{ textAlign: 'left' }}>결제일</th>
                  <th style={{ textAlign: 'center' }}>결제확인</th>
                </tr>
              </thead>
              <tbody>
                {(doc.sections || []).map((sec, si) => {
                  const validItems = sec.items.filter(it => it.name || ((Number(it.exMat)||0) + (Number(it.exLab)||0) + (Number(it.exExp)||0) > 0))
                  if (validItems.length === 0) return null
                  return (
                    <Fragment key={`sec-${si}`}>
                      <tr>
                        <td colSpan={4} style={{ background: 'var(--gray-100)', fontWeight: 700, fontSize: 13, padding: '8px 12px' }}>{sec.workType}</td>
                      </tr>
                      {sec.items.map((it, ii) => {
                        const key = `${si}_${ii}`
                        const is = itemStatus[key] || {}
                        const exAmt = Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0))
                        if (!it.name && exAmt === 0) return null
                        return (
                          <tr key={`${si}-${ii}`}>
                            <td style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name || '-'}</td>
                            <td style={{ textAlign: 'right' }}>{fmt(v(exAmt))}원</td>
                            <td>
                              <input type="date" value={is.date || ''} onChange={e => updateItemStatus(key, 'date', e.target.value)}
                                style={{ width: '100%', padding: '6px 8px', border: '1px solid var(--gray-200)', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <input type="checkbox" checked={!!is.confirmed} onChange={e => updateItemStatus(key, 'confirmed', e.target.checked)}
                                style={{ width: 20, height: 20, accentColor: '#111' }} />
                            </td>
                          </tr>
                        )
                      })}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
