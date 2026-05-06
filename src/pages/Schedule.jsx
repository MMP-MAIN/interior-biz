import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { SCHEDULE_CATEGORIES } from '../constants/defaults'

export default function Schedule() {
  const navigate = useNavigate()
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { user } = useAuth()
  const { showToast } = useToast()
  const now = new Date()
  const [calY, setCalY] = useState(now.getFullYear())
  const [calM, setCalM] = useState(now.getMonth())
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState(null)
  const [filterProject, setFilterProject] = useState('')
  const [viewMode, setViewMode] = useState('calendar') // 'calendar' | 'list'

  const schedules = get('schedules')
  const projects = get('projects')

  // Filter schedules by project
  const filtered = filterProject
    ? schedules.filter(s => s.projectId === filterProject)
    : schedules

  const changeMonth = (d) => {
    let m = calM + d, y = calY
    if (m < 0) { m = 11; y-- }
    if (m > 11) { m = 0; y++ }
    setCalY(y); setCalM(m)
  }

  const openModal = (date, id) => {
    if (id) {
      const s = schedules.find(x => x.id === id)
      if (s) { setForm({ ...s }); setEditId(id) }
    } else {
      setForm({ title: '', date: date || today(), category: '시공', projectId: filterProject || '', memo: '' })
      setEditId(null)
    }
    setShowModal(true)
  }

  const save = () => {
    if (!form.title) { alert('일정 제목을 입력하세요.'); return }
    const all = [...schedules]
    const createdBy = editId ? (all.find(s => s.id === editId)?.createdBy || '') : (user?.displayName || user?.email || '')
    const data = { id: editId || uid(), ...form, createdBy, lastModifiedBy: user?.displayName || user?.email || '', lastModifiedAt: new Date().toISOString() }
    if (editId) { const i = all.findIndex(s => s.id === editId); if (i >= 0) all[i] = data }
    else all.unshift(data)
    set('schedules', all)
    addActivity(`일정 "${form.title}" ${editId ? '수정' : '추가'}`)
    setShowModal(false)
    showToast(`일정 ${editId ? '수정' : '저장'} 완료`)
  }

  const deleteSchedule = (id) => {
    if (!confirm('이 일정을 삭제하시겠습니까?')) return
    set('schedules', schedules.filter(s => s.id !== id))
    showToast('일정 삭제 완료')
  }

  // Build calendar
  const firstDay = new Date(calY, calM, 1).getDay()
  const daysInMonth = new Date(calY, calM + 1, 0).getDate()
  const prevDays = new Date(calY, calM, 0).getDate()
  const todayStr = new Date().toISOString().split('T')[0]
  const cells = []

  for (let i = firstDay - 1; i >= 0; i--) {
    const d = prevDays - i
    cells.push({ day: d, otherMonth: true, date: '' })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${calY}-${String(calM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({ day: d, otherMonth: false, date, isToday: date === todayStr })
  }
  const remaining = 7 - (cells.length % 7)
  if (remaining < 7) {
    for (let d = 1; d <= remaining; d++) cells.push({ day: d, otherMonth: true, date: '' })
  }

  // 흑백 고정: 카테고리별 회색 농도만 다르게
  const catColor = (cat) => {
    const idx = SCHEDULE_CATEGORIES.findIndex(c => c.value === cat)
    const shades = ['#111', '#333', '#555', '#737373', '#a3a3a3', '#d4d4d4']
    return shades[idx >= 0 ? idx % shades.length : 0]
  }
  const getProjectName = (pid) => (projects.find(p => p.id === pid) || {}).name || ''

  // List view: schedules for current month
  const monthStr = `${calY}-${String(calM + 1).padStart(2, '0')}`
  const monthSchedules = filtered
    .filter(s => (s.date || '').startsWith(monthStr))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  // All schedules sorted by date for list view
  const allSorted = [...filtered].sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  return (
    <div>
      <div className="page-header">
        <h2>일정 (캘린더)</h2>
        <div className="btn-group">
          <button className="btn btn-outline" onClick={() => navigate('/construction-schedule')} title="공정별 시작/종료일 간트차트">📊 공정 스케줄 보기</button>
          <button className="btn btn-primary" onClick={() => openModal(today())}>+ 일정 추가</button>
        </div>
      </div>
      <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
        💡 상담·미팅·검수 같은 단발 일정은 여기, 공사 공정별 진행 일정은 <strong>공정 스케줄</strong>에서 관리합니다.
      </div>

      {/* Project Filter + View Toggle */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-600)' }}>프로젝트:</span>
          <select
            value={filterProject}
            onChange={e => setFilterProject(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14, minWidth: 180 }}
          >
            <option value="">전체 프로젝트</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
          <button className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('calendar')}>&#128197; 캘린더</button>
          <button className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('list')}>&#128203; 목록</button>
        </div>
      </div>

      {viewMode === 'calendar' && (
        <>
          {/* Calendar Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 16 }}>
            <button className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>&#9664;</button>
            <span style={{ fontWeight: 700, fontSize: 18, minWidth: 140, textAlign: 'center' }}>{calY}년 {calM + 1}월</span>
            <button className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>&#9654;</button>
            <button className="btn btn-outline btn-sm" onClick={() => { setCalY(now.getFullYear()); setCalM(now.getMonth()) }}>오늘</button>
          </div>

          <div className="calendar-grid">
            {['일', '월', '화', '수', '목', '금', '토'].map(d => (
              <div key={d} className="calendar-header-cell">{d}</div>
            ))}
            {cells.map((cell, i) => {
              const daySchedules = cell.date ? filtered.filter(s => s.date === cell.date) : []
              return (
                <div
                  key={i}
                  className={`calendar-cell${cell.isToday ? ' today' : ''}${cell.otherMonth ? ' other-month' : ''}`}
                  onClick={() => cell.date && openModal(cell.date)}
                >
                  <div className="day-num">{cell.day}</div>
                  {daySchedules.slice(0, 3).map((s, j) => (
                    <div key={j} className="calendar-event" style={{ background: catColor(s.category) }} onClick={e => { e.stopPropagation(); openModal(null, s.id) }}>
                      {s.title}
                    </div>
                  ))}
                  {daySchedules.length > 3 && <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>+{daySchedules.length - 3}</div>}
                </div>
              )
            })}
          </div>

          {/* Monthly schedule list below calendar */}
          {monthSchedules.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="card-header"><h3>{calM + 1}월 일정 ({monthSchedules.length}건)</h3></div>
              <div className="card-body" style={{ padding: 0 }}>
                <table>
                  <thead><tr><th>날짜</th><th>카테고리</th><th>제목</th><th>프로젝트</th><th>등록자</th><th>관리</th></tr></thead>
                  <tbody>
                    {monthSchedules.map(s => (
                      <tr key={s.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{s.date}</td>
                        <td><span className="badge" style={{ background: catColor(s.category), color: '#fff' }}>{s.category}</span></td>
                        <td><strong>{s.title}</strong></td>
                        <td>{getProjectName(s.projectId) || '-'}</td>
                        <td style={{ fontSize: 12, color: 'var(--gray-500)' }}>{s.createdBy || '-'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openModal(null, s.id)}>수정</button>
                          <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteSchedule(s.id)}>삭제</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {viewMode === 'list' && (
        <div className="card">
          <div className="card-header">
            <h3>전체 일정 ({allSorted.length}건)</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {allSorted.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                {filterProject ? '이 프로젝트에 등록된 일정이 없습니다.' : '등록된 일정이 없습니다.'}
              </div>
            ) : (
              <table>
                <thead><tr><th>날짜</th><th>카테고리</th><th>제목</th><th>프로젝트</th><th>등록자</th><th>관리</th></tr></thead>
                <tbody>
                  {allSorted.map(s => (
                    <tr key={s.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{s.date}</td>
                      <td><span className="badge" style={{ background: catColor(s.category), color: '#fff' }}>{s.category}</span></td>
                      <td><strong>{s.title}</strong></td>
                      <td>{getProjectName(s.projectId) || '-'}</td>
                      <td style={{ fontSize: 13, color: 'var(--gray-500)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.memo || '-'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openModal(null, s.id)}>수정</button>
                        <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteSchedule(s.id)}>삭제</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editId ? '일정 수정' : '새 일정'}
        footer={<>
          {editId && <button className="btn btn-danger" onClick={() => { deleteSchedule(editId); setShowModal(false) }}>삭제</button>}
          <button className="btn btn-outline" onClick={() => setShowModal(false)}>취소</button>
          <button className="btn btn-primary" onClick={save}>저장</button>
        </>}>
        <div className="form-group"><label>일정 제목 *</label><input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>날짜</label><input type="date" value={form.date || ''} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
          <div className="form-group"><label>카테고리</label>
            <select value={form.category || '시공'} onChange={e => setForm({ ...form, category: e.target.value })}>
              {SCHEDULE_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.value}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label>프로젝트</label>
          <select value={form.projectId || ''} onChange={e => setForm({ ...form, projectId: e.target.value })}>
            <option value="">-- 선택 --</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>메모</label><textarea rows={3} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
      </Modal>
    </div>
  )
}
