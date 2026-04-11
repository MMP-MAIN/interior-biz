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

const RISK_SCENARIOS = [
  { title: '공사 지연', desc: '자재 수급 문제, 인력 부족, 날씨 등으로 공사 기간이 초과되는 경우', actions: ['공정표 재조정', '고객 사전 통보', '추가 인력 투입 검토', '지체상금 조항 확인'] },
  { title: '자재 하자', desc: '자재 불량, 색상 차이, 규격 불일치 등', actions: ['즉시 사진 촬영 및 기록', '업체에 교환/환불 요청', '대체 자재 확보', '고객 동의 후 시공'] },
  { title: '시공 하자', desc: '시공 품질 불량, 마감 불량 등', actions: ['하자 부위 확인 및 기록', '담당 업체에 재시공 요청', '7일 이내 보수 완료', '고객 확인서 수령'] },
  { title: '안전사고', desc: '작업자 부상, 화재, 감전 등', actions: ['즉시 119 신고', '현장 안전 확보', '사고 경위서 작성', '보험사 연락', '관할 노동청 신고'] },
  { title: '고객 민원', desc: '소음, 분진, 주차, 엘리베이터 사용 등', actions: ['입주민 사전 공지', '작업 시간 준수 (08:00~18:00)', '분진 방지 조치', '민원 발생 시 즉시 대응'] },
  { title: '대금 미수', desc: '기성금 또는 잔금 미입금', actions: ['입금 일정 사전 확인', '미입금 시 독촉장 발송', '7일 이상 연체 시 공사 중지 통보', '법적 조치 검토'] }
]

const DISPUTE_GUIDE = [
  { level: '1단계: 내부 해결', color: '#22c55e', items: ['고객 불만 경청 및 기록', '현장 확인 및 사진 촬영', '담당자 직접 면담', '합리적 보상안 제시 (부분 재시공, 할인 등)', '합의서 작성 및 서명'] },
  { level: '2단계: 중재/조정', color: '#f59e0b', items: ['대한상사중재원 중재 신청', '소비자보호원 조정 신청 (1372)', '한국소비자원 피해구제 신청', '건설분쟁조정위원회 조정 신청', '조정안 수락 또는 거부 결정'] },
  { level: '3단계: 법적 조치', color: '#ef4444', items: ['내용증명 발송', '민사소송 제기 (소액: 3천만원 이하)', '가압류/가처분 신청 (필요시)', '변호사 선임 및 법률 자문', '판결 이행 또는 항소'] }
]

const EMERGENCY_CONTACTS = [
  { name: '소비자상담센터', number: '1372', note: '공정거래위원회' },
  { name: '건설분쟁조정위원회', number: '1588-2042', note: '국토교통부' },
  { name: '대한법률구조공단', number: '132', note: '무료 법률 상담' },
  { name: '대한상사중재원', number: '02-551-2000', note: '상사 분쟁 중재' },
  { name: '한국소비자원', number: '043-880-5500', note: '피해 구제 신청' }
]

export default function Manual() {
  const { get, set, uid } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('checklist')
  const [showConsultModal, setShowConsultModal] = useState(false)
  const [showConceptModal, setShowConceptModal] = useState(false)
  const [consultForm, setConsultForm] = useState({})
  const [consultEditId, setConsultEditId] = useState(null)
  const [conceptForm, setConceptForm] = useState({})
  const [conceptEditId, setConceptEditId] = useState(null)
  const [selectedProject, setSelectedProject] = useState('')
  const [riskSearch, setRiskSearch] = useState('')

  const projects = get('projects')
  const clients = get('clients')
  const consultLogs = get('consultLogs') || []
  const conceptBoards = get('conceptBoards') || []

  // Checklist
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
    if (id) { const l = consultLogs.find(x => x.id === id); if (l) { setConsultForm(l); setConsultEditId(id) } }
    else { setConsultForm({ projectId: '', clientId: '', date: new Date().toISOString().split('T')[0], content: '', requests: '', todo: '', nextDate: '' }); setConsultEditId(null) }
    setShowConsultModal(true)
  }
  const saveConsult = () => {
    if (!consultForm.content) { alert('상담 내용을 입력하세요.'); return }
    const all = [...consultLogs]
    const data = { id: consultEditId || uid(), ...consultForm }
    if (consultEditId) { const i = all.findIndex(l => l.id === consultEditId); if (i >= 0) all[i] = data }
    else all.unshift(data)
    set('consultLogs', all)
    setShowConsultModal(false)
    showToast('상담일지 저장 완료')
  }

  // Concept board
  const openConceptModal = (id) => {
    if (id) { const cb = conceptBoards.find(x => x.id === id); if (cb) { setConceptForm(cb); setConceptEditId(id) } }
    else { setConceptForm({ projectId: '', name: '', date: new Date().toISOString().split('T')[0], colors: ['#ffffff', '#e5e5e5', '#111111', '#b45309'], keywords: '', desc: '', floor: '', wall: '', ceiling: '', kitchen: '', bath: '', lighting: '', special: '', budget: '' }); setConceptEditId(null) }
    setShowConceptModal(true)
  }
  const saveConcept = () => {
    if (!conceptForm.name) { alert('컨셉명을 입력하세요.'); return }
    const all = [...conceptBoards]
    const data = { id: conceptEditId || uid(), ...conceptForm }
    if (conceptEditId) { const i = all.findIndex(b => b.id === conceptEditId); if (i >= 0) all[i] = data }
    else all.unshift(data)
    set('conceptBoards', all)
    setShowConceptModal(false)
    showToast('컨셉보드 저장 완료')
  }

  const filteredRisks = riskSearch ? RISK_SCENARIOS.filter(r => (r.title + r.desc + r.actions.join('')).toLowerCase().includes(riskSearch.toLowerCase())) : RISK_SCENARIOS

  return (
    <div>
      <div className="page-header"><h2>운영 매뉴얼</h2></div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'checklist' ? ' active' : ''}`} onClick={() => setTab('checklist')}>체크리스트</button>
        <button className={`tab-btn${tab === 'consult' ? ' active' : ''}`} onClick={() => setTab('consult')}>상담일지</button>
        <button className={`tab-btn${tab === 'concept' ? ' active' : ''}`} onClick={() => setTab('concept')}>컨셉보드</button>
        <button className={`tab-btn${tab === 'risk' ? ' active' : ''}`} onClick={() => setTab('risk')}>리스크 대응</button>
        <button className={`tab-btn${tab === 'dispute' ? ' active' : ''}`} onClick={() => setTab('dispute')}>분쟁/위기</button>
      </div>

      {/* 체크리스트 */}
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

      {/* 상담일지 */}
      {tab === 'consult' && (
        <div>
          <div style={{ marginBottom: 16 }}><button className="btn btn-primary" onClick={() => openConsultModal()}>+ 상담일지 작성</button></div>
          {consultLogs.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>상담일지가 없습니다.</div> : consultLogs.map(l => {
            const pName = (projects.find(p => p.id === l.projectId) || {}).name || '-'
            return (
              <div key={l.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div><strong>{l.date}</strong> | {pName}</div>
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

      {/* 컨셉보드 */}
      {tab === 'concept' && (
        <div>
          <div style={{ marginBottom: 16 }}><button className="btn btn-primary" onClick={() => openConceptModal()}>+ 새 컨셉보드</button></div>
          {conceptBoards.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>컨셉보드가 없습니다.</div> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {conceptBoards.map(cb => {
                const pName = (projects.find(p => p.id === cb.projectId) || {}).name || '-'
                return (
                  <div key={cb.id} style={{ border: '2px solid #e5e5e5', borderRadius: 14, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', height: 48 }}>
                      {(cb.colors || []).map((c, i) => <div key={i} style={{ flex: 1, background: c }}></div>)}
                    </div>
                    <div style={{ padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <strong style={{ fontSize: 16 }}>{cb.name || '무제'}</strong>
                        <span style={{ fontSize: 12, color: '#888', marginLeft: 'auto' }}>{cb.date || ''}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#555', marginBottom: 8 }}>{pName}</div>
                      {cb.keywords && <div style={{ marginBottom: 8 }}>{cb.keywords.split(',').map((k, i) => <span key={i} style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 12, background: '#f5f5f5', border: '1px solid #ddd', fontSize: 11, margin: 2 }}>{k.trim()}</span>)}</div>}
                      {cb.desc && <div style={{ fontSize: 13, color: '#555', marginBottom: 10, lineHeight: 1.5 }}>{cb.desc}</div>}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px', fontSize: 12, color: '#666' }}>
                        {cb.floor && <div>바닥: <strong>{cb.floor}</strong></div>}
                        {cb.wall && <div>벽면: <strong>{cb.wall}</strong></div>}
                        {cb.ceiling && <div>천장: <strong>{cb.ceiling}</strong></div>}
                        {cb.kitchen && <div>주방: <strong>{cb.kitchen}</strong></div>}
                        {cb.bath && <div>욕실: <strong>{cb.bath}</strong></div>}
                        {cb.lighting && <div>조명: <strong>{cb.lighting}</strong></div>}
                      </div>
                      {cb.budget && <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700 }}>예산: {cb.budget}</div>}
                      {cb.special && <div style={{ marginTop: 6, padding: '6px 10px', background: '#fffbeb', borderRadius: 6, fontSize: 12 }}>{cb.special}</div>}
                      <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openConceptModal(cb.id)}>수정</button>
                        <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('삭제?')) set('conceptBoards', conceptBoards.filter(x => x.id !== cb.id)) }}>삭제</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 리스크 대응 */}
      {tab === 'risk' && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <input type="text" placeholder="리스크 검색..." value={riskSearch} onChange={e => setRiskSearch(e.target.value)} style={{ padding: '10px 14px', border: '1px solid var(--gray-300)', borderRadius: 10, fontSize: 14, width: 300 }} />
          </div>
          <div className="card"><div className="card-body">
            {filteredRisks.map((risk, i) => (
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

      {/* 분쟁/위기 대응 */}
      {tab === 'dispute' && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>&#9888; 분쟁 해결 3단계 프로세스</h3></div>
            <div className="card-body">
              {DISPUTE_GUIDE.map((stage, i) => (
                <div key={i} style={{ border: `2px solid ${stage.color}`, borderRadius: 14, padding: 20, marginBottom: 16 }}>
                  <h4 style={{ fontSize: 16, fontWeight: 700, color: stage.color, marginBottom: 12 }}>{stage.level}</h4>
                  <ol style={{ paddingLeft: 20, fontSize: 14, lineHeight: 2 }}>
                    {stage.items.map((item, j) => <li key={j}>{item}</li>)}
                  </ol>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>&#128222; 긴급 연락처</h3></div>
            <div className="card-body">
              <table>
                <thead><tr><th>기관</th><th>연락처</th><th>비고</th></tr></thead>
                <tbody>
                  {EMERGENCY_CONTACTS.map((c, i) => (
                    <tr key={i}>
                      <td><strong>{c.name}</strong></td>
                      <td style={{ fontSize: 16, fontWeight: 700 }}>{c.number}</td>
                      <td style={{ color: 'var(--gray-500)' }}>{c.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 상담일지 모달 */}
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

      {/* 컨셉보드 모달 */}
      <Modal show={showConceptModal} onClose={() => setShowConceptModal(false)} title={conceptEditId ? '컨셉보드 수정' : '새 컨셉보드'} wide
        footer={<><button className="btn btn-outline" onClick={() => setShowConceptModal(false)}>취소</button><button className="btn btn-primary" onClick={saveConcept}>저장</button></>}>
        <div className="form-row-3">
          <div className="form-group"><label>프로젝트</label>
            <select value={conceptForm.projectId || ''} onChange={e => setConceptForm({ ...conceptForm, projectId: e.target.value })}>
              <option value="">-- 선택 --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>컨셉명 *</label><input value={conceptForm.name || ''} onChange={e => setConceptForm({ ...conceptForm, name: e.target.value })} /></div>
          <div className="form-group"><label>작성일</label><input type="date" value={conceptForm.date || ''} onChange={e => setConceptForm({ ...conceptForm, date: e.target.value })} /></div>
        </div>
        <div className="form-group">
          <label>컬러 팔레트</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {(conceptForm.colors || ['#ffffff', '#e5e5e5', '#111111', '#b45309']).map((c, i) => (
              <input key={i} type="color" value={c} onChange={e => { const cols = [...(conceptForm.colors || [])]; cols[i] = e.target.value; setConceptForm({ ...conceptForm, colors: cols }) }} style={{ width: 48, height: 48, border: '2px solid #ddd', borderRadius: 8, cursor: 'pointer' }} />
            ))}
          </div>
        </div>
        <div className="form-group"><label>키워드 (쉼표 구분)</label><input value={conceptForm.keywords || ''} onChange={e => setConceptForm({ ...conceptForm, keywords: e.target.value })} placeholder="모던, 미니멀, 내추럴..." /></div>
        <div className="form-group"><label>컨셉 설명</label><textarea rows={3} value={conceptForm.desc || ''} onChange={e => setConceptForm({ ...conceptForm, desc: e.target.value })} /></div>
        <div className="form-row-3">
          <div className="form-group"><label>바닥재</label><input value={conceptForm.floor || ''} onChange={e => setConceptForm({ ...conceptForm, floor: e.target.value })} /></div>
          <div className="form-group"><label>벽면</label><input value={conceptForm.wall || ''} onChange={e => setConceptForm({ ...conceptForm, wall: e.target.value })} /></div>
          <div className="form-group"><label>천장</label><input value={conceptForm.ceiling || ''} onChange={e => setConceptForm({ ...conceptForm, ceiling: e.target.value })} /></div>
        </div>
        <div className="form-row-3">
          <div className="form-group"><label>주방</label><input value={conceptForm.kitchen || ''} onChange={e => setConceptForm({ ...conceptForm, kitchen: e.target.value })} /></div>
          <div className="form-group"><label>욕실</label><input value={conceptForm.bath || ''} onChange={e => setConceptForm({ ...conceptForm, bath: e.target.value })} /></div>
          <div className="form-group"><label>조명</label><input value={conceptForm.lighting || ''} onChange={e => setConceptForm({ ...conceptForm, lighting: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>예산</label><input value={conceptForm.budget || ''} onChange={e => setConceptForm({ ...conceptForm, budget: e.target.value })} /></div>
          <div className="form-group"><label>특이사항</label><input value={conceptForm.special || ''} onChange={e => setConceptForm({ ...conceptForm, special: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  )
}
