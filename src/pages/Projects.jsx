import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { PROJECT_TYPES, PROJECT_STATUSES } from '../constants/defaults'
import { badgeClass } from '../utils/format'

export default function Projects() {
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({})

  const projects = get('projects')
  const clients = get('clients')
  const documents = get('documents')

  const filtered = projects.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))
  const getClient = (cid) => clients.find(c => c.id === cid) || {}
  const active = filtered.filter(p => ['설계', '시공', '마감'].includes(p.status)).length
  const totalContract = filtered.reduce((s, p) => {
    return s + documents.filter(d => d.projectId === p.id).reduce((ss, d) => ss + (d.conTotal || 0), 0)
  }, 0)

  const openModal = (id) => {
    if (id) {
      const p = projects.find(x => x.id === id)
      if (!p) return
      const c = getClient(p.clientId)
      setForm({ ...p, cName: c.name || '', cPhone: c.phone || '', cAddress: c.address || '' })
      setEditId(id)
    } else {
      setForm({ type: '주거-아파트', status: '준비', progress: 0, cName: '', cPhone: '', cAddress: '' })
      setEditId(null)
    }
    setShowModal(true)
  }

  const save = () => {
    if (!form.name) { alert('프로젝트명을 입력하세요.'); return }
    if (!form.cName) { alert('고객명을 입력하세요.'); return }

    // Save client
    const cls = [...clients]
    let clientId = form.clientId || ''
    const cData = { name: form.cName, phone: form.cPhone || '', address: form.cAddress || '', email: '', type: '주거', consultDate: today(), status: '상담중', memo: '' }

    if (clientId) {
      const ci = cls.findIndex(c => c.id === clientId)
      if (ci >= 0) { Object.assign(cls[ci], cData); set('clients', cls) }
    } else {
      const existing = cls.find(c => c.name === form.cName)
      if (existing) { clientId = existing.id; Object.assign(existing, cData); set('clients', cls) }
      else { clientId = uid(); cData.id = clientId; cls.unshift(cData); set('clients', cls) }
    }

    // Save project
    const prjs = [...projects]
    const pData = {
      id: editId || uid(), name: form.name, clientId,
      type: form.type || '주거-아파트', status: form.status || '준비',
      startDate: form.startDate || '', endDate: form.endDate || '',
      area: form.area || '', amount: form.amount || '',
      progress: form.progress || 0, memo: form.memo || ''
    }
    if (editId) {
      const i = prjs.findIndex(p => p.id === editId)
      if (i >= 0) prjs[i] = pData
    } else {
      prjs.unshift(pData)
    }
    set('projects', prjs)
    addActivity(`프로젝트 "${form.name}" ${editId ? '수정' : '생성'}`)
    setShowModal(false)
    showToast(`프로젝트 ${editId ? '수정' : '생성'} 완료`)
  }

  const deleteProject = (id) => {
    if (!confirm('이 프로젝트를 삭제하시겠습니까?')) return
    set('projects', projects.filter(p => p.id !== id))
    showToast('프로젝트 삭제 완료')
  }

  return (
    <div>
      <div className="page-header">
        <h2>프로젝트 관리</h2>
        <div className="btn-group">
          <div className="search-box">
            <span>&#128269;</span>
            <input type="text" placeholder="검색..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => openModal(null)}>+ 새 프로젝트</button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card blue"><div className="label">전체</div><div className="value">{filtered.length}</div></div>
        <div className="stat-card orange"><div className="label">진행 중</div><div className="value">{active}</div></div>
        <div className="stat-card green"><div className="label">완료</div><div className="value">{filtered.filter(p => p.status === '완료').length}</div></div>
        <div className="stat-card blue"><div className="label">총 계약금액</div><div className="value" style={{ fontSize: 20 }}>{fmt(totalContract)}원</div></div>
      </div>

      <div className="card">
        <div className="card-body">
          <table>
            <thead>
              <tr>
                <th>프로젝트명</th><th>고객명</th><th>연락처</th><th>유형</th><th>기간</th><th>진행률</th><th>상태</th><th>관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>
                  프로젝트가 없습니다. "새 프로젝트" 버튼을 눌러 시작하세요.
                </td></tr>
              ) : filtered.map(p => {
                const c = getClient(p.clientId)
                const prog = Number(p.progress || 0)
                const color = prog >= 80 ? 'green' : prog >= 40 ? 'blue' : 'orange'
                return (
                  <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
                    <td><strong>{p.name}</strong></td>
                    <td>{c.name || '-'}</td>
                    <td>{c.phone || '-'}</td>
                    <td>{p.type || '-'}</td>
                    <td style={{ fontSize: 12 }}>{(p.startDate || '-')} ~ {(p.endDate || '-')}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ flex: 1 }}><div className={`fill ${color}`} style={{ width: `${prog}%` }}></div></div>
                        <span style={{ fontSize: 12 }}>{prog}%</span>
                      </div>
                    </td>
                    <td><span className={`badge ${badgeClass(p.status)}`}>{p.status}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-outline btn-sm" onClick={() => openModal(p.id)}>수정</button>
                      <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteProject(p.id)}>삭제</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editId ? '프로젝트 수정' : '새 프로젝트'}
        footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>취소</button><button className="btn btn-primary" onClick={save}>저장</button></>}>
        <div className="doc-section" style={{ background: '#f5f5f5', border: '1px solid #e5e5e5', borderRadius: 10, padding: 16, marginBottom: 16 }}>
          <h4>&#128100; 고객 정보</h4>
          <div className="form-row-3">
            <div className="form-group"><label>고객명 *</label><input value={form.cName || ''} onChange={e => setForm({ ...form, cName: e.target.value })} /></div>
            <div className="form-group"><label>연락처</label><input value={form.cPhone || ''} onChange={e => setForm({ ...form, cPhone: e.target.value })} /></div>
            <div className="form-group"><label>주소</label><input value={form.cAddress || ''} onChange={e => setForm({ ...form, cAddress: e.target.value })} /></div>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>프로젝트명 *</label><input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group"><label>유형</label>
            <select value={form.type || '주거-아파트'} onChange={e => setForm({ ...form, type: e.target.value })}>
              {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row-3">
          <div className="form-group"><label>상태</label>
            <select value={form.status || '준비'} onChange={e => setForm({ ...form, status: e.target.value })}>
              {PROJECT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group"><label>시작일</label><input type="date" value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} /></div>
          <div className="form-group"><label>종료일</label><input type="date" value={form.endDate || ''} onChange={e => setForm({ ...form, endDate: e.target.value })} /></div>
        </div>
        <div className="form-row-3">
          <div className="form-group"><label>면적 (평)</label><input value={form.area || ''} onChange={e => setForm({ ...form, area: e.target.value })} /></div>
          <div className="form-group"><label>예상금액</label><input type="number" value={form.amount || ''} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
          <div className="form-group"><label>진행률: {form.progress || 0}%</label>
            <input type="range" min="0" max="100" value={form.progress || 0} onChange={e => setForm({ ...form, progress: Number(e.target.value) })} />
          </div>
        </div>
        <div className="form-group"><label>메모</label><textarea rows={3} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
      </Modal>
    </div>
  )
}
