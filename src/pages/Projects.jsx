import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { PROJECT_TYPES, PROJECT_STATUSES } from '../constants/defaults'
import { calcProjectProgress } from '../utils/progress'
import { badgeClass } from '../utils/format'

export default function Projects() {
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({})
  const [tab, setTab] = useState('projects') // 'projects' | 'clients'
  const [selectedPids, setSelectedPids] = useState([])
  const [selectedCids, setSelectedCids] = useState([])
  const [showClientModal, setShowClientModal] = useState(false)
  const [clientForm, setClientForm] = useState({})
  const [clientEditId, setClientEditId] = useState(null)

  const projects = get('projects')
  const clients = get('clients')
  const constructionSchedules = get('constructionSchedules') || []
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

  // 프로젝트 삭제 시 연관 데이터(견적서/CM/일정/공정/재무/지출) cascade 정리
  const cascadeDeleteProjects = (pidList) => {
    const docs = get('documents') || []
    const cmDocs = get('cmContracts') || []
    const schs = get('schedules') || []
    const cs = get('constructionSchedules') || []
    const fins = get('finances') || []
    const dx = get('docExpenses') || []
    const di = get('docIncomes') || []
    const removedDocIds = docs.filter(d => pidList.includes(d.projectId)).map(d => d.id)
    set('projects', projects.filter(p => !pidList.includes(p.id)))
    set('documents', docs.filter(d => !pidList.includes(d.projectId)))
    set('cmContracts', cmDocs.filter(d => !pidList.includes(d.projectId)))
    set('schedules', schs.filter(s => !pidList.includes(s.projectId)))
    set('constructionSchedules', cs.filter(s => !pidList.includes(s.projectId)))
    set('finances', fins.filter(f => !pidList.includes(f.projectId)))
    set('docExpenses', dx.filter(x => !removedDocIds.includes(x.docId)))
    set('docIncomes', di.filter(x => !removedDocIds.includes(x.docId)))
    return { docs: removedDocIds.length, cm: cmDocs.filter(d => pidList.includes(d.projectId)).length }
  }

  const deleteProject = (id) => {
    const docs = get('documents') || []
    const docCount = docs.filter(d => d.projectId === id).length
    const msg = docCount > 0
      ? `이 프로젝트를 삭제하시겠습니까?\n연결된 견적서 ${docCount}건과 일정·재무·지출 데이터도 함께 삭제됩니다.`
      : '이 프로젝트를 삭제하시겠습니까?'
    if (!confirm(msg)) return
    cascadeDeleteProjects([id])
    showToast('프로젝트와 연관 데이터 삭제 완료')
  }

  const deleteSelectedProjects = () => {
    if (selectedPids.length === 0) return
    const docs = get('documents') || []
    const docCount = docs.filter(d => selectedPids.includes(d.projectId)).length
    const msg = docCount > 0
      ? `선택한 ${selectedPids.length}건과 연결된 견적서 ${docCount}건·일정·재무를 모두 삭제하시겠습니까?`
      : `선택한 ${selectedPids.length}건을 삭제하시겠습니까?`
    if (!confirm(msg)) return
    cascadeDeleteProjects(selectedPids)
    setSelectedPids([])
    showToast('선택한 프로젝트와 연관 데이터 삭제 완료')
  }

  // 고객 목록
  const filteredClients = clients.filter(c => !search || (c.name || '').toLowerCase().includes(search.toLowerCase()) || (c.phone || '').includes(search))

  const openClientModal = (id) => {
    if (id) {
      const c = clients.find(x => x.id === id)
      if (!c) return
      setClientForm({ ...c })
      setClientEditId(id)
    } else {
      setClientForm({ name: '', phone: '', address: '', email: '', memo: '' })
      setClientEditId(null)
    }
    setShowClientModal(true)
  }

  const saveClient = () => {
    if (!clientForm.name) { alert('고객명을 입력하세요.'); return }
    const cls = [...clients]
    if (clientEditId) {
      const i = cls.findIndex(c => c.id === clientEditId)
      if (i >= 0) cls[i] = { ...cls[i], ...clientForm }
    } else {
      cls.unshift({ ...clientForm, id: uid(), consultDate: today(), status: '상담중' })
    }
    set('clients', cls)
    setShowClientModal(false)
    showToast(`고객 ${clientEditId ? '수정' : '등록'} 완료`)
  }

  const deleteClient = (id) => {
    const c = clients.find(x => x.id === id)
    const relProjects = projects.filter(p => p.clientId === id)
    const docs = get('documents') || []
    const relDocs = docs.filter(d => d.clientId === id || relProjects.some(p => p.id === d.projectId))
    const msg = (relProjects.length + relDocs.length) > 0
      ? `[${c?.name}] 고객 삭제 시:\n· 연결 프로젝트 ${relProjects.length}건\n· 연결 견적서 ${relDocs.length}건\n· 관련 일정/재무/지출 모두 함께 삭제됩니다.\n\n계속하시겠습니까?`
      : `[${c?.name}] 고객을 삭제하시겠습니까?`
    if (!confirm(msg)) return
    if (relProjects.length > 0) cascadeDeleteProjects(relProjects.map(p => p.id))
    set('clients', clients.filter(x => x.id !== id))
    showToast('고객과 연관 데이터 삭제 완료')
  }

  const deleteSelectedClients = () => {
    if (selectedCids.length === 0) return
    const relProjects = projects.filter(p => selectedCids.includes(p.clientId))
    const docs = get('documents') || []
    const relDocs = docs.filter(d => selectedCids.includes(d.clientId) || relProjects.some(p => p.id === d.projectId))
    const msg = (relProjects.length + relDocs.length) > 0
      ? `선택한 고객 ${selectedCids.length}명 삭제 시:\n· 프로젝트 ${relProjects.length}건\n· 견적서 ${relDocs.length}건\n· 일정·재무·지출 데이터도 모두 삭제됩니다.\n\n계속하시겠습니까?`
      : `선택한 고객 ${selectedCids.length}명을 삭제하시겠습니까?`
    if (!confirm(msg)) return
    if (relProjects.length > 0) cascadeDeleteProjects(relProjects.map(p => p.id))
    set('clients', clients.filter(c => !selectedCids.includes(c.id)))
    setSelectedCids([])
    showToast('선택한 고객과 연관 데이터 삭제 완료')
  }

  return (
    <div>
      <div className="page-header">
        <h2>프로젝트 · 고객</h2>
        <div className="btn-group">
          <div className="search-box">
            <span>&#128269;</span>
            <input type="text" placeholder="검색..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {tab === 'projects'
            ? <button className="btn btn-primary" onClick={() => openModal(null)}>+ 새 프로젝트</button>
            : <button className="btn btn-primary" onClick={() => openClientModal(null)}>+ 새 고객</button>}
        </div>
      </div>

      {/* 탭 */}
      <div className="tabs">
        <button className={`tab-btn${tab === 'projects' ? ' active' : ''}`} onClick={() => setTab('projects')}>프로젝트 ({projects.length})</button>
        <button className={`tab-btn${tab === 'clients' ? ' active' : ''}`} onClick={() => setTab('clients')}>고객 ({clients.length})</button>
      </div>

      {tab === 'projects' && (
      <>
      <div className="stat-grid">
        <div className="stat-card"><div className="label">전체</div><div className="value">{filtered.length}</div></div>
        <div className="stat-card"><div className="label">진행 중</div><div className="value">{active}</div></div>
        <div className="stat-card"><div className="label">완료</div><div className="value">{filtered.filter(p => p.status === '완료').length}</div></div>
        <div className="stat-card"><div className="label">총 계약금액</div><div className="value" style={{ fontSize: 20 }}>{fmt(totalContract)}원</div></div>
      </div>

      {selectedPids.length > 0 && (
        <div style={{ padding: '10px 14px', background: '#111', color: '#fff', borderRadius: 8, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{selectedPids.length}건 선택됨</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" style={{ background: '#fff', color: '#111' }} onClick={() => setSelectedPids([])}>선택해제</button>
            <button className="btn btn-danger btn-sm" onClick={deleteSelectedProjects}>선택 삭제</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <table>
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input type="checkbox"
                    checked={filtered.length > 0 && selectedPids.length === filtered.length}
                    onChange={e => setSelectedPids(e.target.checked ? filtered.map(p => p.id) : [])}
                    style={{ width: 16, height: 16, accentColor: '#111' }} />
                </th>
                <th>프로젝트명</th><th>고객명</th><th>연락처</th><th>유형</th><th>기간</th><th>진행률</th><th>상태</th><th>관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>
                  프로젝트가 없습니다. "새 프로젝트" 버튼을 눌러 시작하세요.
                </td></tr>
              ) : filtered.map(p => {
                const c = getClient(p.clientId)
                const prog = calcProjectProgress(p, constructionSchedules)
                const color = prog >= 80 ? 'green' : prog >= 40 ? 'blue' : 'orange'
                const checked = selectedPids.includes(p.id)
                return (
                  <tr key={p.id} style={{ cursor: 'pointer', background: checked ? '#fafafa' : '' }} onClick={() => navigate(`/projects/${p.id}`)}>
                    <td onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={checked}
                        onChange={e => setSelectedPids(e.target.checked ? [...selectedPids, p.id] : selectedPids.filter(x => x !== p.id))}
                        style={{ width: 16, height: 16, accentColor: '#111' }} />
                    </td>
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
      </>
      )}

      {tab === 'clients' && (
      <>
      {selectedCids.length > 0 && (
        <div style={{ padding: '10px 14px', background: '#111', color: '#fff', borderRadius: 8, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{selectedCids.length}명 선택됨</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" style={{ background: '#fff', color: '#111' }} onClick={() => setSelectedCids([])}>선택해제</button>
            <button className="btn btn-danger btn-sm" onClick={deleteSelectedClients}>선택 삭제</button>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-body">
          <table>
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input type="checkbox"
                    checked={filteredClients.length > 0 && selectedCids.length === filteredClients.length}
                    onChange={e => setSelectedCids(e.target.checked ? filteredClients.map(c => c.id) : [])}
                    style={{ width: 16, height: 16, accentColor: '#111' }} />
                </th>
                <th>고객명</th><th>연락처</th><th>주소</th><th>이메일</th><th>연결 프로젝트</th><th>관리</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>고객이 없습니다.</td></tr>
              ) : filteredClients.map(c => {
                const relCount = projects.filter(p => p.clientId === c.id).length
                const checked = selectedCids.includes(c.id)
                return (
                  <tr key={c.id} style={{ background: checked ? '#fafafa' : '' }}>
                    <td>
                      <input type="checkbox" checked={checked}
                        onChange={e => setSelectedCids(e.target.checked ? [...selectedCids, c.id] : selectedCids.filter(x => x !== c.id))}
                        style={{ width: 16, height: 16, accentColor: '#111' }} />
                    </td>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.phone || '-'}</td>
                    <td style={{ fontSize: 12 }}>{c.address || '-'}</td>
                    <td style={{ fontSize: 12 }}>{c.email || '-'}</td>
                    <td>{relCount > 0 ? <span className="badge badge-gray">{relCount}건</span> : <span style={{ color: 'var(--gray-400)', fontSize: 12 }}>-</span>}</td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => openClientModal(c.id)}>수정</button>
                      <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteClient(c.id)}>삭제</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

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
          <div className="form-group">
            <label>진행률 <span style={{ fontSize: 11, color: '#888', fontWeight: 400 }}>(자동 계산)</span></label>
            <div style={{ padding: '10px 12px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 13, color: '#444', lineHeight: 1.6 }}>
              {(() => {
                const previewP = { ...form, id: editId || '_preview', startDate: form.startDate, endDate: form.endDate, status: form.status }
                const auto = calcProjectProgress(previewP, constructionSchedules)
                return <>
                  현재 진행률: <strong style={{ fontSize: 16 }}>{auto}%</strong><br />
                  <span style={{ fontSize: 11, color: '#666' }}>
                    {form.status === '완료' ? '완료 상태 → 100%'
                      : (constructionSchedules.find(s => s.projectId === editId)
                        ? '공정 스케줄의 단계별 진행률·일정 기반'
                        : '시작일~종료일 기반 (공정 스케줄 등록 시 더 정확)')}
                  </span>
                </>
              })()}
            </div>
          </div>
        </div>
        <div className="form-group"><label>메모</label><textarea rows={3} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
      </Modal>

      <Modal show={showClientModal} onClose={() => setShowClientModal(false)} title={clientEditId ? '고객 수정' : '새 고객'}
        footer={<><button className="btn btn-outline" onClick={() => setShowClientModal(false)}>취소</button><button className="btn btn-primary" onClick={saveClient}>저장</button></>}>
        <div className="form-row">
          <div className="form-group"><label>고객명 *</label><input value={clientForm.name || ''} onChange={e => setClientForm({ ...clientForm, name: e.target.value })} /></div>
          <div className="form-group"><label>연락처</label><input value={clientForm.phone || ''} onChange={e => setClientForm({ ...clientForm, phone: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>주소</label><input value={clientForm.address || ''} onChange={e => setClientForm({ ...clientForm, address: e.target.value })} /></div>
        <div className="form-group"><label>이메일</label><input value={clientForm.email || ''} onChange={e => setClientForm({ ...clientForm, email: e.target.value })} /></div>
        <div className="form-group"><label>메모</label><textarea rows={3} value={clientForm.memo || ''} onChange={e => setClientForm({ ...clientForm, memo: e.target.value })} /></div>
      </Modal>
    </div>
  )
}
