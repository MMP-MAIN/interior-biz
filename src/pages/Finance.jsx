import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { docProfitability, withVat, projectProfitability, budgetUsagePct, budgetAlertLevel } from '../utils/finance'
import BudgetBadge, { BudgetBar } from '../components/BudgetBadge'

export default function Finance() {
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [tab, setTab] = useState('summary')
  const [listFilter, setListFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState(null)
  const [showVat, setShowVat] = useState(false)
  const [monthFilter, setMonthFilter] = useState('') // YYYY-MM 또는 '' (전체)

  const finances = get('finances')
  const projects = get('projects')
  const documents = get('documents')
  const docExpenses = get('docExpenses')

  const v = (amount) => withVat(amount, showVat)

  // ── 월 필터 적용 ─────────────────────────────
  const inMonth = (d) => !monthFilter || (d || '').startsWith(monthFilter)
  const finFiltered = finances.filter(f => inMonth(f.date))

  const filteredList = listFilter === 'all' ? finFiltered : finFiltered.filter(f => f.type === listFilter)
  const totalIncome = finFiltered.filter(f => f.type === 'income').reduce((s, f) => s + Number(f.amount || 0), 0)
  const totalExpense = finFiltered.filter(f => f.type === 'expense').reduce((s, f) => s + Number(f.amount || 0), 0)

  // ── 문서 기반 미수금·미지급금·프로젝트별 수익성 ─────
  const projectStats = useMemo(() => {
    return documents.map(doc => {
      const s = docProfitability(doc, docExpenses)
      const project = projects.find(p => p.id === doc.projectId) || null
      const finLinked = finances.filter(f => f.projectId === (project && project.id))
      const finIn = finLinked.filter(f => f.type === 'income').reduce((acc, f) => acc + Number(f.amount || 0), 0)
      const finOut = finLinked.filter(f => f.type === 'expense').reduce((acc, f) => acc + Number(f.amount || 0), 0)
      return {
        docId: doc.id,
        number: doc.number,
        workName: doc.workName || (project && project.name) || '-',
        projectId: project && project.id,
        date: doc.date || '',
        contract: s.contract,
        execution: s.execution,
        planMargin: s.planMargin,
        planMarginPct: s.planMarginPct,
        receivable: s.contract - s.paidIn,
        payable: s.execution - s.paidOut,
        paidIn: s.paidIn,
        paidOut: s.paidOut,
        actualMargin: (s.paidIn + finIn) - (s.paidOut + finOut),
      }
    }).filter(s => !monthFilter || s.date.startsWith(monthFilter))
  }, [documents, docExpenses, projects, finances, monthFilter])

  const totalReceivable = projectStats.reduce((s, p) => s + Math.max(0, p.receivable), 0)
  const totalPayable = projectStats.reduce((s, p) => s + Math.max(0, p.payable), 0)
  const totalContract = projectStats.reduce((s, p) => s + p.contract, 0)
  const totalExecution = projectStats.reduce((s, p) => s + p.execution, 0)

  // ── 프로젝트별 예산/지출 요약 (경고 뱃지용) ─────
  // 공통 헬퍼 projectProfitability 사용 — VAT 별도 기준
  const projectBudgetMap = useMemo(() => {
    const map = {}
    projects.forEach(p => {
      const pp = projectProfitability(p.id, documents, docExpenses, finances)
      const spent = pp.expenseLinked // Finance에 등록된 해당 프로젝트 지출 합계
      map[p.id] = {
        execution: pp.execution,
        spent,
        pct: budgetUsagePct(pp.execution, spent),
      }
    })
    return map
  }, [projects, documents, docExpenses, finances])

  // 지출 등록 모달 — 현재 선택된 프로젝트의 예산 현황 (이 등록 지출액을 포함하여 미리보기)
  const modalPreview = useMemo(() => {
    if (!form.projectId) return null
    const info = projectBudgetMap[form.projectId]
    if (!info) return null
    const addAmt = form.type === 'expense' ? Number(form.amount || 0) : 0
    const projected = info.spent + addAmt
    return {
      execution: info.execution,
      currentSpent: info.spent,
      projectedSpent: projected,
      currentPct: info.pct,
      projectedPct: budgetUsagePct(info.execution, projected),
    }
  }, [form.projectId, form.amount, form.type, projectBudgetMap])

  // ── 월별 손익 (최근 12개월) ──────────────────
  const monthlyData = useMemo(() => {
    const now = new Date()
    const arr = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const ym = d.toISOString().slice(0, 7)
      const inc = finances.filter(f => f.type === 'income' && (f.date || '').startsWith(ym)).reduce((s, f) => s + Number(f.amount || 0), 0)
      const exp = finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(ym)).reduce((s, f) => s + Number(f.amount || 0), 0)
      arr.push({ label: (d.getMonth() + 1) + '월', ym, income: inc, expense: exp, profit: inc - exp })
    }
    return arr
  }, [finances])
  const maxMonth = Math.max(...monthlyData.map(m => Math.max(m.income, m.expense)), 1)

  // ── 월 선택 옵션 ─────────────────────────
  const monthOptions = useMemo(() => {
    const set = new Set()
    finances.forEach(f => { if (f.date) set.add(f.date.slice(0, 7)) })
    documents.forEach(d => { if (d.date) set.add(d.date.slice(0, 7)) })
    return Array.from(set).sort().reverse()
  }, [finances, documents])

  const openModal = (type) => {
    setForm({ type: type || 'income', date: today(), amount: '', item: '', projectId: '', memo: '' })
    setEditId(null)
    setShowModal(true)
  }

  const save = () => {
    if (!form.amount) { alert('금액을 입력하세요.'); return }
    const all = [...finances]
    const data = { id: editId || uid(), ...form, amount: Number(form.amount) }
    if (editId) { const i = all.findIndex(f => f.id === editId); if (i >= 0) all[i] = data }
    else all.unshift(data)
    set('finances', all)
    addActivity(`${form.type === 'income' ? '수입' : '지출'} ${fmt(form.amount)}원 ${editId ? '수정' : '등록'}`)
    setShowModal(false)
    showToast('저장 완료')
  }

  const deleteFinance = (id) => {
    if (!confirm('삭제하시겠습니까?')) return
    set('finances', finances.filter(f => f.id !== id))
  }

  return (
    <div>
      <div className="page-header">
        <h2>재무 관리</h2>
        <div className="btn-group">
          <button className="btn btn-primary" onClick={() => openModal('income')}>+ 수입 등록</button>
          <button className="btn btn-outline" onClick={() => openModal('expense')}>+ 지출 등록</button>
        </div>
      </div>

      {/* VAT + 월 필터 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 16, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <input type="checkbox" checked={showVat} onChange={e => setShowVat(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#111' }} />
          부가세(VAT 10%) 포함 표시
        </label>
        <span style={{ fontSize: 11, color: '#999' }}>{showVat ? 'VAT 포함 금액' : 'VAT 별도 (공급가액)'}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
          기간:
          <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #d4d4d4', borderRadius: 6, fontSize: 13 }}>
            <option value="">전체</option>
            {monthOptions.map(ym => <option key={ym} value={ym}>{ym}</option>)}
          </select>
        </span>
      </div>

      {/* 요약 카드 */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">{monthFilter || '전체'} 수입 {showVat ? '(VAT포함)' : ''}</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(v(totalIncome))}원</div>
        </div>
        <div className="stat-card">
          <div className="label">{monthFilter || '전체'} 지출 {showVat ? '(VAT포함)' : ''}</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(v(totalExpense))}원</div>
        </div>
        <div className="stat-card">
          <div className="label">순이익</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(v(totalIncome - totalExpense))}원</div>
        </div>
        <div className="stat-card">
          <div className="label">미수금 (확인 전)</div>
          <div className="value" style={{ fontSize: 20 }}>{fmt(v(totalReceivable))}원</div>
          <div className="sub">미지급 {fmt(v(totalPayable))}원</div>
        </div>
      </div>

      {/* 탭 */}
      <div className="tabs">
        {[
          { k: 'summary', label: '프로젝트별 수익성' },
          { k: 'chart', label: '월별 손익 (12개월)' },
          { k: 'list', label: '수입/지출 내역' },
        ].map(t => (
          <button key={t.k} className={`tab-btn${tab === t.k ? ' active' : ''}`} onClick={() => setTab(t.k)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="card">
          <div className="card-body">
            {projectStats.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>
                {monthFilter ? '선택한 월에 해당하는 문서가 없습니다.' : '견적서가 없습니다. 먼저 문서를 작성하세요.'}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>문서</th>
                    <th>프로젝트</th>
                    <th style={{ textAlign: 'right' }}>계약가</th>
                    <th style={{ textAlign: 'right' }}>실행가</th>
                    <th style={{ textAlign: 'right' }}>예상 이익</th>
                    <th style={{ textAlign: 'center' }}>이익률</th>
                    <th style={{ textAlign: 'right' }}>미수금</th>
                    <th style={{ textAlign: 'right' }}>미지급</th>
                    <th style={{ textAlign: 'right' }}>실이익</th>
                    <th style={{ textAlign: 'center' }}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {projectStats.map(p => (
                    <tr key={p.docId}>
                      <td><span className="badge badge-blue">{p.number || '-'}</span></td>
                      <td>{p.workName}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(v(p.contract))}원</td>
                      <td style={{ textAlign: 'right', color: '#555' }}>{fmt(v(p.execution))}원</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(v(p.planMargin))}원</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, background: p.planMarginPct >= 20 ? '#111' : p.planMarginPct >= 10 ? '#525252' : '#a3a3a3', color: '#fff', fontSize: 11 }}>{p.planMarginPct}%</span>
                      </td>
                      <td style={{ textAlign: 'right', color: p.receivable > 0 ? '#111' : '#999', fontWeight: p.receivable > 0 ? 700 : 400 }}>{fmt(v(Math.max(0, p.receivable)))}원</td>
                      <td style={{ textAlign: 'right', color: p.payable > 0 ? '#111' : '#999', fontWeight: p.payable > 0 ? 700 : 400 }}>{fmt(v(Math.max(0, p.payable)))}원</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(v(p.actualMargin))}원</td>
                      <td style={{ textAlign: 'center' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/expenses/${p.docId}`)}>상세</button>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ background: '#fafafa', fontWeight: 700 }}>
                    <td colSpan={2}>합계</td>
                    <td style={{ textAlign: 'right' }}>{fmt(v(totalContract))}원</td>
                    <td style={{ textAlign: 'right' }}>{fmt(v(totalExecution))}원</td>
                    <td style={{ textAlign: 'right' }}>{fmt(v(totalContract - totalExecution))}원</td>
                    <td style={{ textAlign: 'center' }}>{totalContract > 0 ? Math.round((totalContract - totalExecution) / totalContract * 100) : 0}%</td>
                    <td style={{ textAlign: 'right' }}>{fmt(v(totalReceivable))}원</td>
                    <td style={{ textAlign: 'right' }}>{fmt(v(totalPayable))}원</td>
                    <td></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            )}
            <div style={{ marginTop: 12, fontSize: 11, color: '#999', lineHeight: 1.6 }}>
              ※ 계약가·실행가는 견적서 기준. 미수금=계약가−입금확인, 미지급=실행가−결제확인. 실이익=입금확인+Finance수입 − 결제확인−Finance지출.
            </div>
          </div>
        </div>
      )}

      {tab === 'chart' && (
        <div className="card">
          <div className="card-header"><h3>월별 손익 추이 (최근 12개월)</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 12 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, background: '#111', display: 'inline-block' }}></span>수입</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, background: '#999', display: 'inline-block' }}></span>지출</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 2, background: '#111', display: 'inline-block' }}></span>순이익</span>
            </div>
            <div style={{ height: 240, display: 'flex', alignItems: 'flex-end', gap: 6, borderBottom: '1px solid #e5e5e5', paddingBottom: 4 }}>
              {monthlyData.map((m, i) => (
                <div key={i} style={{ flex: 1, textAlign: 'center', cursor: 'pointer' }} onClick={() => setMonthFilter(m.ym)} title={`${m.ym} | 수입 ${fmt(m.income)} / 지출 ${fmt(m.expense)} / 순이익 ${fmt(m.profit)}`}>
                  <div style={{ display: 'flex', gap: 2, justifyContent: 'center', alignItems: 'flex-end', height: 200 }}>
                    <div style={{ width: '42%', background: '#111', height: `${(m.income / maxMonth) * 100}%`, minHeight: 2 }}></div>
                    <div style={{ width: '42%', background: '#999', height: `${(m.expense / maxMonth) * 100}%`, minHeight: 2 }}></div>
                  </div>
                  <div style={{ fontSize: 10, color: '#555', marginTop: 4 }}>{m.label}</div>
                  <div style={{ fontSize: 10, color: m.profit >= 0 ? '#111' : '#737373', fontWeight: 700 }}>{m.profit >= 0 ? '+' : ''}{fmt(Math.round(m.profit / 10000))}만</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontSize: 11, color: '#999' }}>※ 막대 클릭 시 해당 월로 필터 적용</div>
          </div>
        </div>
      )}

      {tab === 'list' && (
        <>
          <div className="tabs" style={{ marginTop: 0 }}>
            {['all', 'income', 'expense'].map(t => (
              <button key={t} className={`tab-btn${listFilter === t ? ' active' : ''}`} onClick={() => setListFilter(t)}>
                {t === 'all' ? '전체' : t === 'income' ? '수입' : '지출'}
              </button>
            ))}
          </div>
          <div className="card">
            <div className="card-body">
              <table>
                <thead><tr><th>유형</th><th>날짜</th><th>항목</th><th style={{ textAlign: 'right' }}>금액</th><th>프로젝트</th><th style={{ textAlign: 'center' }}>예산 사용률</th><th>메모</th><th>관리</th></tr></thead>
                <tbody>
                  {filteredList.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>거래 내역이 없습니다.</td></tr>
                  ) : filteredList.map(f => {
                    const projName = (projects.find(p => p.id === f.projectId) || {}).name || '-'
                    const info = f.projectId ? projectBudgetMap[f.projectId] : null
                    const showBadge = f.type === 'expense' && info && info.execution > 0
                    return (
                      <tr key={f.id}>
                        <td><span className={`badge ${f.type === 'income' ? 'badge-green' : 'badge-red'}`}>{f.type === 'income' ? '수입' : '지출'}</span></td>
                        <td>{f.date || '-'}</td>
                        <td>{f.item || '-'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#111' }}>{f.type === 'income' ? '+' : '-'}{fmt(v(Number(f.amount || 0)))}원</td>
                        <td>{projName}</td>
                        <td style={{ textAlign: 'center' }}>
                          {showBadge ? <BudgetBadge pct={info.pct} /> : <span style={{ color: '#bbb', fontSize: 11 }}>-</span>}
                        </td>
                        <td>{f.memo || '-'}</td>
                        <td><button className="btn btn-danger btn-sm" onClick={() => deleteFinance(f.id)}>삭제</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal show={showModal} onClose={() => setShowModal(false)} title={form.type === 'income' ? '수입 등록' : '지출 등록'}
        footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>취소</button><button className="btn btn-primary" onClick={save}>저장</button></>}>
        <div className="form-row">
          <div className="form-group"><label>유형</label>
            <select value={form.type || 'income'} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="income">수입</option><option value="expense">지출</option>
            </select>
          </div>
          <div className="form-group"><label>날짜</label><input type="date" value={form.date || ''} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>금액 *</label><input type="number" value={form.amount || ''} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
          <div className="form-group"><label>항목</label><input value={form.item || ''} onChange={e => setForm({ ...form, item: e.target.value })} placeholder="예: 자재비, 인건비..." /></div>
        </div>
        <div className="form-group"><label>프로젝트</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={form.projectId || ''} onChange={e => setForm({ ...form, projectId: e.target.value })} style={{ flex: 1, minWidth: 200 }}>
              <option value="">-- 선택 --</option>
              {projects.map(p => {
                const info = projectBudgetMap[p.id]
                const pctLabel = info && info.execution > 0 ? ` (예산 ${info.pct}%)` : ''
                return <option key={p.id} value={p.id}>{p.name}{pctLabel}</option>
              })}
            </select>
            {form.projectId && modalPreview && modalPreview.execution > 0 && (
              <BudgetBadge pct={form.type === 'expense' ? modalPreview.projectedPct : modalPreview.currentPct} size="lg" showLabel />
            )}
          </div>
          {form.projectId && modalPreview && modalPreview.execution > 0 && (
            <div style={{
              marginTop: 8, padding: '10px 12px', borderRadius: 8, fontSize: 12,
              border: (form.type === 'expense' ? budgetAlertLevel(modalPreview.projectedPct) : budgetAlertLevel(modalPreview.currentPct)) === 'over' ? '1.5px solid #111' : '1px solid #e5e5e5',
              background: (form.type === 'expense' ? budgetAlertLevel(modalPreview.projectedPct) : budgetAlertLevel(modalPreview.currentPct)) === 'over' ? '#f5f5f5' : '#fafafa',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span>예산(실행가) <strong>{fmt(modalPreview.execution)}원</strong></span>
                <span>
                  지출 <strong>{fmt(modalPreview.currentSpent)}원</strong>
                  {form.type === 'expense' && Number(form.amount) > 0 && (
                    <> → <strong>{fmt(modalPreview.projectedSpent)}원</strong></>
                  )}
                </span>
              </div>
              <BudgetBar pct={form.type === 'expense' ? modalPreview.projectedPct : modalPreview.currentPct} />
              {form.type === 'expense' && modalPreview.projectedPct >= 100 && (
                <div style={{ marginTop: 6, fontWeight: 700, color: '#111' }}>⚠ 이 지출을 등록하면 예산을 초과합니다.</div>
              )}
              {form.type === 'expense' && modalPreview.projectedPct >= 90 && modalPreview.projectedPct < 100 && (
                <div style={{ marginTop: 6, fontWeight: 700, color: '#111' }}>⚠ 예산 90% 근접 — 남은 {fmt(Math.max(0, modalPreview.execution - modalPreview.projectedSpent))}원</div>
              )}
            </div>
          )}
          {form.projectId && modalPreview && modalPreview.execution <= 0 && (
            <div style={{ marginTop: 6, fontSize: 11, color: '#737373' }}>이 프로젝트에 등록된 견적서가 없어 예산을 계산할 수 없습니다.</div>
          )}
        </div>
        <div className="form-group"><label>메모</label><textarea rows={2} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
      </Modal>
    </div>
  )
}
