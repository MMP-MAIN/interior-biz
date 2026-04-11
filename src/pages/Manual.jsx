import { useState } from 'react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { CHECKLIST_PHASES, CONSULT_TYPES, CONSULT_METHODS, RISK_SCENARIOS, RISK_MATRIX, DISPUTE_TABLE, CRISIS_LEVELS, CRISIS_PROTOCOL, QUALITY_STANDARDS, DEFECT_CLASSES, REQUIRED_DOCS, EMERGENCY_CONTACTS } from '../constants/manual'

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
  const [openRisks, setOpenRisks] = useState({})

  const projects = get('projects')
  const clients = get('clients')
  const consultLogs = get('consultLogs') || []
  const conceptBoards = get('conceptBoards') || []

  // Checklist
  const checkData = get('docExpenses').filter(e => e.type === 'checklist') || []
  const isChecked = (projId, stepId) => {
    const item = checkData.find(e => e.docId === projId && e.type === 'checklist')
    return item?.data?.[stepId] || false
  }
  const toggleCheck = (projId, stepId) => {
    const all = [...get('docExpenses')]
    let idx = all.findIndex(e => e.docId === projId && e.type === 'checklist')
    if (idx < 0) { all.push({ docId: projId, type: 'checklist', data: {} }); idx = all.length - 1 }
    const data = { ...(all[idx].data || {}) }
    data[stepId] = !data[stepId]
    all[idx] = { ...all[idx], data }
    set('docExpenses', all)
  }

  // Consult
  const openConsultModal = (id) => {
    if (id) { const l = consultLogs.find(x => x.id === id); if (l) { setConsultForm(l); setConsultEditId(id) } }
    else { setConsultForm({ projectId: '', clientId: '', date: new Date().toISOString().split('T')[0], consultType: '초기상담', method: '대면', staff: '', content: '', requests: '', todo: '', nextDate: '' }); setConsultEditId(null) }
    setShowConsultModal(true)
  }
  const saveConsult = () => {
    if (!consultForm.content) { alert('상담 내용을 입력하세요.'); return }
    const all = [...consultLogs]
    const data = { id: consultEditId || uid(), ...consultForm }
    if (consultEditId) { const i = all.findIndex(l => l.id === consultEditId); if (i >= 0) all[i] = data } else all.unshift(data)
    set('consultLogs', all); setShowConsultModal(false); showToast('상담일지 저장 완료')
  }

  // Concept
  const openConceptModal = (id) => {
    if (id) { const cb = conceptBoards.find(x => x.id === id); if (cb) { setConceptForm(cb); setConceptEditId(id) } }
    else { setConceptForm({ projectId: '', name: '', date: new Date().toISOString().split('T')[0], colors: ['#ffffff', '#e5e5e5', '#111111', '#b45309'], keywords: '', desc: '', floor: '', wall: '', ceiling: '', kitchen: '', bath: '', lighting: '', special: '', budget: '' }); setConceptEditId(null) }
    setShowConceptModal(true)
  }
  const saveConcept = () => {
    if (!conceptForm.name) { alert('컨셉명을 입력하세요.'); return }
    const all = [...conceptBoards]
    const data = { id: conceptEditId || uid(), ...conceptForm }
    if (conceptEditId) { const i = all.findIndex(b => b.id === conceptEditId); if (i >= 0) all[i] = data } else all.unshift(data)
    set('conceptBoards', all); setShowConceptModal(false); showToast('컨셉보드 저장 완료')
  }

  const toggleRisk = (key) => setOpenRisks(prev => ({ ...prev, [key]: !prev[key] }))

  const tabs = [
    { key: 'checklist', label: '체크리스트' },
    { key: 'consult', label: '상담일지' },
    { key: 'concept', label: '컨셉보드' },
    { key: 'risk', label: '리스크 대응' },
    { key: 'dispute', label: '분쟁/위기' },
    { key: 'quality', label: '품질 관리' },
    { key: 'templates', label: '문서 양식' }
  ]

  return (
    <div>
      <div className="page-header"><h2>운영 매뉴얼</h2></div>

      <div className="tabs" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
        {tabs.map(t => <button key={t.key} className={`tab-btn${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)} style={{ whiteSpace: 'nowrap' }}>{t.label}</button>)}
      </div>

      {/* ===== 체크리스트 ===== */}
      {tab === 'checklist' && (
        <div>
          <div className="form-group" style={{ maxWidth: 300, marginBottom: 20 }}>
            <label>프로젝트 선택</label>
            <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
              <option value="">-- 선택 --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          {selectedProject ? CHECKLIST_PHASES.map(phase => {
            const done = phase.steps.filter(s => isChecked(selectedProject, s.id)).length
            const total = phase.steps.length
            return (
              <div key={phase.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-header">
                  <h3 style={{ fontSize: 15 }}>{phase.label}</h3>
                  <span style={{ fontSize: 13, color: done === total ? '#22c55e' : 'var(--gray-500)' }}>{done}/{total}</span>
                </div>
                <div className="card-body" style={{ padding: '8px 20px' }}>
                  {phase.steps.map(step => (
                    <label key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--gray-100)', cursor: 'pointer', fontSize: 14 }}>
                      <input type="checkbox" checked={isChecked(selectedProject, step.id)} onChange={() => toggleCheck(selectedProject, step.id)} style={{ width: 20, height: 20, accentColor: '#111', flexShrink: 0 }} />
                      <span style={{ textDecoration: isChecked(selectedProject, step.id) ? 'line-through' : 'none', color: isChecked(selectedProject, step.id) ? 'var(--gray-400)' : 'inherit' }}>{step.id}. {step.text}</span>
                    </label>
                  ))}
                </div>
              </div>
            )
          }) : <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>프로젝트를 선택하면 체크리스트가 표시됩니다.</div>}
        </div>
      )}

      {/* ===== 상담일지 ===== */}
      {tab === 'consult' && (
        <div>
          <div style={{ marginBottom: 16 }}><button className="btn btn-primary" onClick={() => openConsultModal()}>+ 상담일지 작성</button></div>
          {consultLogs.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>상담일지가 없습니다.</div> : consultLogs.map(l => (
            <div key={l.id} className="card" style={{ marginBottom: 12 }}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong>{l.date}</strong>
                    {l.consultType && <span className="badge badge-blue">{l.consultType}</span>}
                    {l.method && <span className="badge badge-gray">{l.method}</span>}
                    <span style={{ color: 'var(--gray-500)', fontSize: 13 }}>{(projects.find(p => p.id === l.projectId) || {}).name || ''}</span>
                  </div>
                  <div className="btn-group">
                    <button className="btn btn-outline btn-sm" onClick={() => openConsultModal(l.id)}>수정</button>
                    <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('삭제?')) set('consultLogs', consultLogs.filter(x => x.id !== l.id)) }}>삭제</button>
                  </div>
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{l.content}</div>
                {l.requests && <div style={{ marginTop: 8, padding: '8px 12px', background: '#fffbeb', borderRadius: 8, fontSize: 13 }}><strong>고객 요청:</strong> {l.requests}</div>}
                {l.todo && <div style={{ marginTop: 6, padding: '8px 12px', background: '#f0fdf4', borderRadius: 8, fontSize: 13 }}><strong>후속조치:</strong> {l.todo}</div>}
                {l.nextDate && <div style={{ marginTop: 6, fontSize: 12, color: '#2563eb' }}>다음 일정: {l.nextDate}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== 컨셉보드 ===== */}
      {tab === 'concept' && (
        <div>
          <div style={{ marginBottom: 16 }}><button className="btn btn-primary" onClick={() => openConceptModal()}>+ 새 컨셉보드</button></div>
          {conceptBoards.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>컨셉보드가 없습니다.</div> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {conceptBoards.map(cb => (
                <div key={cb.id} style={{ border: '2px solid #e5e5e5', borderRadius: 14, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', height: 48 }}>{(cb.colors || []).map((c, i) => <div key={i} style={{ flex: 1, background: c }}></div>)}</div>
                  <div style={{ padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}><strong style={{ fontSize: 16 }}>{cb.name || '무제'}</strong><span style={{ fontSize: 12, color: '#888' }}>{cb.date}</span></div>
                    <div style={{ fontSize: 12, color: '#555', marginBottom: 8 }}>{(projects.find(p => p.id === cb.projectId) || {}).name || '-'}</div>
                    {cb.keywords && <div style={{ marginBottom: 8 }}>{cb.keywords.split(',').map((k, i) => <span key={i} style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 12, background: '#f5f5f5', border: '1px solid #ddd', fontSize: 11, margin: 2 }}>{k.trim()}</span>)}</div>}
                    {cb.desc && <div style={{ fontSize: 13, color: '#555', marginBottom: 10, lineHeight: 1.5 }}>{cb.desc}</div>}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px', fontSize: 12, color: '#666' }}>
                      {cb.floor && <div>바닥: <strong>{cb.floor}</strong></div>}
                      {cb.wall && <div>벽면: <strong>{cb.wall}</strong></div>}
                      {cb.ceiling && <div>천장: <strong>{cb.ceiling}</strong></div>}
                      {cb.lighting && <div>조명: <strong>{cb.lighting}</strong></div>}
                    </div>
                    {cb.budget && <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700 }}>예산: {cb.budget}</div>}
                    <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => openConceptModal(cb.id)}>수정</button>
                      <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('삭제?')) set('conceptBoards', conceptBoards.filter(x => x.id !== cb.id)) }}>삭제</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== 리스크 대응 ===== */}
      {tab === 'risk' && (
        <div>
          <input type="text" placeholder="리스크 검색..." value={riskSearch} onChange={e => setRiskSearch(e.target.value)} style={{ padding: '10px 14px', border: '1px solid var(--gray-300)', borderRadius: 10, fontSize: 14, width: '100%', maxWidth: 400, marginBottom: 16 }} />

          {/* Risk Matrix */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>리스크 매트릭스 (영향도 x 확률)</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 13, minWidth: 500 }}>
                <thead><tr><th>확률 \ 영향도</th>{RISK_MATRIX.header.map(h => <th key={h} style={{ textAlign: 'center' }}>{h}</th>)}</tr></thead>
                <tbody>{RISK_MATRIX.rows.map((r, i) => (
                  <tr key={i}><td style={{ fontWeight: 700 }}>{r.label}</td>{r.cells.map((c, j) => <td key={j} style={{ textAlign: 'center', background: j === 2 || (i === 0 && j >= 1) ? '#fee2e2' : j === 1 ? '#fef3c7' : '#f0fdf4', fontSize: 12 }}>{c}</td>)}</tr>
                ))}</tbody>
              </table>
            </div>
          </div>

          {/* Risk Scenarios */}
          {RISK_SCENARIOS.filter(cat => !riskSearch || cat.items.some(it => (it.title + it.desc + JSON.stringify(it.immediate || []) + JSON.stringify(it.followup || [])).toLowerCase().includes(riskSearch.toLowerCase()))).map((cat, ci) => (
            <div key={ci} className="card" style={{ marginBottom: 16 }}>
              <div className="card-header"><h3>{cat.category}</h3><span className={`badge ${cat.priority === 'HIGHEST' ? 'badge-red' : cat.priority === 'HIGH' ? 'badge-orange' : 'badge-gray'}`}>{cat.priority}</span></div>
              <div className="card-body" style={{ padding: 0 }}>
                {cat.items.map((item, ii) => {
                  const key = `${ci}_${ii}`
                  const isOpen = openRisks[key]
                  return (
                    <div key={ii} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                      <div onClick={() => toggleRisk(key)} style={{ padding: '14px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, background: isOpen ? 'var(--gray-50)' : 'transparent' }}>
                        <span style={{ fontSize: 10, transition: 'transform .2s', transform: isOpen ? 'rotate(90deg)' : 'rotate(0)' }}>{'\u25B6'}</span>
                        <strong style={{ fontSize: 14 }}>{item.title}</strong>
                        <span style={{ flex: 1, fontSize: 13, color: 'var(--gray-500)', marginLeft: 8 }}>{item.desc}</span>
                      </div>
                      {isOpen && (
                        <div style={{ padding: '0 20px 16px', fontSize: 13, lineHeight: 1.8 }}>
                          {item.immediate && <div style={{ marginBottom: 8 }}><strong style={{ color: '#c00' }}>즉시 대응:</strong><ul style={{ paddingLeft: 20, margin: '4px 0' }}>{item.immediate.map((a, i) => <li key={i}>{a}</li>)}</ul></div>}
                          {item.followup && <div style={{ marginBottom: 8 }}><strong style={{ color: '#2563eb' }}>후속 대응:</strong><ul style={{ paddingLeft: 20, margin: '4px 0' }}>{item.followup.map((a, i) => <li key={i}>{a}</li>)}</ul></div>}
                          {item.defense && <div style={{ padding: '8px 12px', background: '#f0fdf4', borderRadius: 8, fontSize: 13 }}><strong>방어 멘트:</strong> "{item.defense}"</div>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== 분쟁/위기 ===== */}
      {tab === 'dispute' && (
        <div>
          {/* Dispute Table */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>분쟁 유형별 3단계 대응</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 13, minWidth: 600 }}>
                <thead><tr><th>유형</th><th>1단계 자체해결</th><th>2단계 외부조정</th><th>3단계 법적조치</th></tr></thead>
                <tbody>{DISPUTE_TABLE.map((d, i) => <tr key={i}><td style={{ fontWeight: 600 }}>{d.type}</td><td>{d.step1}</td><td>{d.step2}</td><td>{d.step3}</td></tr>)}</tbody>
              </table>
            </div>
          </div>

          {/* Crisis Levels */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>위기 등급 분류</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 13, minWidth: 500 }}>
                <thead><tr><th>등급</th><th>정의</th><th>예시</th><th>대응시한</th></tr></thead>
                <tbody>{CRISIS_LEVELS.map((c, i) => <tr key={i}><td><span style={{ fontWeight: 700, color: c.color }}>{c.level}</span></td><td>{c.def}</td><td>{c.examples}</td><td style={{ fontWeight: 600 }}>{c.time}</td></tr>)}</tbody>
              </table>
            </div>
          </div>

          {/* Crisis Protocol */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>위기 대응 프로토콜 (6단계)</h3></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                {CRISIS_PROTOCOL.map((p, i) => (
                  <div key={i} style={{ textAlign: 'center', padding: 16, background: 'var(--gray-50)', borderRadius: 12, border: '1px solid var(--gray-200)' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>{i + 1}</div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.step.split('. ')[1]}</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>{p.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="card">
            <div className="card-header"><h3>비상 연락망</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 14 }}>
                <thead><tr><th>기관</th><th>연락처</th><th>비고</th></tr></thead>
                <tbody>{EMERGENCY_CONTACTS.map((c, i) => <tr key={i}><td><strong>{c.icon} {c.name}</strong></td><td style={{ fontSize: 16, fontWeight: 700 }}>{c.number}</td><td style={{ color: 'var(--gray-500)' }}>{c.note}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===== 품질 관리 ===== */}
      {tab === 'quality' && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>감리 품질 기준</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 13, minWidth: 500 }}>
                <thead><tr><th>공정</th><th>점검 기준</th><th>합격 조건</th><th>불합격 시</th></tr></thead>
                <tbody>{QUALITY_STANDARDS.map((q, i) => <tr key={i}><td style={{ fontWeight: 600 }}>{q.process}</td><td>{q.criteria}</td><td style={{ color: '#22c55e' }}>{q.pass}</td><td style={{ color: '#c00' }}>{q.fail}</td></tr>)}</tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>하자 분류 기준</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ fontSize: 13, minWidth: 500 }}>
                <thead><tr><th>등급</th><th>정의</th><th>예시</th><th>보수기한</th><th>담보기간</th></tr></thead>
                <tbody>{DEFECT_CLASSES.map((d, i) => <tr key={i}><td style={{ fontWeight: 700 }}>{d.grade}</td><td>{d.def}</td><td>{d.examples}</td><td>{d.deadline}</td><td>{d.warranty}</td></tr>)}</tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>소송 대비 필수 보관 서류 (최소 5년)</h3></div>
            <div className="card-body">
              {REQUIRED_DOCS.map((d, i) => (
                <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--gray-100)', fontSize: 14, cursor: 'pointer' }}>
                  <input type="checkbox" style={{ width: 18, height: 18, accentColor: '#111' }} />
                  <span>{d}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== 문서 양식 ===== */}
      {tab === 'templates' && (
        <div>
          {/* 감리 보고서 */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>감리 보고서 양식</h3><button className="btn btn-outline btn-sm" onClick={() => { const w = window.open('','','width=800,height=600'); w.document.write('<html><head><title>감리 보고서</title><style>body{font-family:"Malgun Gothic",sans-serif;padding:40px;color:#111;line-height:1.8}h2{border-bottom:2px solid #000;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:10px;font-size:14px}th{background:#f5f5f5;width:120px;text-align:left}@page{margin:20mm}</style></head><body><h2>감리 보고서</h2><table><tr><th>프로젝트명</th><td></td><th>방문일시</th><td></td></tr><tr><th>방문 회차</th><td>___회차 / 총 ___회</td><th>현재 공정</th><td></td></tr><tr><th>공정률</th><td>___% / 공정표 대비</td><th>작성자</th><td></td></tr><tr><th>점검 항목</th><td colspan="3"></td></tr><tr><th>이상 사항</th><td colspan="3"></td></tr><tr><th>시정 요구</th><td colspan="3"></td></tr><tr><th>시공사 대응</th><td colspan="3"></td></tr><tr><th>고객 전달</th><td colspan="3"></td></tr><tr><th>다음 방문</th><td colspan="3"></td></tr><tr><th>첨부 사진</th><td colspan="3">___장</td></tr></table></body></html>'); w.document.close(); setTimeout(() => w.print(), 300) }}>인쇄</button></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '8px 16px', fontSize: 14 }}>
                {['프로젝트명', '방문일시', '방문 회차', '현재 공정', '공정률', '점검 항목', '이상 사항', '시정 요구', '시공사 대응', '고객 전달', '다음 방문', '첨부 사진', '작성자'].map(f => (
                  <><div key={f} style={{ fontWeight: 600, color: 'var(--gray-600)' }}>{f}</div><div style={{ borderBottom: '1px solid var(--gray-200)', minHeight: 24 }}></div></>
                ))}
              </div>
            </div>
          </div>

          {/* 상담 기록서 */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>상담 기록서 양식</h3><button className="btn btn-outline btn-sm" onClick={() => { const w = window.open('','','width=800,height=600'); w.document.write('<html><head><title>상담 기록서</title><style>body{font-family:"Malgun Gothic",sans-serif;padding:40px;color:#111;line-height:1.8}h2{border-bottom:2px solid #000;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:10px;font-size:14px}th{background:#f5f5f5;width:120px;text-align:left}@page{margin:20mm}</style></head><body><h2>상담 기록서</h2><table><tr><th>상담일시</th><td></td><th>상담 채널</th><td>카카오톡 / 전화 / DM / 대면</td></tr><tr><th>고객명</th><td></td><th>연락처</th><td></td></tr><tr><th>공간 유형</th><td>아파트 / 빌라 / 오피스텔 / 상가 / 사무실</td><th>면적</th><td>___평</td></tr><tr><th>예산 범위</th><td colspan="3">___만원 ~ ___만원</td></tr><tr><th>스타일 선호</th><td colspan="3"></td></tr><tr><th>필수 요구</th><td colspan="3"></td></tr><tr><th>추천 패키지</th><td colspan="3">Basic / Standard / Premium</td></tr><tr><th>다음 스텝</th><td colspan="3"></td></tr></table></body></html>'); w.document.close(); setTimeout(() => w.print(), 300) }}>인쇄</button></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 120px 1fr', gap: '8px 16px', fontSize: 14 }}>
                <div style={{ fontWeight: 600 }}>상담일시</div><div style={{ borderBottom: '1px solid var(--gray-200)' }}></div>
                <div style={{ fontWeight: 600 }}>상담 채널</div><div>카카오톡 / 전화 / DM / 대면</div>
                <div style={{ fontWeight: 600 }}>고객명</div><div style={{ borderBottom: '1px solid var(--gray-200)' }}></div>
                <div style={{ fontWeight: 600 }}>연락처</div><div style={{ borderBottom: '1px solid var(--gray-200)' }}></div>
                <div style={{ fontWeight: 600 }}>공간 유형</div><div>아파트 / 빌라 / 오피스텔 / 상가 / 사무실</div>
                <div style={{ fontWeight: 600 }}>면적</div><div>___평</div>
                <div style={{ fontWeight: 600, gridColumn: 'span 1' }}>예산 범위</div><div style={{ gridColumn: 'span 3', borderBottom: '1px solid var(--gray-200)' }}>___만원 ~ ___만원</div>
              </div>
            </div>
          </div>

          {/* 고객 만족도 조사 */}
          <div className="card">
            <div className="card-header"><h3>고객 만족도 조사</h3></div>
            <div className="card-body">
              {['초기 상담', '디자인 품질', '감리 전문성', '소통/응답속도', '비용 만족도', '전체 만족도', '추천 의향'].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{item}</span>
                  <div style={{ display: 'flex', gap: 12 }}>
                    {[1, 2, 3, 4, 5].map(n => <label key={n} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, cursor: 'pointer' }}><input type="radio" name={`sat-${i}`} /> {n}</label>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== 상담일지 모달 ===== */}
      <Modal show={showConsultModal} onClose={() => setShowConsultModal(false)} title={consultEditId ? '상담일지 수정' : '상담일지 작성'}
        footer={<><button className="btn btn-outline" onClick={() => setShowConsultModal(false)}>취소</button><button className="btn btn-primary" onClick={saveConsult}>저장</button></>}>
        <div className="form-row-3">
          <div className="form-group"><label>프로젝트</label>
            <select value={consultForm.projectId || ''} onChange={e => setConsultForm({ ...consultForm, projectId: e.target.value })}>
              <option value="">-- 선택 --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>고객</label>
            <select value={consultForm.clientId || ''} onChange={e => setConsultForm({ ...consultForm, clientId: e.target.value })}>
              <option value="">-- 선택 --</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>날짜</label><input type="date" value={consultForm.date || ''} onChange={e => setConsultForm({ ...consultForm, date: e.target.value })} /></div>
        </div>
        <div className="form-row-3">
          <div className="form-group"><label>상담유형</label>
            <select value={consultForm.consultType || '초기상담'} onChange={e => setConsultForm({ ...consultForm, consultType: e.target.value })}>
              {CONSULT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group"><label>상담방법</label>
            <select value={consultForm.method || '대면'} onChange={e => setConsultForm({ ...consultForm, method: e.target.value })}>
              {CONSULT_METHODS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group"><label>담당자</label><input value={consultForm.staff || ''} onChange={e => setConsultForm({ ...consultForm, staff: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>상담 내용 *</label><textarea rows={5} value={consultForm.content || ''} onChange={e => setConsultForm({ ...consultForm, content: e.target.value })} /></div>
        <div className="form-group"><label>고객 요청사항</label><textarea rows={2} value={consultForm.requests || ''} onChange={e => setConsultForm({ ...consultForm, requests: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>후속조치</label><input value={consultForm.todo || ''} onChange={e => setConsultForm({ ...consultForm, todo: e.target.value })} /></div>
          <div className="form-group"><label>다음 일정</label><input type="date" value={consultForm.nextDate || ''} onChange={e => setConsultForm({ ...consultForm, nextDate: e.target.value })} /></div>
        </div>
      </Modal>

      {/* ===== 컨셉보드 모달 ===== */}
      <Modal show={showConceptModal} onClose={() => setShowConceptModal(false)} title={conceptEditId ? '컨셉보드 수정' : '새 컨셉보드'} wide
        footer={<><button className="btn btn-outline" onClick={() => setShowConceptModal(false)}>취소</button><button className="btn btn-primary" onClick={saveConcept}>저장</button></>}>
        <div className="form-row-3">
          <div className="form-group"><label>프로젝트</label><select value={conceptForm.projectId || ''} onChange={e => setConceptForm({ ...conceptForm, projectId: e.target.value })}><option value="">-- 선택 --</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="form-group"><label>컨셉명 *</label><input value={conceptForm.name || ''} onChange={e => setConceptForm({ ...conceptForm, name: e.target.value })} /></div>
          <div className="form-group"><label>작성일</label><input type="date" value={conceptForm.date || ''} onChange={e => setConceptForm({ ...conceptForm, date: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>컬러 팔레트</label>
          <div style={{ display: 'flex', gap: 8 }}>{(conceptForm.colors || ['#fff', '#e5e5e5', '#111', '#b45309']).map((c, i) => <input key={i} type="color" value={c} onChange={e => { const cols = [...(conceptForm.colors || [])]; cols[i] = e.target.value; setConceptForm({ ...conceptForm, colors: cols }) }} style={{ width: 48, height: 48, border: '2px solid #ddd', borderRadius: 8, cursor: 'pointer' }} />)}</div>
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
