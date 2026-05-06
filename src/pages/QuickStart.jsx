import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { CONTRACT_ARTICLES } from '../constants/contract'
import { PRESET_ITEMS } from '../constants/presets'
import { QUICK_ITEMS, findQuickItem } from '../constants/quickItems'
import { WORK_TYPES } from '../constants/defaults'
import { SCHEDULE_TEMPLATES } from '../constants/scheduleTemplates'
import { printEstimateDoc, printContractDoc, printDetailedDoc } from '../utils/print'

const dayMs = 86400000
const isoDate = (d) => d.toISOString().split('T')[0]
const parseDateISO = (s) => s ? new Date(s + 'T00:00:00') : null
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d }
// 일요일 건너뛰며 일수 추가
const addBizDays = (date, days) => {
  let d = new Date(date), added = 0
  while (added < days) { d = addDays(d, 1); if (d.getDay() !== 0) added++ }
  return d
}
// 평수 기반 자동 템플릿 선택
const pickTemplate = (areaText) => {
  const num = parseInt(String(areaText || '').replace(/[^0-9]/g, '')) || 0
  if (num >= 25) return '아파트 올수리 (33평 표준)'
  if (num >= 10) return '아파트 부분수리'
  if (num > 0 && num < 10) return '욕실 단독 리모델링'
  return '아파트 올수리 (33평 표준)'
}

const STEPS = [
  { key: 'client',  label: '1. 고객',  desc: '누구의 공사인가요?' },
  { key: 'work',    label: '2. 공사',  desc: '어떤 공사인가요?' },
  { key: 'items',   label: '3. 견적',  desc: '무엇을 할까요?' },
  { key: 'pay',     label: '4. 결제',  desc: '대금은 어떻게?' },
  { key: 'done',    label: '5. 완료',  desc: '저장 · 출력' },
]

const DEFAULT_RATIO = {
  '인테리어공사':[0.35,0.62,0.03],'목공사':[0.45,0.52,0.03],'전기공사':[0.38,0.6,0.02],
  '설비공사':[0.4,0.58,0.02],'타일공사':[0.7,0.28,0.02],'도배공사':[0.55,0.43,0.02],
  '마루공사':[0.65,0.33,0.02],'도장공사':[0.35,0.63,0.02],'석공사':[0.75,0.23,0.02],
  '주방공사':[0.8,0.18,0.02],'욕실공사':[0.6,0.38,0.02],'철거공사':[0.1,0.85,0.05],
  '창호공사':[0.75,0.23,0.02],'샷시공사':[0.78,0.2,0.02],'필름공사':[0.55,0.43,0.02],
  '가구공사':[0.8,0.18,0.02],'조명공사':[0.7,0.28,0.02],'기타공사':[0.5,0.48,0.02]
}
const splitUnit = (unit, workType, name) => {
  const list = PRESET_ITEMS[workType] || []
  const key = (name||'').replace(/\s/g,'')
  let r = DEFAULT_RATIO[workType] || DEFAULT_RATIO['기타공사']
  if (key) {
    const hit = list.find(p => p.name.replace(/\s/g,'').includes(key) || key.includes(p.name.replace(/\s/g,'')))
    if (hit) {
      const total = (hit.exMat||0)+(hit.exLab||0)+(hit.exExp||0)
      if (total > 0) r = [(hit.exMat||0)/total, (hit.exLab||0)/total, (hit.exExp||0)/total]
    }
  }
  const mat = Math.round(unit * r[0])
  const lab = Math.round(unit * r[1])
  const exp = unit - mat - lab
  return { mat, lab, exp: Math.max(0, exp) }
}

const parseChat = (text) => {
  if (!text || !text.trim()) return []
  const lines = text.split(/[\n,;/]+/).map(l => l.trim()).filter(Boolean)
  const items = []
  let cw = null
  for (let line of lines) {
    const typeHit = WORK_TYPES.find(t => line.includes(t))
      || WORK_TYPES.find(t => line.includes(t.replace('공사','')) && t !== '기타공사')
    if (typeHit) {
      cw = typeHit
      line = line.replace(typeHit,'').replace(typeHit.replace('공사',''),'').trim()
      if (!line) continue
    }
    const qtyM = line.match(/(\d+(?:\.\d+)?)\s*(㎡|m²|평|m(?![a-zA-Z가-힣])|개|식|EA|ea|장|set|본|회|곳|대|벌)/)
    const priceM = [...line.matchAll(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(만원|만|천원|천|원)?/g)].filter(m => {
      if (qtyM && m.index === qtyM.index) return false
      const n = parseFloat(m[1].replace(/,/g,''))
      return n >= 100 || (m[2] && (m[2].includes('만') || m[2].includes('천')))
    }).pop()
    let name = line
    if (qtyM) name = name.replace(qtyM[0],'')
    if (priceM) name = name.replace(priceM[0],'')
    name = name.replace(/[·\s]+/g,' ').trim()
    if (!name) continue
    const match = findQuickItem(name)
    const qty = qtyM ? parseFloat(qtyM[1].replace(/,/g,'')) : 1
    const unit = qtyM ? (qtyM[2]==='m²'?'㎡':qtyM[2]) : '식'
    let price = 0
    if (priceM) {
      price = parseFloat(priceM[1].replace(/,/g,''))
      const s = priceM[2]||''
      if (s==='만원'||s==='만') price *= 10000
      else if (s==='천원'||s==='천') price *= 1000
    }
    items.push({
      workType: (match && !cw) ? match.workType : (cw || match?.workType || '인테리어공사'),
      name: match ? match.name : name,
      spec: match ? match.spec : '',
      qty, unit,
      price: price > 0 ? price : (match?.price || 0),
      matched: !!match,
    })
  }
  return items
}

const today = () => new Date().toISOString().split('T')[0]
const fmt = (n) => Number(n||0).toLocaleString('ko-KR')

export default function QuickStart() {
  const navigate = useNavigate()
  const { get, set, uid, addActivity, getSettings } = useData()
  const { showToast } = useToast()
  const clients = get('clients')
  const projects = get('projects')
  const documents = get('documents')

  const [step, setStep] = useState(0)

  // Step 1: Client
  const [existingClientId, setExistingClientId] = useState('')
  const [client, setClient] = useState({ name: '', phone: '', address: '' })

  // Step 2: Work
  const [work, setWork] = useState({
    workName: '', area: '', startDate: today(), endDate: '',
  })

  // Step 3: Items (chat input + 마진/추가/편집)
  const [chatInput, setChatInput] = useState('')
  const [margin, setMargin] = useState(25)  // 기본 마진율 25%
  const [editedItems, setEditedItems] = useState(null)  // 사용자가 수정한 항목 리스트
  const parsedItems = useMemo(() => editedItems ?? parseChat(chatInput), [chatInput, editedItems])
  const [extraNotes, setExtraNotes] = useState('')
  // 자주 쓰는 항목 빠른 추가 (chat에 추가)
  const QUICK_PHRASES = ['천장','우물천장','마이너스몰딩','걸레받이','9mm 문선','ABS도어','벽타일','바닥타일','실크도배','강마루','콘센트','다운라이트','싱크대','양변기','세면기']

  // Step 4: Pay
  const [pay, setPay] = useState({ pay1: 40, pay2: 30, pay3: 20, pay4: 10, warranty: '준공일로부터 1년' })
  const [payDates, setPayDates] = useState({ pay1Date: '', pay2Date: '', pay3Date: '', pay4Date: '' })

  // Step 4.5: 자동 등록 옵션
  const [autoCreate, setAutoCreate] = useState({
    schedule: true,    // 공정 스케줄 자동 생성
    calendar: true,    // 일정(캘린더) 자동 등록
    finance: true,     // 재무 수입 예상 자동 등록
  })

  // Step 5: 완료 후 저장된 doc
  const [savedDoc, setSavedDoc] = useState(null)

  // 견적 합계 계산
  const conTotal = useMemo(() => {
    return parsedItems.reduce((s, it) => {
      const ex = it.price || 0
      const con = Math.round(ex * (1 + margin / 100))
      return s + con * (it.qty || 1)
    }, 0)
  }, [parsedItems])
  const exTotal = useMemo(() => {
    return parsedItems.reduce((s, it) => s + (it.price || 0) * (it.qty || 1), 0)
  }, [parsedItems])

  // 기존 고객 선택 시 자동 채움
  const pickClient = (id) => {
    setExistingClientId(id)
    if (id) {
      const c = clients.find(x => x.id === id)
      if (c) setClient({ name: c.name||'', phone: c.phone||'', address: c.address||'' })
    } else {
      setClient({ name: '', phone: '', address: '' })
    }
  }

  // 단계별 검증
  const canNext = () => {
    if (step === 0) return !!client.name.trim()
    if (step === 1) return !!work.workName.trim()
    if (step === 2) return parsedItems.length > 0
    if (step === 3) return (pay.pay1 + pay.pay2 + pay.pay3 + pay.pay4) === 100
    return true
  }

  const next = () => {
    if (!canNext()) {
      const msg = [
        '고객명을 입력하세요',
        '공사명을 입력하세요',
        '견적 항목을 적어주세요',
        `결제 비율 합계가 100%가 되어야 합니다 (현재 ${pay.pay1 + pay.pay2 + pay.pay3 + pay.pay4}%)`,
        ''
      ][step]
      if (msg) { showToast(msg, 'error'); return }
    }
    if (step === 3) saveAll()
    setStep(s => Math.min(s + 1, STEPS.length - 1))
  }
  const prev = () => setStep(s => Math.max(s - 1, 0))

  // 모두 저장 (고객 → 프로젝트 → 문서 자동 연결)
  const saveAll = () => {
    let clientId = existingClientId
    const cls = [...clients]
    if (!clientId) {
      // 같은 이름 고객이 있는지 확인
      const exist = cls.find(c => c.name === client.name && c.phone === client.phone)
      if (exist) { clientId = exist.id }
      else {
        clientId = uid()
        cls.unshift({
          id: clientId, name: client.name, phone: client.phone, address: client.address,
          email: '', type: '주거', consultDate: today(), status: '상담중', memo: ''
        })
        set('clients', cls)
      }
    } else {
      // 기존 고객 정보 업데이트
      const i = cls.findIndex(c => c.id === clientId)
      if (i >= 0) {
        cls[i] = { ...cls[i], ...client }
        set('clients', cls)
      }
    }

    // 프로젝트 자동 생성
    const projectId = uid()
    const newProject = {
      id: projectId, name: work.workName, clientId,
      type: '주거-아파트', status: '준비',
      startDate: work.startDate, endDate: work.endDate,
      area: work.area, amount: conTotal,
      progress: 0, memo: ''
    }
    set('projects', [newProject, ...projects])

    // 문서(견적서) 자동 생성 — 공종별로 섹션 분리
    const groups = {}
    parsedItems.forEach(it => {
      if (!groups[it.workType]) groups[it.workType] = []
      const ex = it.price || 0
      const con = Math.round(ex * (1 + margin / 100))
      const exSp = splitUnit(ex, it.workType, it.name)
      const conSp = splitUnit(con, it.workType, it.name)
      groups[it.workType].push({
        name: it.name, spec: it.spec || '', qty: it.qty || 1, unit: it.unit || '식',
        exMat: exSp.mat, exLab: exSp.lab, exExp: exSp.exp,
        conMat: conSp.mat, conLab: conSp.lab, conExp: conSp.exp,
      })
    })
    const sections = Object.entries(groups).map(([wt, items]) => ({
      workType: wt, area: '', margin, items
    }))

    const docs = [...documents]
    const docId = uid()
    const number = `EST-${new Date().getFullYear()}-${String(docs.length + 1).padStart(3, '0')}`
    const doc = {
      id: docId, number, clientId, projectId,
      date: today(),
      workName: work.workName, workLocation: client.address || '', area: work.area,
      period: { startDate: work.startDate, endDate: work.endDate },
      startDate: work.startDate, endDate: work.endDate,
      validity: '견적일로부터 30일',
      conTotal, exTotal,
      pay1: pay.pay1, pay2: pay.pay2, pay3: pay.pay3, pay4: pay.pay4,
      pay1Date: payDates.pay1Date, pay2Date: payDates.pay2Date, pay3Date: payDates.pay3Date, pay4Date: payDates.pay4Date,
      warranty: pay.warranty, warrantyPct: 0,
      special: extraNotes,
      note: '시작하기 마법사로 작성됨',
      sections, extraItems: [], articles: CONTRACT_ARTICLES,
      vat: false, paymentTerms: ''
    }
    set('documents', [doc, ...docs])

    // ━━━━━━━━━━ 자동 등록: 공정 스케줄 ━━━━━━━━━━
    let createdCount = { schedule: 0, calendar: 0, finance: 0 }
    if (autoCreate.schedule && work.startDate) {
      const tplKey = pickTemplate(work.area)
      const tpl = SCHEDULE_TEMPLATES[tplKey] || []
      let base = parseDateISO(work.startDate) || new Date()
      const newPhases = []
      // duration-1만큼 일요일 빼고 더하는 헬퍼 (시작일은 이미 비-일요일이라고 가정)
      const endFromStart = (start, dur) => {
        if (dur <= 1) return new Date(start)
        let d = new Date(start)
        let added = 1
        while (added < dur) {
          d = addDays(d, 1)
          if (d.getDay() !== 0) added++
        }
        return d
      }
      tpl.forEach((p, idx) => {
        let st
        if (p.dependsOn === -1 || newPhases.length === 0) {
          st = new Date(base)
          if (st.getDay() === 0) st = addDays(st, 1)
        } else {
          const dep = newPhases[p.dependsOn]
          if (dep) {
            let next = addDays(parseDateISO(dep.endDate), 1)
            if (next.getDay() === 0) next = addDays(next, 1)
            st = next
          } else st = new Date(base)
        }
        const end = endFromStart(st, p.duration)
        newPhases.push({
          id: uid() + idx, name: p.name, color: p.color || '#555',
          startDate: isoDate(st), endDate: isoDate(end),
          duration: p.duration, progress: 0, memo: ''
        })
      })
      const constructionSchedules = get('constructionSchedules') || []
      const newSchedule = {
        id: uid(), name: work.workName + ' 공정',
        projectId, startDate: work.startDate,
        skipSunday: true, phases: newPhases, updatedAt: new Date().toISOString()
      }
      set('constructionSchedules', [newSchedule, ...constructionSchedules])
      createdCount.schedule = newPhases.length
    }

    // ━━━━━━━━━━ 자동 등록: 일정(캘린더) ━━━━━━━━━━
    if (autoCreate.calendar) {
      const schedules = get('schedules') || []
      const events = []
      if (work.startDate) {
        events.push({ id: uid()+'_s', date: work.startDate, time: '09:00', title: `[착공] ${work.workName}`, category: '시공', projectId, memo: '공사 착공일' })
      }
      if (work.endDate) {
        events.push({ id: uid()+'_e', date: work.endDate, time: '14:00', title: `[준공검수] ${work.workName}`, category: '검수', projectId, memo: '준공 및 인수인계' })
      }
      // 결제 일정
      const payInfo = [
        ['pay1Date', '계약금', pay.pay1],
        ['pay2Date', '착수금', pay.pay2],
        ['pay3Date', '중도금', pay.pay3],
        ['pay4Date', '잔금', pay.pay4],
      ]
      payInfo.forEach(([key, label, pct], i) => {
        const d = payDates[key]
        if (d && pct > 0) {
          const amt = Math.round(conTotal * pct / 100)
          events.push({
            id: uid() + '_p' + i, date: d, time: '10:00',
            title: `[${label}] ${work.workName} ${(amt/10000).toLocaleString()}만원`,
            category: '결제', projectId, memo: `${label} ${pct}% 입금일`
          })
        }
      })
      if (events.length > 0) {
        set('schedules', [...events, ...schedules])
        createdCount.calendar = events.length
      }
    }

    // ━━━━━━━━━━ 자동 등록: 재무(수입 예상) ━━━━━━━━━━
    if (autoCreate.finance) {
      const finances = get('finances') || []
      const finItems = []
      const payInfo = [
        ['pay1Date', '계약금', pay.pay1],
        ['pay2Date', '착수금', pay.pay2],
        ['pay3Date', '중도금', pay.pay3],
        ['pay4Date', '잔금', pay.pay4],
      ]
      payInfo.forEach(([key, label, pct], i) => {
        // 결제일이 입력된 항목만 등록 (날짜 없으면 재무 보고서 왜곡 방지)
        if (pct > 0 && payDates[key]) {
          const amt = Math.round(conTotal * pct / 100)
          finItems.push({
            id: uid() + '_f' + i,
            type: 'income',
            date: payDates[key],
            item: `${work.workName} ${label}`,
            amount: amt,
            projectId,
            memo: `${label} ${pct}% (자동 등록 · 입금 확정 시 수입/지출에서 체크)`,
            confirmed: false,
          })
        }
      })
      if (finItems.length > 0) {
        set('finances', [...finItems, ...finances])
        createdCount.finance = finItems.length
      }
    }

    setSavedDoc({ ...doc, _autoCreated: createdCount })
    addActivity(`마법사: ${work.workName} 견적+공정${createdCount.schedule}+일정${createdCount.calendar}+재무${createdCount.finance} 자동 생성`)
    showToast('모든 데이터가 자동 연결되었습니다', 'success')
  }

  const settings = getSettings() || {}
  const clientObj = client

  return (
    <div className="qs-wrap" style={{ paddingBottom: 100 }}>
      <div className="page-header">
        <h2>🚀 시작하기</h2>
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/')}>닫기</button>
      </div>

      {/* Stepper — 데스크톱: 5개 가로 / 모바일: 진행바+현재단계만 */}
      <div className="qs-stepper-desktop" style={{ display: 'flex', gap: 6, marginBottom: 20, overflowX: 'auto' }}>
        {STEPS.map((s, i) => {
          const active = i === step
          const done = i < step
          return (
            <div key={s.key} style={{
              flex: 1, minWidth: 100, padding: '10px 12px',
              border: active ? '2px solid #111' : done ? '1px solid #555' : '1px solid #d4d4d4',
              borderRadius: 8,
              background: active ? '#111' : done ? '#fafafa' : '#fff',
              color: active ? '#fff' : done ? '#111' : '#888',
              cursor: i <= step ? 'pointer' : 'default',
              textAlign: 'center'
            }} onClick={() => i <= step && setStep(i)}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{s.label}</div>
              <div style={{ fontSize: 11, opacity: 0.85 }}>{s.desc}</div>
            </div>
          )
        })}
      </div>

      {/* 모바일 stepper — 진행바 + 단계 표시 (CSS 미디어쿼리로 토글) */}
      <div className="qs-stepper-mobile" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{STEPS[step].label}</div>
          <div style={{ fontSize: 12, color: '#666' }}>{step + 1} / {STEPS.length}</div>
        </div>
        <div style={{ height: 6, background: '#e5e5e5', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: '#111', width: `${((step + 1) / STEPS.length) * 100}%`, transition: 'width 0.3s' }}></div>
        </div>
        <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>{STEPS[step].desc}</div>
      </div>

      {/* Step 0: Client */}
      {step === 0 && (
        <div className="card">
          <div className="card-header"><h3>1단계 · 고객 정보</h3></div>
          <div className="card-body">
            {clients.length > 0 && (
              <div style={{ marginBottom: 18, padding: 12, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>기존 고객인가요?</label>
                <select value={existingClientId} onChange={e => pickClient(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', border: '1px solid #d4d4d4', borderRadius: 6, fontSize: 14 }}>
                  <option value="">-- 새 고객으로 등록 --</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone && '(' + c.phone + ')'}</option>)}
                </select>
              </div>
            )}
            <div className="form-row">
              <div className="form-group">
                <label>고객명 *</label>
                <input value={client.name} onChange={e => setClient({ ...client, name: e.target.value })} placeholder="홍길동" autoFocus />
              </div>
              <div className="form-group">
                <label>연락처</label>
                <input value={client.phone} onChange={e => setClient({ ...client, phone: e.target.value })} placeholder="010-1234-5678" />
              </div>
            </div>
            <div className="form-group">
              <label>현장 주소</label>
              <input value={client.address} onChange={e => setClient({ ...client, address: e.target.value })} placeholder="서울 강남구 ○○동 ○○아파트 101동 1201호" />
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Work */}
      {step === 1 && (
        <div className="card">
          <div className="card-header"><h3>2단계 · 공사 정보</h3></div>
          <div className="card-body">
            <div className="form-group">
              <label>공사 명칭 *</label>
              <input value={work.workName} onChange={e => setWork({ ...work, workName: e.target.value })}
                placeholder="예: ○○아파트 101동 1201호 인테리어 공사" autoFocus />
              <div className="help-text">고객 견적서·계약서에 표시되는 공사명입니다.</div>
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>면적 (평수)</label>
                <input value={work.area} onChange={e => setWork({ ...work, area: e.target.value })} placeholder="33" />
              </div>
              <div className="form-group">
                <label>착공일</label>
                <input type="date" value={work.startDate} onChange={e => setWork({ ...work, startDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>준공예정일</label>
                <input type="date" value={work.endDate} onChange={e => setWork({ ...work, endDate: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Items */}
      {step === 2 && (
        <div className="card" style={{ border: '1.5px solid #111' }}>
          <div className="card-header" style={{ background: '#111', color: '#fff', borderRadius: '16px 16px 0 0' }}>
            <h3 style={{ color: '#fff' }}>3단계 · 견적 항목</h3>
            <span style={{ fontSize: 11, color: '#ccc' }}>품목명만 적어도 OK · 시세 자동 매칭</span>
          </div>
          <div className="card-body">
            <div style={{ fontSize: 13, color: '#555', lineHeight: 1.6, marginBottom: 8 }}>
              💬 <strong>품목명을 그냥 적기만 해도 시세가 자동 매칭됩니다.</strong> 쉼표/줄바꿈/한 줄로 여러 개 OK.
            </div>
            <textarea
              value={chatInput}
              onChange={e => { setChatInput(e.target.value); setEditedItems(null) }}
              autoFocus
              placeholder={`예시 1 (품목만):
천장, 우물천장, 마이너스몰딩, 걸레받이, ABS도어, 벽타일, 바닥타일

예시 2 (수량·단가까지):
타일공사 벽타일 10㎡ 15만원, 바닥타일 8㎡
도배공사 실크 30㎡, 콘센트 5개`}
              rows={5}
              style={{ width: '100%', padding: 12, border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }}
            />

            {/* 빠른 추가 칩 */}
            <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>빠른 추가:</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
              {QUICK_PHRASES.map(p => (
                <button key={p} type="button" onClick={() => {
                  setChatInput(prev => prev.trim() ? prev.trim().replace(/,?\s*$/, '') + ', ' + p : p)
                  setEditedItems(null)
                }} style={{ padding: '4px 10px', border: '1px solid #d4d4d4', background: '#fff', borderRadius: 12, fontSize: 11, cursor: 'pointer' }}>+ {p}</button>
              ))}
            </div>

            {/* 마진 슬라이더 */}
            <div style={{ marginTop: 14, padding: '10px 12px', background: '#fafafa', borderRadius: 8, border: '1px solid #e5e5e5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <strong style={{ fontSize: 13 }}>마진율 (실행가 → 고객 견적가)</strong>
                <span style={{ fontWeight: 800, fontSize: 16 }}>{margin}%</span>
              </div>
              <input type="range" min="0" max="60" step="5" value={margin}
                onChange={e => setMargin(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#111' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#888' }}>
                <span>0%</span><span>30%</span><span>60%</span>
              </div>
            </div>

            {parsedItems.length > 0 && (
              <div style={{ marginTop: 14, padding: 12, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    항목 {parsedItems.length}건 (매칭 {parsedItems.filter(i => i.matched).length}건)
                  </div>
                  {editedItems && <button onClick={() => setEditedItems(null)} style={{ fontSize: 11, color: '#666', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>↺ 다시 자동 분석</button>}
                </div>
                <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {parsedItems.map((it, i) => (
                    <div key={i} style={{ padding: '8px 10px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span style={{ fontSize: 10, color: '#666', background: '#f5f5f5', padding: '1px 6px', borderRadius: 3 }}>{it.workType}</span>
                        <strong style={{ fontSize: 13, flex: 1 }}>{it.name}</strong>
                        {it.matched && <span style={{ fontSize: 9, color: '#fff', background: '#111', padding: '1px 5px', borderRadius: 3 }}>매칭</span>}
                        <button onClick={() => {
                          const list = editedItems ?? parsedItems
                          setEditedItems(list.filter((_, idx) => idx !== i))
                        }} title="삭제" style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 16, padding: 0 }}>×</button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <input type="number" value={it.qty} step="0.5"
                          onChange={e => {
                            const list = (editedItems ?? parsedItems).map((x, idx) => idx === i ? { ...x, qty: Number(e.target.value) } : x)
                            setEditedItems(list)
                          }}
                          style={{ width: 60, padding: '4px 6px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 12, textAlign: 'right' }} />
                        <input value={it.unit}
                          onChange={e => {
                            const list = (editedItems ?? parsedItems).map((x, idx) => idx === i ? { ...x, unit: e.target.value } : x)
                            setEditedItems(list)
                          }}
                          style={{ width: 50, padding: '4px 6px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 12, textAlign: 'center' }} />
                        <span style={{ color: '#666' }}>×</span>
                        <input type="number" value={it.price} step="1000"
                          onChange={e => {
                            const list = (editedItems ?? parsedItems).map((x, idx) => idx === i ? { ...x, price: Number(e.target.value) } : x)
                            setEditedItems(list)
                          }}
                          style={{ flex: 1, minWidth: 80, padding: '4px 6px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 12, textAlign: 'right' }} />
                        <span style={{ color: '#666' }}>=</span>
                        <strong style={{ minWidth: 80, textAlign: 'right' }}>{fmt(it.qty * it.price)}원</strong>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 10, padding: '12px 14px', background: '#111', color: '#fff', borderRadius: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, opacity: 0.7, marginBottom: 4 }}>
                    <span>실행가 합계</span><span>{fmt(exTotal)}원 · 마진 {margin}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 13 }}>고객 견적가</span>
                    <span style={{ fontSize: 22, fontWeight: 800 }}>{fmt(conTotal)}원</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Pay */}
      {step === 3 && (
        <>
        <div className="card">
          <div className="card-header"><h3>4단계 · 대금 지급 조건</h3></div>
          <div className="card-body">
            <div style={{ marginBottom: 16, padding: 12, background: '#111', color: '#fff', borderRadius: 8 }}>
              <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>총 견적가</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{fmt(conTotal)}원 <span style={{ fontSize: 11, opacity: 0.7 }}>(VAT 별도)</span></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {[['pay1','pay1Date','계약금'],['pay2','pay2Date','착수금'],['pay3','pay3Date','중도금'],['pay4','pay4Date','잔금']].map(([k, dk, label]) => (
                <div key={k} style={{ padding: 12, border: '1px solid #e5e5e5', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong>{label}</strong>
                    <span style={{ fontSize: 13, color: '#111', fontWeight: 700 }}>{fmt(Math.round(conTotal * pay[k] / 100))}원</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                    <input type="number" value={pay[k]} onChange={e => setPay({ ...pay, [k]: Number(e.target.value) })}
                      style={{ width: 60, padding: '6px 8px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 13, textAlign: 'right' }} />
                    <span style={{ fontSize: 12 }}>%</span>
                  </div>
                  <input type="date" value={payDates[dk]} onChange={e => setPayDates({ ...payDates, [dk]: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 12, boxSizing: 'border-box' }} />
                  <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>📅 입금 예정일 (선택)</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: pay.pay1 + pay.pay2 + pay.pay3 + pay.pay4 === 100 ? '#666' : '#c00', marginTop: 10 }}>
              비율 합계: <strong>{pay.pay1 + pay.pay2 + pay.pay3 + pay.pay4}%</strong> (100%가 되도록)
            </div>
            <div className="form-group" style={{ marginTop: 16 }}>
              <label>하자보수 기간</label>
              <input value={pay.warranty} onChange={e => setPay({ ...pay, warranty: e.target.value })} />
            </div>
            <div className="form-group">
              <label>특약사항 (선택)</label>
              <textarea rows={2} value={extraNotes} onChange={e => setExtraNotes(e.target.value)} placeholder="별도로 약정할 사항이 있으면 작성" />
            </div>
          </div>
        </div>

        {/* 자동 등록 옵션 */}
        <div className="card">
          <div className="card-header"><h3>🔗 자동 등록 옵션</h3>
            <span style={{ fontSize: 11, color: '#888' }}>저장 시 함께 만들어집니다</span>
          </div>
          <div className="card-body">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: autoCreate.schedule ? '1.5px solid #111' : '1px solid #e5e5e5', borderRadius: 8, marginBottom: 8, cursor: 'pointer', background: autoCreate.schedule ? '#fafafa' : '#fff' }}>
              <input type="checkbox" checked={autoCreate.schedule} onChange={e => setAutoCreate({ ...autoCreate, schedule: e.target.checked })} style={{ width: 18, height: 18, accentColor: '#111' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>📊 공정 스케줄 (간트차트)</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                  착공일과 평수({work.area || '미입력'}평)에 맞는 표준 템플릿 → "<strong>{pickTemplate(work.area)}</strong>" 자동 적용
                </div>
              </div>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: autoCreate.calendar ? '1.5px solid #111' : '1px solid #e5e5e5', borderRadius: 8, marginBottom: 8, cursor: 'pointer', background: autoCreate.calendar ? '#fafafa' : '#fff' }}>
              <input type="checkbox" checked={autoCreate.calendar} onChange={e => setAutoCreate({ ...autoCreate, calendar: e.target.checked })} style={{ width: 18, height: 18, accentColor: '#111' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>📅 일정 캘린더</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                  착공일·준공일·결제일 자동 등록 (날짜 입력한 항목만)
                </div>
              </div>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: autoCreate.finance ? '1.5px solid #111' : '1px solid #e5e5e5', borderRadius: 8, cursor: 'pointer', background: autoCreate.finance ? '#fafafa' : '#fff' }}>
              <input type="checkbox" checked={autoCreate.finance} onChange={e => setAutoCreate({ ...autoCreate, finance: e.target.checked })} style={{ width: 18, height: 18, accentColor: '#111' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>💰 재무 (수입 예상)</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                  계약금/착수금/중도금/잔금 4건을 수입 예상으로 자동 등록 (입금 확정은 추후)
                </div>
              </div>
            </label>
          </div>
        </div>
        </>
      )}

      {/* Step 4: Done */}
      {step === 4 && savedDoc && (
        <div className="card">
          <div className="card-header"><h3>✅ 완료 · 모두 자동 연결되었습니다</h3></div>
          <div className="card-body">
            <div style={{ padding: 16, background: '#fafafa', borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontSize: 13, marginBottom: 8 }}>
                <strong>{savedDoc.number}</strong> · {savedDoc.workName}
              </div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>
                ✓ <strong>고객</strong> 등록: {client.name}<br />
                ✓ <strong>프로젝트</strong> 등록: {work.workName}<br />
                ✓ <strong>견적서</strong> 작성: {savedDoc.number} ({fmt(conTotal)}원, {parsedItems.length}건/{Object.keys(parsedItems.reduce((g,i)=>{g[i.workType]=1;return g}, {})).length}개 공종)<br />
                {savedDoc._autoCreated?.schedule > 0 && <>✓ <strong>공정 스케줄</strong>: {savedDoc._autoCreated.schedule}개 공정 자동 생성<br /></>}
                {savedDoc._autoCreated?.calendar > 0 && <>✓ <strong>일정 캘린더</strong>: {savedDoc._autoCreated.calendar}건 자동 등록<br /></>}
                {savedDoc._autoCreated?.finance > 0 && <>✓ <strong>재무</strong>: 수입 예상 {savedDoc._autoCreated.finance}건 자동 등록<br /></>}
              </div>
            </div>

            <div style={{ fontWeight: 700, marginBottom: 8 }}>📄 지금 출력할 수 있어요</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
              <button className="btn btn-primary" onClick={() => printEstimateDoc(savedDoc, settings, clientObj)}>🖨 견적서 출력</button>
              <button className="btn btn-outline" onClick={() => printDetailedDoc(savedDoc, settings, clientObj)}>📋 상세견적 출력</button>
              <button className="btn btn-outline" onClick={() => printContractDoc(savedDoc, settings, clientObj)}>📜 계약서 출력</button>
            </div>

            <div style={{ fontWeight: 700, marginBottom: 8 }}>➡ 다음에 무엇을 하실래요?</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => { setStep(0); setExistingClientId(''); setClient({name:'',phone:'',address:''}); setWork({workName:'',area:'',startDate:today(),endDate:''}); setChatInput(''); setEditedItems(null); setMargin(25); setPayDates({pay1Date:'',pay2Date:'',pay3Date:'',pay4Date:''}); setExtraNotes(''); setSavedDoc(null) }}>
                <div style={{ fontWeight: 700 }}>🚀 또 다른 견적 만들기</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>처음부터 새로 시작</div>
              </button>
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => navigate(`/expenses/${savedDoc.id}`)}>
                <div style={{ fontWeight: 700 }}>💰 입금·지출 관리</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>이 견적서의 결제 추적</div>
              </button>
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => navigate(`/documents/${savedDoc.id}`)}>
                <div style={{ fontWeight: 700 }}>✏ 견적서 수정</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>항목 추가·금액 변경</div>
              </button>
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => navigate('/construction-schedule')}>
                <div style={{ fontWeight: 700 }}>📊 공정 스케줄</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>간트차트로 일정 짜기</div>
              </button>
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => navigate('/')}>
                <div style={{ fontWeight: 700 }}>🏠 대시보드로</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>오늘 할 일 확인</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation — 모바일에서 화면 하단 고정 */}
      {step < 4 && (
        <div className="qs-nav" style={{
          display: 'flex', justifyContent: 'space-between', gap: 8,
          marginTop: 20
        }}>
          <button className="btn btn-outline" onClick={prev} disabled={step === 0} style={{ flex: '0 0 auto', padding: '14px 22px' }}>← 이전</button>
          <button className="btn btn-primary" onClick={next} style={{ flex: 1, padding: '14px 32px', fontSize: 16 }}>
            {step === 3 ? '✓ 저장 후 완료' : '다음 →'}
          </button>
        </div>
      )}
    </div>
  )
}
