import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { CONTRACT_ARTICLES } from '../constants/contract'
import { PRESET_ITEMS } from '../constants/presets'
import { QUICK_ITEMS, findQuickItem } from '../constants/quickItems'
import { WORK_TYPES } from '../constants/defaults'
import { printEstimateDoc, printContractDoc, printDetailedDoc } from '../utils/print'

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

  // Step 3: Items (chat input)
  const [chatInput, setChatInput] = useState('')
  const margin = 25 // 기본 마진율 25%
  const parsedItems = useMemo(() => parseChat(chatInput), [chatInput])
  const [extraNotes, setExtraNotes] = useState('')

  // Step 4: Pay
  const [pay, setPay] = useState({ pay1: 40, pay2: 30, pay3: 20, pay4: 10, warranty: '준공일로부터 1년' })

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
    return true
  }

  const next = () => {
    if (!canNext()) {
      const msg = ['고객명을 입력하세요','공사명을 입력하세요','견적 항목을 적어주세요','',''][step]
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
      pay1Date: '', pay2Date: '', pay3Date: '', pay4Date: '',
      warranty: pay.warranty, warrantyPct: 0,
      special: extraNotes,
      note: '시작하기 마법사로 작성됨',
      sections, extraItems: [], articles: CONTRACT_ARTICLES,
      vat: false, paymentTerms: ''
    }
    set('documents', [doc, ...docs])
    setSavedDoc(doc)
    addActivity(`마법사 견적 "${work.workName}" 자동 생성 (고객+프로젝트+문서)`)
    showToast('고객·프로젝트·견적서가 모두 생성되었습니다', 'success')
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

      {/* 모바일 stepper — 진행바 + 단계 표시 */}
      <div className="qs-stepper-mobile" style={{ display: 'none', marginBottom: 16 }}>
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
            <h3 style={{ color: '#fff' }}>3단계 · 견적 항목 (자연어 입력)</h3>
          </div>
          <div className="card-body">
            <div style={{ fontSize: 13, color: '#555', lineHeight: 1.6, marginBottom: 8 }}>
              💬 <strong>품목명을 그냥 적기만 해도 시세가 자동 매칭됩니다.</strong> 쉼표나 줄바꿈으로 여러 개 적어도 OK.
            </div>
            <textarea
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              autoFocus
              placeholder={`예시 1 (품목만):
천장, 우물천장, 마이너스몰딩, 걸레받이, ABS도어, 벽타일, 바닥타일

예시 2 (수량·단가까지):
타일공사 벽타일 10㎡ 15만원, 바닥타일 8㎡
도배공사 실크 30㎡, 콘센트 5개`}
              rows={6}
              style={{ width: '100%', padding: 12, border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }}
            />
            {parsedItems.length > 0 && (
              <div style={{ marginTop: 12, padding: 12, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  미리보기 · {parsedItems.length}건 (시세매칭 {parsedItems.filter(i => i.matched).length}건)
                </div>
                <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {parsedItems.map((it, i) => (
                    <div key={i} style={{ padding: '8px 10px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <div style={{ flex: 1, minWidth: 160 }}>
                          <span style={{ fontSize: 10, color: '#666', background: '#f5f5f5', padding: '1px 6px', borderRadius: 3, marginRight: 6 }}>{it.workType}</span>
                          <strong style={{ fontSize: 13 }}>{it.name}</strong>
                          {it.matched && <span style={{ marginLeft: 4, fontSize: 9, color: '#fff', background: '#111', padding: '1px 5px', borderRadius: 3 }}>매칭</span>}
                        </div>
                        <div style={{ fontSize: 12, color: '#555', whiteSpace: 'nowrap' }}>
                          {it.qty}{it.unit} × {fmt(it.price)}원 = <strong>{fmt(it.qty * it.price)}원</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 10, padding: '10px 12px', background: '#111', color: '#fff', borderRadius: 6 }}>
                  <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 2 }}>실행가 {fmt(exTotal)}원 · 마진 {margin}% 자동 적용</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>고객 견적가 {fmt(conTotal)}원</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Pay */}
      {step === 3 && (
        <div className="card">
          <div className="card-header"><h3>4단계 · 대금 지급 조건</h3></div>
          <div className="card-body">
            <div style={{ marginBottom: 16, padding: 12, background: '#fafafa', borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>총 견적가</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{fmt(conTotal)}원 <span style={{ fontSize: 11, color: '#888' }}>(VAT 별도)</span></div>
            </div>
            <div className="form-row-4">
              {[['pay1','계약금'],['pay2','착수금'],['pay3','중도금'],['pay4','잔금']].map(([k, label]) => (
                <div className="form-group" key={k}>
                  <label>{label} (%)</label>
                  <input type="number" value={pay[k]} onChange={e => setPay({ ...pay, [k]: Number(e.target.value) })} />
                  <div className="help-text">= {fmt(Math.round(conTotal * pay[k] / 100))}원</div>
                </div>
              ))}
            </div>
            <div className="form-group">
              <label>하자보수 기간</label>
              <input value={pay.warranty} onChange={e => setPay({ ...pay, warranty: e.target.value })} />
            </div>
            <div className="form-group">
              <label>특약사항 (선택)</label>
              <textarea rows={2} value={extraNotes} onChange={e => setExtraNotes(e.target.value)} placeholder="별도로 약정할 사항이 있으면 작성" />
            </div>
            <div style={{ fontSize: 12, color: '#888' }}>
              ※ 비율 합계가 100%가 되도록 조정해주세요. (현재: {pay.pay1 + pay.pay2 + pay.pay3 + pay.pay4}%)
            </div>
          </div>
        </div>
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
                ✓ 고객 등록: <strong>{client.name}</strong><br />
                ✓ 프로젝트 등록: <strong>{work.workName}</strong><br />
                ✓ 견적서 작성: <strong>{savedDoc.number}</strong> ({fmt(conTotal)}원)<br />
                ✓ {parsedItems.length}건 항목, {Object.keys(parsedItems.reduce((g,i)=>{g[i.workType]=1;return g}, {})).length}개 공종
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
              <button className="btn btn-outline" style={{ padding: '14px', textAlign: 'left' }} onClick={() => { setStep(0); setExistingClientId(''); setClient({name:'',phone:'',address:''}); setWork({workName:'',area:'',startDate:today(),endDate:''}); setChatInput(''); setExtraNotes(''); setSavedDoc(null) }}>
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
