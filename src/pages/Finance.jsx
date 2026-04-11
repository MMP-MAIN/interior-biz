import { useState } from 'react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'

export default function Finance() {
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState(null)

  const finances = get('finances')
  const projects = get('projects')

  const filtered = tab === 'all' ? finances : finances.filter(f => f.type === tab)
  const totalIncome = finances.filter(f => f.type === 'income').reduce((s, f) => s + Number(f.amount || 0), 0)
  const totalExpense = finances.filter(f => f.type === 'expense').reduce((s, f) => s + Number(f.amount || 0), 0)

  const now = new Date()
  const thisMonth = now.toISOString().slice(0, 7)
  const monthIncome = finances.filter(f => f.type === 'income' && (f.date || '').startsWith(thisMonth)).reduce((s, f) => s + Number(f.amount || 0), 0)
  const monthExpense = finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(thisMonth)).reduce((s, f) => s + Number(f.amount || 0), 0)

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

      <div className="stat-grid">
        <div className="stat-card green"><div className="label">총 수입</div><div className="value" style={{ fontSize: 20 }}>{fmt(totalIncome)}원</div></div>
        <div className="stat-card red"><div className="label">총 지출</div><div className="value" style={{ fontSize: 20 }}>{fmt(totalExpense)}원</div></div>
        <div className="stat-card blue"><div className="label">순이익</div><div className="value" style={{ fontSize: 20 }}>{fmt(totalIncome - totalExpense)}원</div></div>
        <div className="stat-card"><div className="label">이번달</div><div className="value" style={{ fontSize: 16 }}>+{fmt(monthIncome)} / -{fmt(monthExpense)}</div></div>
      </div>

      <div className="tabs">
        {['all', 'income', 'expense'].map(t => (
          <button key={t} className={`tab-btn${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {t === 'all' ? '전체' : t === 'income' ? '수입' : '지출'}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <table>
            <thead><tr><th>유형</th><th>날짜</th><th>항목</th><th>금액</th><th>프로젝트</th><th>메모</th><th>관리</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>거래 내역이 없습니다.</td></tr>
              ) : filtered.map(f => (
                <tr key={f.id}>
                  <td><span className={`badge ${f.type === 'income' ? 'badge-green' : 'badge-red'}`}>{f.type === 'income' ? '수입' : '지출'}</span></td>
                  <td>{f.date || '-'}</td>
                  <td>{f.item || '-'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: f.type === 'income' ? '#111' : '#c00' }}>{f.type === 'income' ? '+' : '-'}{fmt(f.amount)}원</td>
                  <td>{(projects.find(p => p.id === f.projectId) || {}).name || '-'}</td>
                  <td>{f.memo || '-'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => deleteFinance(f.id)}>삭제</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
          <select value={form.projectId || ''} onChange={e => setForm({ ...form, projectId: e.target.value })}>
            <option value="">-- 선택 --</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>메모</label><textarea rows={2} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
      </Modal>
    </div>
  )
}
