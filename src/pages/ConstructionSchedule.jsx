import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { SCHEDULE_TEMPLATES } from '../constants/scheduleTemplates'

const dayMs = 86400000
const isoDate = (d) => d.toISOString().split('T')[0]
const parseDate = (s) => s ? new Date(s + 'T00:00:00') : null
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d }
const diffDays = (a, b) => Math.round((b - a) / dayMs)

// 토요일 일요일 제외하고 일수 더하기 (일요일만 휴무 옵션도 있음)
const addBusinessDays = (date, days, includeSunday) => {
  let d = new Date(date)
  let added = 0
  while (added < days) {
    d = addDays(d, 1)
    const day = d.getDay()
    if (includeSunday) {
      if (day !== 0) added++  // 일요일 제외
    } else {
      added++  // 매일 가산
    }
  }
  return d
}

export default function ConstructionSchedule() {
  const navigate = useNavigate()
  const { get, set, uid, fmt, today, addActivity } = useData()
  const { showToast } = useToast()

  const projects = get('projects')
  const schedules = get('constructionSchedules') || []

  const [selectedId, setSelectedId] = useState(schedules[0]?.id || '')
  const [name, setName] = useState('')
  const [projectId, setProjectId] = useState('')
  const [startDate, setStartDate] = useState(today())
  const [skipSunday, setSkipSunday] = useState(true)
  const [phases, setPhases] = useState([])

  const selected = schedules.find(s => s.id === selectedId)

  // Load selected schedule
  useEffect(() => {
    if (selected) {
      setName(selected.name || '')
      setProjectId(selected.projectId || '')
      setStartDate(selected.startDate || today())
      setSkipSunday(selected.skipSunday !== false)
      setPhases(selected.phases || [])
    }
  }, [selectedId])

  // 템플릿 적용
  const applyTemplate = (key) => {
    const tpl = SCHEDULE_TEMPLATES[key]
    if (!tpl) return
    let base = parseDate(startDate) || new Date()
    const newPhases = []
    tpl.forEach((p, i) => {
      let st
      if (p.dependsOn === -1 || newPhases.length === 0) {
        st = new Date(base)
      } else {
        const dep = newPhases[p.dependsOn]
        st = dep ? addBusinessDays(parseDate(dep.endDate), 1, skipSunday) : new Date(base)
        // dep가 끝난 다음날 시작 → 시작일 = end +1
        if (dep) {
          const next = addDays(parseDate(dep.endDate), 1)
          // 일요일 건너뛰기
          if (skipSunday && next.getDay() === 0) next.setDate(next.getDate() + 1)
          st = next
        }
      }
      const end = addBusinessDays(st, p.duration - 1, skipSunday)
      newPhases.push({
        id: uid(), name: p.name, color: p.color || '#555',
        startDate: isoDate(st), endDate: isoDate(end),
        duration: p.duration, progress: 0, memo: ''
      })
    })
    setPhases(newPhases)
    showToast(`"${key}" 템플릿 적용됨`, 'success')
  }

  // 새 공정 추가
  const addPhase = () => {
    const lastEnd = phases.length > 0 ? parseDate(phases[phases.length - 1].endDate) : parseDate(startDate)
    const st = lastEnd ? addDays(lastEnd, 1) : new Date()
    setPhases([...phases, {
      id: uid(), name: '새 공정', color: '#555',
      startDate: isoDate(st), endDate: isoDate(addDays(st, 1)),
      duration: 2, progress: 0, memo: ''
    }])
  }

  const updatePhase = (i, field, value) => {
    const np = [...phases]
    np[i] = { ...np[i], [field]: value }
    // 시작/종료 변경 시 duration 재계산
    if (field === 'startDate' || field === 'endDate') {
      const s = parseDate(np[i].startDate), e = parseDate(np[i].endDate)
      if (s && e) np[i].duration = Math.max(1, diffDays(s, e) + 1)
    }
    setPhases(np)
  }

  const removePhase = (i) => setPhases(phases.filter((_, idx) => idx !== i))

  const movePhase = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= phases.length) return
    const np = [...phases]
    ;[np[i], np[j]] = [np[j], np[i]]
    setPhases(np)
  }

  // 저장
  const save = () => {
    if (!name.trim()) { alert('스케줄 이름을 입력하세요.'); return }
    const data = { id: selectedId || uid(), name, projectId, startDate, skipSunday, phases, updatedAt: new Date().toISOString() }
    const next = selectedId ? schedules.map(s => s.id === selectedId ? data : s) : [data, ...schedules]
    set('constructionSchedules', next)
    setSelectedId(data.id)
    addActivity(`공정 스케줄 "${name}" ${selectedId ? '수정' : '저장'}`)
    showToast('저장 완료', 'success')
  }

  const newSchedule = () => {
    setSelectedId('')
    setName('')
    setProjectId('')
    setStartDate(today())
    setPhases([])
  }

  const deleteSchedule = () => {
    if (!selectedId) return
    if (!confirm('이 스케줄을 삭제할까요?')) return
    set('constructionSchedules', schedules.filter(s => s.id !== selectedId))
    newSchedule()
    showToast('삭제됨')
  }

  // 간트 차트 범위 계산
  const chartRange = useMemo(() => {
    if (phases.length === 0) return null
    const dates = phases.flatMap(p => [parseDate(p.startDate), parseDate(p.endDate)]).filter(Boolean)
    if (dates.length === 0) return null
    const min = new Date(Math.min(...dates))
    const max = new Date(Math.max(...dates))
    const total = diffDays(min, max) + 1
    return { min, max, total }
  }, [phases])

  // 간트 차트용 일자 배열
  const dateColumns = useMemo(() => {
    if (!chartRange) return []
    const arr = []
    for (let i = 0; i < chartRange.total; i++) arr.push(addDays(chartRange.min, i))
    return arr
  }, [chartRange])

  // 월/주 헤더 그룹 (다층 헤더용)
  const monthHeaders = useMemo(() => {
    if (!dateColumns.length) return []
    const groups = []
    let cur = null
    dateColumns.forEach(d => {
      const key = `${d.getFullYear()}-${d.getMonth()}`
      if (!cur || cur.key !== key) {
        cur = { key, label: `${d.getFullYear()}년 ${d.getMonth() + 1}월`, span: 1 }
        groups.push(cur)
      } else cur.span++
    })
    return groups
  }, [dateColumns])

  const weekHeaders = useMemo(() => {
    if (!dateColumns.length) return []
    const groups = []
    let cur = null
    dateColumns.forEach(d => {
      // 주차 = 해당 날짜가 속한 ISO 주 (월요일 시작 근사)
      const tmp = new Date(d)
      tmp.setDate(d.getDate() - ((d.getDay() + 6) % 7))
      const key = isoDate(tmp)
      if (!cur || cur.key !== key) {
        cur = { key, label: `${tmp.getMonth() + 1}/${tmp.getDate()}~`, span: 1 }
        groups.push(cur)
      } else cur.span++
    })
    return groups
  }, [dateColumns])

  // 통계 (총공기/진행률/잔여일/지연일)
  const todayDate = (() => { const d = new Date(); d.setHours(0,0,0,0); return d })()
  const overallProgress = useMemo(() => {
    if (phases.length === 0) return 0
    const totalDur = phases.reduce((s, p) => s + (Number(p.duration) || 1), 0)
    const weighted = phases.reduce((s, p) => s + ((Number(p.progress) || 0) * (Number(p.duration) || 1)), 0)
    return Math.round(weighted / totalDur)
  }, [phases])
  const remainingDays = (() => {
    if (!chartRange) return 0
    if (todayDate > chartRange.max) return 0
    if (todayDate < chartRange.min) return chartRange.total
    return Math.max(0, Math.round((chartRange.max - todayDate) / dayMs) + 1)
  })()
  const delayCount = phases.filter(p => {
    const pe = parseDate(p.endDate)
    return pe && todayDate > pe && (Number(p.progress) || 0) < 100
  }).length

  const totalDays = phases.reduce((s, p) => s + (p.duration || 0), 0)
  const projectName = (pid) => (projects.find(p => p.id === pid) || {}).name || '-'

  // 인쇄
  const printSchedule = () => {
    const w = window.open('', '', 'width=1200,height=800')
    const days = dateColumns
    const rows = phases.map((p, i) => {
      const ps = parseDate(p.startDate), pe = parseDate(p.endDate)
      const cells = days.map(d => {
        const inRange = ps && pe && d >= ps && d <= pe
        const day = d.getDay()
        const bg = inRange ? '#111' : (day === 0 ? '#fafafa' : '#fff')
        return `<td style="border:1px solid #ddd;background:${bg};height:22px;padding:0;text-align:center;font-size:9pt;color:#fff;">${inRange ? '' : ''}</td>`
      }).join('')
      return `<tr>
        <td style="border:1px solid #ccc;padding:4px 8px;font-weight:600;">${i + 1}</td>
        <td style="border:1px solid #ccc;padding:4px 8px;font-weight:700;">${p.name}</td>
        <td style="border:1px solid #ccc;padding:4px 8px;text-align:center;font-size:10pt;">${p.startDate}</td>
        <td style="border:1px solid #ccc;padding:4px 8px;text-align:center;font-size:10pt;">${p.endDate}</td>
        <td style="border:1px solid #ccc;padding:4px 8px;text-align:center;">${p.duration}일</td>
        ${cells}
      </tr>`
    }).join('')
    const dayHeaders = days.map(d => {
      const day = d.getDay()
      const isWeekend = day === 0 || day === 6
      const bg = day === 0 ? '#f5f5f5' : '#fff'
      return `<th style="border:1px solid #ccc;padding:2px 4px;font-size:8pt;background:${bg};min-width:18px;color:${isWeekend ? '#999' : '#111'};">${d.getMonth() + 1}/${d.getDate()}</th>`
    }).join('')
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>공정 스케줄</title>
    <style>
    body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;padding:8mm;color:#111;font-size:10pt;}
    h1{text-align:center;font-size:20pt;font-weight:800;border-bottom:2px solid #111;padding-bottom:6px;margin:0 0 6px;}
    .info{display:flex;justify-content:space-between;margin-bottom:8px;font-size:10pt;}
    table{border-collapse:collapse;width:100%;}
    th{background:#333;color:#fff;font-weight:700;}
    @page{size:A4 landscape;margin:6mm;}
    </style></head><body>
    <h1>공 정 스 케 줄 표</h1>
    <div class="info">
      <div><strong>${name || '공정 스케줄'}</strong>${projectId ? ' · ' + projectName(projectId) : ''}</div>
      <div>총 ${phases.length}개 공정 · ${chartRange ? chartRange.total : 0}일 · ${startDate} 시작</div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="border:1px solid #333;padding:4px;">No</th>
          <th style="border:1px solid #333;padding:4px;">공정</th>
          <th style="border:1px solid #333;padding:4px;">시작</th>
          <th style="border:1px solid #333;padding:4px;">종료</th>
          <th style="border:1px solid #333;padding:4px;">기간</th>
          ${dayHeaders}
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    </body></html>`)
    w.document.close()
    setTimeout(() => w.print(), 300)
  }

  return (
    <div>
      <div className="page-header">
        <h2>공정 스케줄 (간트차트)</h2>
        <div className="btn-group">
          <button className="btn btn-outline" onClick={() => navigate('/schedule')} title="단발 일정·캘린더">📅 일정 캘린더</button>
          <button className="btn btn-outline" onClick={newSchedule}>+ 새 스케줄</button>
          <button className="btn btn-outline" onClick={printSchedule} disabled={phases.length === 0}>🖨 인쇄</button>
          <button className="btn btn-primary" onClick={save}>💾 저장</button>
          {selectedId && <button className="btn btn-danger" onClick={deleteSchedule}>삭제</button>}
        </div>
      </div>
      <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>
        💡 공사 시작~끝까지 공정별 일정을 한 화면에. 단발 미팅·검수 일정은 <strong>일정 캘린더</strong>에서 별도 관리.
      </div>

      {/* 저장된 스케줄 선택 */}
      {schedules.length > 0 && (
        <div style={{ marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: 13, fontWeight: 600 }}>저장된 스케줄:</label>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #d4d4d4', borderRadius: 6, fontSize: 13, minWidth: 220 }}>
            <option value="">-- 새 스케줄 --</option>
            {schedules.map(s => <option key={s.id} value={s.id}>{s.name} ({s.startDate})</option>)}
          </select>
        </div>
      )}

      {/* 기본 정보 */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3>기본 정보</h3></div>
        <div className="card-body">
          <div className="form-row-3">
            <div className="form-group"><label>스케줄 이름 *</label><input value={name} onChange={e => setName(e.target.value)} placeholder="예: 강남 ○○아파트 올수리" /></div>
            <div className="form-group"><label>프로젝트 (선택)</label>
              <select value={projectId} onChange={e => setProjectId(e.target.value)}>
                <option value="">-- 선택 --</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label>착공일</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={skipSunday} onChange={e => setSkipSunday(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#111' }} />
              일요일 작업 제외 (일요일 건너뛰고 일정 자동 계산)
            </label>
          </div>
        </div>
      </div>

      {/* 템플릿 */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3>📋 표준 공정 템플릿</h3>
          <span style={{ fontSize: 11, color: '#888' }}>클릭 시 착공일부터 자동 일정 생성</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Object.keys(SCHEDULE_TEMPLATES).map(key => (
              <button key={key} className="btn btn-outline btn-sm" onClick={() => applyTemplate(key)}>
                {key} ({SCHEDULE_TEMPLATES[key].length}개 공정)
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 공정 목록 */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3>공정 목록 · {phases.length}개 (총 {totalDays}일)</h3>
          <button className="btn btn-outline btn-sm" onClick={addPhase}>+ 공정 추가</button>
        </div>
        <div className="card-body" style={{ overflowX: 'auto' }}>
          {phases.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
              템플릿을 선택하거나 "공정 추가" 버튼으로 시작하세요.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 30 }}>#</th>
                  <th>공정명</th>
                  <th style={{ width: 130 }}>시작일</th>
                  <th style={{ width: 130 }}>종료일</th>
                  <th style={{ width: 70 }}>기간</th>
                  <th style={{ width: 100 }}>진행률</th>
                  <th>메모</th>
                  <th style={{ width: 90 }}></th>
                </tr>
              </thead>
              <tbody>
                {phases.map((p, i) => (
                  <tr key={p.id}>
                    <td style={{ textAlign: 'center', color: '#888' }}>{i + 1}</td>
                    <td><input className="tbl-input" value={p.name} onChange={e => updatePhase(i, 'name', e.target.value)} style={{ fontWeight: 600 }} /></td>
                    <td><input type="date" value={p.startDate} onChange={e => updatePhase(i, 'startDate', e.target.value)} style={{ fontSize: 12, padding: '4px 6px', border: '1px solid #ddd', borderRadius: 4, width: '100%' }} /></td>
                    <td><input type="date" value={p.endDate} onChange={e => updatePhase(i, 'endDate', e.target.value)} style={{ fontSize: 12, padding: '4px 6px', border: '1px solid #ddd', borderRadius: 4, width: '100%' }} /></td>
                    <td style={{ textAlign: 'center', fontSize: 12 }}>{p.duration}일</td>
                    <td>
                      <input type="range" min="0" max="100" value={p.progress || 0} onChange={e => updatePhase(i, 'progress', Number(e.target.value))} style={{ width: '70%', accentColor: '#111' }} />
                      <span style={{ fontSize: 11, marginLeft: 4 }}>{p.progress || 0}%</span>
                    </td>
                    <td><input className="tbl-input" value={p.memo || ''} onChange={e => updatePhase(i, 'memo', e.target.value)} placeholder="-" /></td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => movePhase(i, -1)} disabled={i === 0} style={{ padding: '2px 6px' }}>↑</button>
                      <button className="btn btn-outline btn-sm" onClick={() => movePhase(i, 1)} disabled={i === phases.length - 1} style={{ padding: '2px 6px', marginLeft: 2 }}>↓</button>
                      <button className="btn btn-danger btn-sm" onClick={() => removePhase(i)} style={{ padding: '2px 6px', marginLeft: 2 }}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 통계 카드 — 한눈에 진행 상태 */}
      {phases.length > 0 && chartRange && (
        <div className="stat-grid" style={{ marginBottom: 16 }}>
          <div className="stat-card">
            <div className="label">총 공기</div>
            <div className="value">{chartRange.total}일</div>
            <div className="sub">{chartRange.min.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })} ~ {chartRange.max.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</div>
          </div>
          <div className="stat-card">
            <div className="label">진행률</div>
            <div className="value">{overallProgress}%</div>
            <div className="sub">공정 {phases.length}개 가중평균</div>
          </div>
          <div className="stat-card">
            <div className="label">잔여 일수</div>
            <div className="value">{remainingDays}일</div>
            <div className="sub">{remainingDays === 0 ? '준공일 도래' : todayDate < chartRange.min ? '착공 전' : '진행 중'}</div>
          </div>
          <div className="stat-card" style={delayCount > 0 ? { borderColor: '#111', borderWidth: 2 } : {}}>
            <div className="label">지연 공정</div>
            <div className="value">{delayCount}건</div>
            <div className="sub">{delayCount > 0 ? '⚠ 종료일 경과 미완료' : '✓ 일정대로 진행'}</div>
          </div>
        </div>
      )}

      {/* 간트 차트 */}
      {phases.length > 0 && chartRange && (
        <div className="card">
          <div className="card-header">
            <h3>📊 공정 간트 차트</h3>
            <span style={{ fontSize: 11, color: '#888' }}>좌우 스크롤 가능 · 진행률 채움 표시</span>
          </div>
          <div className="card-body" style={{ overflowX: 'auto', padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', minWidth: '100%', fontSize: 11, background: '#fff' }}>
              <thead>
                {/* 1단: 월 */}
                <tr>
                  <th rowSpan={3} style={{ position: 'sticky', left: 0, background: '#111', color: '#fff', zIndex: 3, border: '1px solid #111', padding: '6px 10px', minWidth: 180, textAlign: 'left' }}>
                    공정명
                  </th>
                  <th rowSpan={3} style={{ position: 'sticky', left: 180, background: '#111', color: '#fff', zIndex: 3, border: '1px solid #111', padding: '6px 8px', minWidth: 70, textAlign: 'center' }}>
                    기간
                  </th>
                  <th rowSpan={3} style={{ position: 'sticky', left: 250, background: '#111', color: '#fff', zIndex: 3, border: '1px solid #111', padding: '6px 8px', minWidth: 60, textAlign: 'center' }}>
                    진척
                  </th>
                  {monthHeaders.map((m, i) => (
                    <th key={i} colSpan={m.span} style={{ border: '1px solid #ccc', padding: '4px', background: '#f5f5f5', fontWeight: 700, fontSize: 11, textAlign: 'center' }}>
                      {m.label}
                    </th>
                  ))}
                </tr>
                {/* 2단: 주 */}
                <tr>
                  {weekHeaders.map((w, i) => (
                    <th key={i} colSpan={w.span} style={{ border: '1px solid #ddd', padding: '2px', background: '#fafafa', fontSize: 9, color: '#666', fontWeight: 600, textAlign: 'center' }}>
                      {w.label}
                    </th>
                  ))}
                </tr>
                {/* 3단: 일 */}
                <tr>
                  {dateColumns.map((d, i) => {
                    const day = d.getDay()
                    const isToday = isoDate(d) === isoDate(new Date())
                    const isSat = day === 6, isSun = day === 0
                    const bg = isToday ? '#111' : isSun ? '#eee' : isSat ? '#f5f5f5' : '#fff'
                    const color = isToday ? '#fff' : isSun ? '#888' : isSat ? '#666' : '#111'
                    return (
                      <th key={i} style={{ border: '1px solid #ddd', padding: '2px 1px', minWidth: 22, textAlign: 'center', fontSize: 9, background: bg, color, fontWeight: isToday ? 800 : 600 }}>
                        <div>{d.getDate()}</div>
                        <div style={{ fontSize: 8, opacity: 0.7 }}>{['일','월','화','수','목','금','토'][day]}</div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {phases.map((p, i) => {
                  const ps = parseDate(p.startDate)
                  const pe = parseDate(p.endDate)
                  const prog = Number(p.progress) || 0
                  const isDelayed = pe && todayDate > pe && prog < 100
                  // 막대 시작/끝 인덱스 계산
                  const startIdx = ps ? Math.max(0, Math.round((ps - chartRange.min) / dayMs)) : -1
                  const endIdx = pe ? Math.min(dateColumns.length - 1, Math.round((pe - chartRange.min) / dayMs)) : -1
                  return (
                    <tr key={p.id}>
                      <td style={{ position: 'sticky', left: 0, background: '#fff', zIndex: 2, border: '1px solid #ddd', padding: '6px 10px', fontWeight: 600, fontSize: 12 }}>
                        <span style={{ display: 'inline-block', width: 18, height: 18, lineHeight: '18px', textAlign: 'center', background: '#111', color: '#fff', borderRadius: 4, fontSize: 10, marginRight: 6, fontWeight: 700 }}>{i + 1}</span>
                        {p.name}
                        {isDelayed && <span style={{ marginLeft: 6, fontSize: 10, color: '#fff', background: '#111', padding: '1px 6px', borderRadius: 3 }}>지연</span>}
                      </td>
                      <td style={{ position: 'sticky', left: 180, background: '#fff', zIndex: 2, border: '1px solid #ddd', padding: '4px 6px', textAlign: 'center', fontSize: 11, color: '#555' }}>
                        {p.duration}일
                      </td>
                      <td style={{ position: 'sticky', left: 250, background: '#fff', zIndex: 2, border: '1px solid #ddd', padding: '4px 6px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: prog === 100 ? '#111' : prog > 0 ? '#555' : '#999' }}>
                        {prog}%
                      </td>
                      {dateColumns.map((d, j) => {
                        const inRange = startIdx >= 0 && endIdx >= 0 && j >= startIdx && j <= endIdx
                        const day = d.getDay()
                        const isToday = isoDate(d) === isoDate(new Date())
                        const isSat = day === 6, isSun = day === 0
                        let bg = '#fff'
                        if (isSun) bg = '#fafafa'
                        else if (isSat) bg = '#fcfcfc'
                        // 막대 위치별 진행률 채움 계산
                        if (inRange) {
                          const totalCells = endIdx - startIdx + 1
                          const cellPosition = j - startIdx
                          const filledCells = Math.round(totalCells * prog / 100)
                          const isFilled = cellPosition < filledCells
                          bg = isFilled ? '#111' : '#888'
                        }
                        return (
                          <td key={j} style={{
                            border: '1px solid #eee',
                            height: 32, padding: 0, background: bg,
                            borderLeft: isToday ? '2px solid #111' : '1px solid #eee',
                            borderRight: isToday ? '2px solid #111' : '1px solid #eee',
                          }}></td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div style={{ padding: 12, borderTop: '1px solid #e5e5e5', display: 'flex', gap: 16, fontSize: 11, color: '#555', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 16, height: 14, background: '#888', display: 'inline-block', borderRadius: 2 }}></span> 예정 (미진행)</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 16, height: 14, background: 'linear-gradient(to right, #111 60%, #888 60%)', display: 'inline-block', borderRadius: 2 }}></span> 진행 중 (채움 = 진척률)</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 16, height: 14, background: '#111', display: 'inline-block', borderRadius: 2 }}></span> 완료 (100%)</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 16, height: 14, background: '#fafafa', border: '1px solid #ddd', display: 'inline-block', borderRadius: 2 }}></span> 일요일</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 2, height: 14, background: '#111', display: 'inline-block' }}></span> 오늘</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 'auto' }}><span style={{ background: '#111', color: '#fff', padding: '1px 6px', borderRadius: 3, fontSize: 10 }}>지연</span> 종료일 경과·미완료</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
