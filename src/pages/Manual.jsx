import { useState } from 'react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'

const CHECKLIST_STEPS = [
  { id: 'consult', label: '1. 상담/현장방문', tasks: ['고객 요구사항 파악', '현장 실측', '예산 확인', '시공 가능 여부 검토'] },
  { id: 'design', label: '2. 설계/견적', tasks: ['도면 작성', '자재 선정', '견적서 작성', '고객 확인/수정'] },
  { id: 'contract', label: '3. 계약', tasks: ['계약서 작성', '계약금 수령', '공정표 작성', '자재 발주'] },
  { id: 'demolish', label: '4. 철거/보양', tasks: ['보양 작업', '철거 공사', '폐기물 처리', '구조 확인'] },
  { id: 'construct', label: '5. 시공', tasks: ['설비 공사', '전기 공사', '목공사', '타일 공사', '도장/도배', '바닥 공사'] },
  { id: 'finish', label: '6. 마감/검수', tasks: ['마감재 시공', '조명/설비 설치', '자체 검수', '고객 검수'] },
  { id: 'handover', label: '7. 입주/인수', tasks: ['입주 청소', '하자 보수', '잔금 수령', '하자보증서 발급'] }
]

export default function Manual() {
  const { get, set } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('checklist')
  const [showConsultModal, setShowConsultModal] = useState(false)
  const [consultForm, setConsultForm] = useState({})
  const [consultEditId, setConsultEditId] = useState(null)
  const [selectedProject, setSelectedProject] = useState('')

  const projects = get('projects')
  const clients = get('clients')
  const consultLogs = get('consultLogs') || []

  // Checklist state from docExpenses (reusing same collection)
  const checkData = get('docExpenses').filter(e => e.type === 'checklist') || []

  const isChecked = (projId, stepId, taskIdx) => {
    const item = checkData.find(e => e.docId === projId && e.type === 'checklist')
    return item?.data?.[`${stepId}_${taskIdx}`] || false
  }

  const toggleCheck = (projId, stepId, taskIdx) => {
    const all = [...get('docExpenses')]
    let idx = all.findIndex(e => e.docId === projId && e.type === 'checklist')
    if (idx < 0) { all.push({ docId: projId, type: 'checklist', data: {} }); idx = all.length - 1 }
    const key = `${stepId}_${taskIdx}`
    const data = { ...(all[idx].data || {}) }
    data[key] = !data[key]
    all[idx] = { ...all[idx], data }
    set('docExpenses', all)
  }

  // Consult log
  const openConsultModal = (id) => {
    if (id) {
      const l = consultLogs.find(x => x.id === id)
      if (l) { setConsultForm(l); setConsultEditId(id) }
    } else {
      setConsultForm({ projectId: '', clientId: '', date: new Date().toISOString().split('T')[0], content: '', requests: '', todo: '', nextDate: '' })
      setConsultEditId(null)
    }
    setShowConsultModal(true)
  }

  const saveConsult = () => {
    if (!consultForm.content) { alert('상담 내용을 입력하세요.'); return }
    const all = [...consultLogs]
    const data = { id: consultEditId || Date.now().toString(36) + Math.random().toString(36).substr(2, 5), ...consultForm }
    if (consultEditId) { const i = all.findIndex(l => l.id === consultEditId); if (i >= 0) all[i] = data }
    else all.unshift(data)
    set('consultLogs', all)
    setShowConsultModal(false)
    showToast('상담일지 저장 완료')
  }

  return (
    <div>
      <div className="page-header"><h2>운영 매뉴얼</h2></div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'checklist' ? ' active' : ''}`} onClick={() => setTab('checklist')}>체크리스트</button>
        <button className={`tab-btn${tab === 'consult' ? ' active' : ''}`} onClick={() => setTab('consult')}>상담일지</button>
        <button className={`tab-btn${tab === 'risk' ? ' active' : ''}`} onClick={() => setTab('risk')}>리스크 대응</button>
      </div>

      {tab === 'checklist' && (
        <div>
          <div className="form-group" style={{ maxWidth: 300, marginBottom: 20 }}>
            <label>프로젝트 선택</label>
            <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
              <option value="">-- 선택 --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          {selectedProject ? CHECKLIST_STEPS.map(step => (
            <div key={step.id} className="card" style={{ marginBottom: 12 }}>
              <div className="card-header"><h3>{step.label}</h3></div>
              <div className="card-body">
                {step.tasks.map((task, ti) => (
                  <label key={ti} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--gray-100)', cursor: 'pointer', fontSize: 14 }}>
                    <input type="checkbox" checked={isChecked(selectedProject, step.id, ti)} onChange={() => toggleCheck(selectedProject, step.id, ti)} style={{ width: 20, height: 20, accentColor: '#111' }} />
                    <span style={{ textDecoration: isChecked(selectedProject, step.id, ti) ? 'line-through' : 'none', color: isChecked(selectedProject, step.id, ti) ? 'var(--gray-400)' : 'inherit' }}>{task}</span>
                  </label>
                ))}
              </div>
            </div>
          )) : <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>프로젝트를 선택하면 체크리스트가 표시됩니다.</div>}
        </div>
      )}

      {tab === 'consult' && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={() => openConsultModal()}>+ 상담일지 작성</button>
          </div>
          {consultLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>상담일지가 없습니다.</div>
          ) : consultLogs.map(l => {
            const pName = (projects.find(p => p.id === l.projectId) || {}).name || '-'
            const cName = (clients.find(c => c.id === l.clientId) || {}).name || '-'
            return (
              <div key={l.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div><strong>{l.date}</strong> | {pName} | {cName}</div>
                    <div>
                      <button className="btn btn-outline btn-sm" onClick={() => openConsultModal(l.id)}>수정</button>
                      <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => { if (confirm('삭제?')) set('consultLogs', consultLogs.filter(x => x.id !== l.id)) }}>삭제</button>
                    </div>
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{l.content}</div>
                  {l.requests && <div style={{ marginTop: 8, padding: '8px 12px', background: '#fffbeb', borderRadius: 8, fontSize: 13 }}><strong>고객 요청:</strong> {l.requests}</div>}
                  {l.todo && <div style={{ marginTop: 6, padding: '8px 12px', background: '#f0fdf4', borderRadius: 8, fontSize: 13 }}><strong>후속조치:</strong> {l.todo}</div>}
                  {l.nextDate && <div style={{ marginTop: 6, fontSize: 12, color: '#2563eb' }}>다음 일정: {l.nextDate}</div>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'risk' && (
        <div>
          <div className="card"><div className="card-body">
            <h3 style={{ marginBottom: 16 }}>리스크 대응 매뉴얼</h3>
            {[
              { title: '공사 지연', desc: '자재 수급 문제, 인력 부족, 날씨 등으로 공사 기간이 초과되는 경우', actions: ['공정표 재조정', '고객 사전 통보', '추가 인력 투입 검토', '지체상금 조항 확인'] },
              { title: '자재 하자', desc: '자재 불량, 색상 차이, 규격 불일치 등', actions: ['즉시 사진 촬영 및 기록', '업체에 교환/환불 요청', '대체 자재 확보', '고객 동의 후 시공'] },
              { title: '시공 하자', desc: '시공 품질 불량, 마감 불량 등', actions: ['하자 부위 확인 및 기록', '담당 업체에 재시공 요청', '7일 이내 보수 완료', '고객 확인서 수령'] },
              { title: '안전사고', desc: '작업자 부상, 화재, 감전 등', actions: ['즉시 119 신고', '현장 안전 확보', '사고 경위서 작성', '보험사 연락', '관할 노동청 신고'] },
              { title: '고객 민원', desc: '소음, 분진, 주차, 엘리베이터 사용 등', actions: ['입주민 사전 공지', '작업 시간 준수 (08:00~18:00)', '분진 방지 조치', '민원 발생 시 즉시 대응'] },
              { title: '대금 미수', desc: '기성금 또는 잔금 미입금', actions: ['입금 일정 사전 확인', '미입금 시 독촉장 발송', '7일 이상 연체 시 공사 중지 통보', '법적 조치 검토'] }
            ].map((risk, i) => (
              <div key={i} style={{ border: '1px solid var(--gray-200)', borderRadius: 12, marginBottom: 10, overflow: 'hidden' }}>
                <div style={{ padding: '14px 16px', background: 'var(--gray-50)', fontWeight: 700, fontSize: 15 }}>{risk.title}</div>
                <div style={{ padding: 16 }}>
                  <div style={{ fontSize: 13, color: 'var(--gray-600)', marginBottom: 8 }}>{risk.desc}</div>
                  <div style={{ fontSize: 13 }}>
                    <strong>대응 절차:</strong>
                    <ol style={{ paddingLeft: 20, marginTop: 4 }}>
                      {risk.actions.map((a, j) => <li key={j} style={{ marginBottom: 4 }}>{a}</li>)}
                    </ol>
                  </div>
                </div>
              </div>
            ))}
          </div></div>
        </div>
      )}

      <Modal show={showConsultModal} onClose={() => setShowConsultModal(false)} title={consultEditId ? '상담일지 수정' : '상담일지 작성'}
        footer={<><button className="btn btn-outline" onClick={() => setShowConsultModal(false)}>취소</button><button className="btn btn-primary" onClick={saveConsult}>저장</button></>}>
        <div className="form-row">
          <div className="form-group"><label>프로젝트</label>
            <select value={consultForm.projectId || ''} onChange={e => setConsultForm({ ...consultForm, projectId: e.target.value })}>
              <option value="">-- 선택 --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>날짜</label><input type="date" value={consultForm.date || ''} onChange={e => setConsultForm({ ...consultForm, date: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>상담 내용 *</label><textarea rows={5} value={consultForm.content || ''} onChange={e => setConsultForm({ ...consultForm, content: e.target.value })} /></div>
        <div className="form-group"><label>고객 요청사항</label><textarea rows={2} value={consultForm.requests || ''} onChange={e => setConsultForm({ ...consultForm, requests: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>후속조치</label><input value={consultForm.todo || ''} onChange={e => setConsultForm({ ...consultForm, todo: e.target.value })} /></div>
          <div className="form-group"><label>다음 일정</label><input type="date" value={consultForm.nextDate || ''} onChange={e => setConsultForm({ ...consultForm, nextDate: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  )
}
