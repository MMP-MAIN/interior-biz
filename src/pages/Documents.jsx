import { useState, useEffect, useCallback, Fragment } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { WORK_TYPES, AREAS } from '../constants/defaults'
import { CONTRACT_ARTICLES } from '../constants/contract'
import { PRESET_ITEMS } from '../constants/presets'
import { QUICK_ITEMS, findQuickItem } from '../constants/quickItems'
import MarketPanel from '../components/MarketPanel'
import { printEstimateDoc, printDetailedDoc, printContractDoc } from '../utils/print'

const emptyRow = () => ({ name: '', spec: '', qty: 1, unit: '식', exMat: 0, exLab: 0, exExp: 0, conMat: 0, conLab: 0, conExp: 0 })
const emptySection = () => ({ workType: '인테리어공사', area: '거실', margin: 25, items: [emptyRow()] })

// 공종별 기본 분배 비율 (시세 통계 기준) — 재료 : 노무 : 경비
const DEFAULT_RATIO = {
  '인테리어공사': [0.35, 0.62, 0.03],
  '목공사':       [0.45, 0.52, 0.03],
  '전기공사':     [0.38, 0.60, 0.02],
  '설비공사':     [0.40, 0.58, 0.02],
  '타일공사':     [0.70, 0.28, 0.02],
  '도배공사':     [0.55, 0.43, 0.02],
  '마루공사':     [0.65, 0.33, 0.02],
  '도장공사':     [0.35, 0.63, 0.02],
  '석공사':       [0.75, 0.23, 0.02],
  '주방공사':     [0.80, 0.18, 0.02],
  '욕실공사':     [0.60, 0.38, 0.02],
  '철거공사':     [0.10, 0.85, 0.05],
  '창호공사':     [0.75, 0.23, 0.02],
  '샷시공사':     [0.78, 0.20, 0.02],
  '필름공사':     [0.55, 0.43, 0.02],
  '가구공사':     [0.80, 0.18, 0.02],
  '조명공사':     [0.70, 0.28, 0.02],
  '기타공사':     [0.50, 0.48, 0.02],
}

// 프리셋에서 품명으로 유사항목 찾아 비율 계산. 없으면 공종 기본값 사용
const getRatio = (workType, name) => {
  const list = PRESET_ITEMS[workType] || []
  const key = (name || '').replace(/\s/g, '')
  if (key) {
    // 포함 매칭
    const hit = list.find(p => p.name.replace(/\s/g, '').includes(key) || key.includes(p.name.replace(/\s/g, '')))
    if (hit) {
      const total = (hit.exMat || 0) + (hit.exLab || 0) + (hit.exExp || 0)
      if (total > 0) return [(hit.exMat || 0) / total, (hit.exLab || 0) / total, (hit.exExp || 0) / total]
    }
  }
  return DEFAULT_RATIO[workType] || DEFAULT_RATIO['기타공사']
}

// 단가를 재료/노무/경비로 분배
const splitUnit = (unit, workType, name) => {
  const [rM, rL, rE] = getRatio(workType, name)
  const mat = Math.round(unit * rM)
  const lab = Math.round(unit * rL)
  const exp = unit - mat - lab // 반올림 오차 흡수
  return { mat, lab, exp: Math.max(0, exp) }
}

// 자연어 텍스트 → 견적 항목 리스트
// 품목명만 적어도 자동 시세 매칭:
//   "천장, 우물천장, 시스템단, 아치형가벽, 마이너스몰딩, 커텐박스, 팬트리반폴딩도어, 걸레받이, 9mm 문선"
// 수량/단가 직접 지정도 가능:
//   "타일공사 벽타일 10㎡ 15만원"
const parseEstimateText = (text, workTypes) => {
  if (!text || !text.trim()) return []

  const lines = text.split(/[\n,;/]+/).map(l => l.trim()).filter(Boolean)
  const items = []
  let currentWorkType = null

  for (let line of lines) {
    // 1. 공종 명시 감지
    const typeHit = workTypes.find(t => line.includes(t))
      || workTypes.find(t => line.includes(t.replace('공사', '')) && t !== '기타공사')
    if (typeHit) {
      currentWorkType = typeHit
      line = line.replace(typeHit, '').replace(typeHit.replace('공사', ''), '').trim()
      if (!line) continue
    }

    // 2. 수량 감지
    const qtyRe = /(\d+(?:\.\d+)?)\s*(㎡|m²|평|m(?![a-zA-Z가-힣])|개|식|EA|ea|장|set|본|회|곳|대|벌)/
    const qtyMatch = line.match(qtyRe)

    // 3. 단가 감지 (만원/천원/원)
    const priceRe = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(만원|만|천원|천|원)?/g
    const prices = [...line.matchAll(priceRe)].filter(m => {
      if (qtyMatch && m.index === qtyMatch.index) return false
      const n = parseFloat(m[1].replace(/,/g, ''))
      return n >= 100 || (m[2] && (m[2].includes('만') || m[2].includes('천')))
    })
    const priceMatch = prices[prices.length - 1]

    // 4. 품명 추출
    let name = line
    if (qtyMatch) name = name.replace(qtyMatch[0], '')
    if (priceMatch) name = name.replace(priceMatch[0], '')
    name = name.replace(/[·\s]+/g, ' ').trim()
    if (!name) continue

    // 5. QuickItem DB에서 자동 매칭 (시세 자동 조회)
    const match = findQuickItem(name)

    const userSpecifiedQty = qtyMatch ? parseFloat(qtyMatch[1].replace(/,/g, '')) : null
    const userSpecifiedUnit = qtyMatch ? (qtyMatch[2] === 'm²' ? '㎡' : qtyMatch[2]) : null
    let userSpecifiedPrice = 0
    if (priceMatch) {
      userSpecifiedPrice = parseFloat(priceMatch[1].replace(/,/g, ''))
      const suffix = priceMatch[2] || ''
      if (suffix === '만원' || suffix === '만') userSpecifiedPrice *= 10000
      else if (suffix === '천원' || suffix === '천') userSpecifiedPrice *= 1000
    }

    items.push({
      workType: (match && !currentWorkType) ? match.workType : (currentWorkType || match?.workType || '인테리어공사'),
      name: match ? match.name : name,
      spec: match ? match.spec : '',
      qty: userSpecifiedQty ?? 1,
      unit: userSpecifiedUnit || match?.unit || '식',
      price: userSpecifiedPrice > 0 ? Math.round(userSpecifiedPrice) : (match?.price || 0),
      matched: !!match,
      matchScore: match?.score || 0
    })
  }

  return items
}

export default function Documents() {
  const { id: editId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { get, set, uid, fmt, today, addActivity, getSettings } = useData()
  const { showToast } = useToast()

  const [docId, setDocId] = useState('')
  const [form, setForm] = useState({ clientId: '', projectId: '', date: today(), workName: '', workLocation: '', area: '', startDate: '', endDate: '', validity: '견적일로부터 30일', pay1: 40, pay2: 30, pay3: 20, pay4: 10, pay1Date: '', pay2Date: '', pay3Date: '', pay4Date: '', vat: false, warranty: '준공일로부터 1년', warrantyPct: 3, special: '', note: '', paymentTerms: '' })
  const [sections, setSections] = useState([emptySection()])
  const [extraItems, setExtraItems] = useState([])
  const [showPreset, setShowPreset] = useState({})
  const [showArticles, setShowArticles] = useState(false)
  // UI 모드: 간편(단가 1개) / 상세(재료/노무/경비)
  const [simpleMode, setSimpleMode] = useState(() => {
    try { return localStorage.getItem('doc_simple_mode') !== 'false' } catch { return true }
  })
  // 자동 마진: 실행가 변경 시 계약가 자동 계산
  const [autoMargin, setAutoMargin] = useState(() => {
    try { return localStorage.getItem('doc_auto_margin') !== 'false' } catch { return true }
  })
  useEffect(() => { try { localStorage.setItem('doc_simple_mode', String(simpleMode)) } catch {} }, [simpleMode])
  useEffect(() => { try { localStorage.setItem('doc_auto_margin', String(autoMargin)) } catch {} }, [autoMargin])

  // 대화형 자연어 입력
  const [chatInput, setChatInput] = useState('')
  const [chatPreview, setChatPreview] = useState([])

  // 미리보기 계산 (입력할 때마다)
  useEffect(() => {
    if (!chatInput.trim()) { setChatPreview([]); return }
    setChatPreview(parseEstimateText(chatInput, WORK_TYPES))
  }, [chatInput])

  // 파싱 결과를 sections에 반영
  const applyChatInput = () => {
    if (chatPreview.length === 0) { showToast('입력된 항목이 없습니다', 'error'); return }

    // 공종별 그룹화
    const groups = {}
    chatPreview.forEach(it => {
      if (!groups[it.workType]) groups[it.workType] = []
      groups[it.workType].push(it)
    })

    const newSections = [...sections]
    Object.entries(groups).forEach(([wt, itms]) => {
      // 기존 섹션에 같은 공종 있으면 거기에 추가, 없으면 새로 생성
      let idx = newSections.findIndex(s => s.workType === wt)
      if (idx < 0) {
        // 첫 번째 섹션이 비어있으면 대체
        if (newSections.length === 1 && newSections[0].items.length === 1 && !newSections[0].items[0].name && newSections[0].workType === '인테리어공사' && wt !== '인테리어공사') {
          newSections[0] = { ...newSections[0], workType: wt, items: [] }
          idx = 0
        } else {
          newSections.push({ workType: wt, area: '거실', margin: 25, items: [] })
          idx = newSections.length - 1
        }
      }
      const sec = newSections[idx]
      const m = Number(sec.margin || 0) / 100
      // 빈 행 제거 후 추가
      const existing = sec.items.filter(x => x.name || (x.exMat||0)+(x.exLab||0)+(x.exExp||0) > 0)
      itms.forEach(it => {
        const { mat, lab, exp } = splitUnit(it.price || 0, it.workType, it.name)
        existing.push({
          name: it.name, spec: it.spec || '', qty: it.qty, unit: it.unit,
          exMat: mat, exLab: lab, exExp: exp,
          conMat: Math.round(mat * (1 + m)),
          conLab: Math.round(lab * (1 + m)),
          conExp: Math.round(exp * (1 + m))
        })
      })
      newSections[idx] = { ...sec, items: existing.length > 0 ? existing : [emptyRow()] }
    })
    setSections(newSections)
    setChatInput('')
    setChatPreview([])
    const matched = chatPreview.filter(it => it.matched).length
    showToast(`${chatPreview.length}건 입력됨 (시세매칭 ${matched}건)`, 'success')
  }

  const projects = get('projects')
  const clients = get('clients')

  // Load doc for editing
  useEffect(() => {
    if (editId) {
      const docs = get('documents')
      const d = docs.find(x => x.id === editId)
      if (d) {
        setDocId(d.id)
        setForm({ clientId: d.clientId || '', projectId: d.projectId || '', date: d.date || today(), workName: d.workName || '', workLocation: d.workLocation || '', area: d.area || '', startDate: d.period?.startDate || d.startDate || '', endDate: d.period?.endDate || d.endDate || '', validity: d.validity || '견적일로부터 30일', pay1: d.pay1 || 40, pay2: d.pay2 || 30, pay3: d.pay3 || 20, pay4: d.pay4 || 10, pay1Date: d.pay1Date || '', pay2Date: d.pay2Date || '', pay3Date: d.pay3Date || '', pay4Date: d.pay4Date || '', vat: d.vat !== false, warranty: d.warranty || '준공일로부터 1년', warrantyPct: d.warrantyPct || 3, special: d.special || '', note: d.note || '', paymentTerms: d.paymentTerms || '' })
        if (d.sections?.length) setSections(d.sections.map(s => ({ ...s, items: s.items.map(it => ({ ...it })) })))
        if (d.extraItems?.length) setExtraItems(d.extraItems.map(it => ({ ...it })))
      }
    }
  }, [editId])

  // Pre-fill from project navigation
  useEffect(() => {
    if (location.state?.projectId && !editId) {
      const p = projects.find(x => x.id === location.state.projectId)
      if (p) {
        const c = clients.find(x => x.id === p.clientId) || {}
        setForm(prev => ({ ...prev, projectId: p.id, clientId: p.clientId || '', workName: p.name || '', workLocation: c.address || '', area: p.area ? p.area + '평' : '', startDate: p.startDate || '', endDate: p.endDate || '' }))
      }
    }
  }, [location.state])

  // Calc totals
  const calcSectionTotal = (sec, type) => {
    return sec.items.reduce((s, it) => {
      const qty = Number(it.qty || 0)
      if (type === 'ex') return s + qty * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0))
      return s + qty * ((Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0))
    }, 0)
  }

  const exTotal = sections.reduce((s, sec) => s + calcSectionTotal(sec, 'ex'), 0)
  const conTotal = sections.reduce((s, sec) => s + calcSectionTotal(sec, 'con'), 0)
  const extraTotal = extraItems.reduce((s, it) => s + Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)), 0)

  const updateItem = (si, ii, field, value) => {
    const newSections = sections.map((sec, i) => {
      if (i !== si) return sec
      const marginNum = Number(sec.margin)
      const margin = (isNaN(marginNum) ? 0 : marginNum) / 100
      return { ...sec, items: sec.items.map((it, j) => {
        if (j !== ii) return it
        const next = { ...it, [field]: value }
        // 자동 마진: 실행가 필드가 변경되면 대응되는 계약가 자동 재계산
        if (autoMargin) {
          if (field === 'exMat') next.conMat = Math.round(Number(value || 0) * (1 + margin))
          if (field === 'exLab') next.conLab = Math.round(Number(value || 0) * (1 + margin))
          if (field === 'exExp') next.conExp = Math.round(Number(value || 0) * (1 + margin))
        }
        return next
      }) }
    })
    setSections(newSections)
  }

  const applyMargin = (si) => {
    const sec = sections[si]
    const margin = Number(sec.margin || 0) / 100
    const newSections = sections.map((s, i) => {
      if (i !== si) return s
      return {
        ...s, items: s.items.map(it => ({
          ...it,
          conMat: Math.round((Number(it.exMat) || 0) * (1 + margin)),
          conLab: Math.round((Number(it.exLab) || 0) * (1 + margin)),
          conExp: Math.round((Number(it.exExp) || 0) * (1 + margin))
        }))
      }
    })
    setSections(newSections)
  }

  const addPresetItem = (si, preset) => {
    const sec = sections[si]
    const m = Number(sec.margin || 0) / 100
    const exMat = preset.exMat || 0, exLab = preset.exLab || 0, exExp = preset.exExp || 0
    const newSections = [...sections]
    newSections[si] = {
      ...newSections[si],
      items: [...newSections[si].items, {
        name: preset.name, spec: preset.spec || '', qty: 1, unit: preset.unit || '식',
        exMat, exLab, exExp,
        conMat: Math.round(exMat * (1 + m)),
        conLab: Math.round(exLab * (1 + m)),
        conExp: Math.round(exExp * (1 + m))
      }]
    }
    setSections(newSections)
    showToast(`"${preset.name}" 추가됨`)
  }

  const save = () => {
    if (!form.clientId && !form.workName) { alert('고객 또는 공사명을 입력하세요.'); return }
    const docs = [...get('documents')]
    const existingId = docId || editId
    const number = existingId ? (docs.find(d => d.id === existingId)?.number || '') : `EST-${new Date().getFullYear()}-${String(docs.length + 1).padStart(3, '0')}`

    const docData = {
      id: existingId || uid(), number,
      clientId: form.clientId, projectId: form.projectId, date: form.date,
      workName: form.workName, workLocation: form.workLocation, area: form.area,
      period: { startDate: form.startDate, endDate: form.endDate },
      startDate: form.startDate, endDate: form.endDate,
      validity: form.validity, conTotal, exTotal,
      pay1: Number(form.pay1), pay2: Number(form.pay2), pay3: Number(form.pay3), pay4: Number(form.pay4),
      pay1Date: form.pay1Date, pay2Date: form.pay2Date, pay3Date: form.pay3Date, pay4Date: form.pay4Date,
      warranty: form.warranty, warrantyPct: Number(form.warrantyPct || 0),
      special: form.special, note: form.note,
      sections, extraItems, articles: CONTRACT_ARTICLES,
      vat: form.vat, paymentTerms: form.paymentTerms
    }

    if (existingId) {
      const i = docs.findIndex(d => d.id === existingId)
      if (i >= 0) docs[i] = docData; else docs.unshift(docData)
    } else {
      docs.unshift(docData)
    }
    set('documents', docs)
    setDocId(docData.id)
    addActivity(`문서 "${number}" ${existingId ? '수정' : '작성'}`)
    showToast(`문서 저장 완료`)
    if (!editId) navigate(`/documents/${docData.id}`, { replace: true })
  }

  const clearForm = () => {
    setDocId('')
    setForm({ clientId: '', projectId: '', date: today(), workName: '', workLocation: '', area: '', startDate: '', endDate: '', validity: '견적일로부터 30일', pay1: 40, pay2: 30, pay3: 20, pay4: 10, pay1Date: '', pay2Date: '', pay3Date: '', pay4Date: '', vat: false, warranty: '준공일로부터 1년', warrantyPct: 3, special: '', note: '', paymentTerms: '' })
    setSections([emptySection()])
    setExtraItems([])
    navigate('/documents', { replace: true })
  }

  const handleMarketApply = (name, type, price) => {
    // Add to last section's last empty row or create new
    const newSections = [...sections]
    const lastSec = newSections[newSections.length - 1]
    if (!lastSec) return
    const emptyIdx = lastSec.items.findIndex(it => !it.name)
    if (emptyIdx >= 0) {
      lastSec.items[emptyIdx] = { ...lastSec.items[emptyIdx], name, qty: 1, exMat: type === 'material' ? price : 0, exLab: type === 'labor' ? price : 0, exExp: 0 }
    } else {
      lastSec.items.push({ name, spec: '', qty: 1, unit: '식', exMat: type === 'material' ? price : 0, exLab: type === 'labor' ? price : 0, exExp: type === 'construction' || type === 'etc' ? price : 0, conMat: 0, conLab: 0, conExp: 0 })
    }
    setSections(newSections)
    showToast(`"${name}" ${fmt(price)}원 적용됨`)
  }

  const buildCurrentDoc = () => ({
    ...form, conTotal, exTotal, sections,
    startDate: form.startDate, endDate: form.endDate,
    period: { startDate: form.startDate, endDate: form.endDate }
  })

  const printContract = () => printContractDoc(buildCurrentDoc(), getSettings() || {}, clients.find(c => c.id === form.clientId) || {})
  const printDetailed = () => printDetailedDoc(buildCurrentDoc(), getSettings() || {}, clients.find(c => c.id === form.clientId) || {})
  const printEstimate = () => printEstimateDoc(buildCurrentDoc(), getSettings() || {}, clients.find(c => c.id === form.clientId) || {})

  // 모바일 출력 시트 표시 상태
  const [showPrintSheet, setShowPrintSheet] = useState(false)
  const marginAmount = conTotal - exTotal
  const marginPct = exTotal > 0 ? Math.round(marginAmount / exTotal * 100) : 0

  return (
    <div className="doc-edit-wrap">
      <div className="page-header">
        <h2>견적 작성</h2>
        <div className="btn-group doc-print-bar">
          <button className="btn btn-primary" onClick={printEstimate} title="고객 제출용 1페이지 견적서 (총액 + 결제조건 + 항목 요약)">&#128424; 견적서</button>
          <button className="btn btn-outline" onClick={printDetailed} title="공정별 재료/노무/경비 분리 내역서 (가로 A4, 상세 항목)">&#128203; 상세견적</button>
          <button className="btn btn-outline" onClick={printContract} title="공사계약서 16조 자동 생성 (금액·결제·하자보수 자동 채움)">&#128220; 계약서</button>
          <button className="btn btn-outline" onClick={clearForm}>&#128260; 새 문서</button>
        </div>
      </div>

      {/* 📱 모바일 전용 상단 요약 카드 — 한눈에 견적 상태 파악 */}
      <div className="doc-mobile-summary" style={{ display: 'none' }}>
        <div style={{ background: '#111', color: '#fff', padding: '14px 16px', borderRadius: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>
            {form.workName || '공사명을 입력하세요'} {form.area && `· ${form.area}`}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <span style={{ fontSize: 12, opacity: 0.85 }}>고객 견적가</span>
            <span style={{ fontSize: 24, fontWeight: 800 }}>{fmt(conTotal)}원</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11, opacity: 0.85 }}>
            <div>실행: <strong style={{ fontWeight: 700 }}>{fmt(exTotal)}</strong></div>
            <div style={{ textAlign: 'right' }}>마진: <strong style={{ fontWeight: 700 }}>{fmt(marginAmount)}</strong> ({marginPct}%)</div>
          </div>
        </div>
      </div>

      {/* 마법사 안내 — 처음 사용자라면 시작하기로 유도 */}
      {!editId && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 14px', marginBottom: 14, background: '#fafafa', border: '1px dashed #111', borderRadius: 8, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 13, color: '#444' }}>
            💡 처음 사용하시거나 빠르게 만들고 싶으면 <strong>시작하기 마법사</strong>가 더 쉽습니다 (5단계로 고객·프로젝트·일정·재무까지 자동 연결).
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/start')}>🚀 마법사로 만들기</button>
        </div>
      )}

      {/* 입력 모드 바 */}
      <div style={{ padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 10, marginBottom: 16 }}>
      <div style={{ fontSize: 11, color: '#666', marginBottom: 8 }}>
        💡 <strong>간편</strong>: 단가 하나만 입력하면 시세 비율로 재료·노무·경비 자동 분배 · <strong>상세</strong>: 재료비·인건비·경비를 직접 입력
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 4, background: '#fff', border: '1px solid #d4d4d4', borderRadius: 8, padding: 2 }}>
          <button type="button" onClick={() => {
            // 간편으로 전환: 현재 상세 값을 합쳐 비율에 맞게 재분배해 정합성 유지
            const ns = sections.map(sec => ({
              ...sec,
              items: sec.items.map(it => {
                const ex = (Number(it.exMat)||0) + (Number(it.exLab)||0) + (Number(it.exExp)||0)
                const cn = (Number(it.conMat)||0) + (Number(it.conLab)||0) + (Number(it.conExp)||0)
                if (ex === 0 && cn === 0) return it
                const e = splitUnit(ex, sec.workType, it.name)
                const c = splitUnit(cn, sec.workType, it.name)
                return { ...it, exMat: e.mat, exLab: e.lab, exExp: e.exp, conMat: c.mat, conLab: c.lab, conExp: c.exp }
              })
            }))
            setSections(ns)
            setSimpleMode(true)
          }} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: simpleMode ? '#111' : 'transparent', color: simpleMode ? '#fff' : '#555', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>간편 (단가 1개)</button>
          <button type="button" onClick={() => {
            // 상세로 전환: 간편에서 입력한 단가는 이미 재료/노무/경비로 분배돼 있음 → 그대로 표시
            // 다만 값이 0이면 현재 단가를 공종 비율로 재분배해 의미있는 값 채움
            const ns = sections.map(sec => ({
              ...sec,
              items: sec.items.map(it => {
                const ex = (Number(it.exMat)||0) + (Number(it.exLab)||0) + (Number(it.exExp)||0)
                if (ex > 0 && (Number(it.exMat)===0 || Number(it.exLab)===0)) {
                  const e = splitUnit(ex, sec.workType, it.name)
                  return { ...it, exMat: e.mat, exLab: e.lab, exExp: e.exp }
                }
                return it
              })
            }))
            setSections(ns)
            setSimpleMode(false)
            const hasData = ns.some(sec => sec.items.some(it => (it.exMat||0)+(it.exLab||0)+(it.exExp||0) > 0))
            if (hasData) showToast('간편 입력값이 재료/노무/경비로 자동 분배되었습니다')
          }} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: !simpleMode ? '#111' : 'transparent', color: !simpleMode ? '#fff' : '#555', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>상세 (재료/노무/경비)</button>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <input type="checkbox" checked={autoMargin} onChange={e => setAutoMargin(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#111' }} />
          자동 마진 (실행가 입력 시 계약가 자동 계산)
        </label>
        <span style={{ fontSize: 11, color: '#888' }}>{autoMargin ? '✓ 활성' : '끈 상태 - 계약가를 직접 입력하세요'}</span>
        {!simpleMode && <span style={{ fontSize: 11, color: '#111', background: '#fff3cd', padding: '3px 10px', borderRadius: 10, border: '1px solid #e5e5e5', fontWeight: 600 }}>💡 간편 입력값이 시세 비율로 자동 분배되어 여기에 표시됩니다</span>}
      </div>
      </div>

      {/* 💬 대화형 자연어 입력 */}
      <div className="card" style={{ marginBottom: 16, border: '1.5px solid #111' }}>
        <div className="card-header" style={{ background: '#111', color: '#fff', borderRadius: '16px 16px 0 0' }}>
          <h3 style={{ color: '#fff', fontSize: 15 }}>💬 대화형 자동 입력</h3>
          <span style={{ fontSize: 11, color: '#ccc' }}>품목명만 적어도 시세 자동 매칭 · 쉼표·줄바꿈으로 구분</span>
        </div>
        <div className="card-body">
          <textarea
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            placeholder={`예시:
천장, 우물천장, 시스템단, 아치형가벽, 마이너스몰딩, 커텐박스, 팬트리 반폴딩도어, 걸레받이, 9mm 문선

또는 수량·단가 직접:
타일공사 벽타일 10㎡ 15만원, 바닥타일 8㎡ 12만원
목공사 천장 50㎡, 몰딩 30m 2만원
전기공사 콘센트 5개, LED 다운라이트 10개`}
            rows={5}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }}
          />
          {chatPreview.length > 0 && (
            <div style={{ marginTop: 10, padding: 10, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                미리보기 · {chatPreview.length}건
                (<span style={{ color: '#111' }}>시세매칭 {chatPreview.filter(i => i.matched).length}건</span>
                {chatPreview.filter(i => !i.matched).length > 0 && <span style={{ color: '#888' }}> · 미매칭 {chatPreview.filter(i => !i.matched).length}건</span>})
              </div>
              <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                <table style={{ width: '100%', fontSize: 12 }}>
                  <thead><tr style={{ background: '#fff' }}>
                    <th style={{ padding: '4px 6px', textAlign: 'left' }}>공종</th>
                    <th style={{ padding: '4px 6px', textAlign: 'left' }}>품명</th>
                    <th style={{ padding: '4px 6px' }}>수량</th>
                    <th style={{ padding: '4px 6px' }}>단위</th>
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>실행단가</th>
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>금액</th>
                  </tr></thead>
                  <tbody>
                    {chatPreview.map((it, i) => (
                      <tr key={i} style={{ borderTop: '1px solid #eee' }}>
                        <td style={{ padding: '3px 6px' }}>{it.workType}</td>
                        <td style={{ padding: '3px 6px', fontWeight: 600 }}>
                          {it.name}
                          {it.matched ? <span style={{ marginLeft: 4, fontSize: 10, color: '#111', background: '#e5e5e5', padding: '1px 5px', borderRadius: 3 }}>시세매칭</span>
                            : <span style={{ marginLeft: 4, fontSize: 10, color: '#666', background: '#fff5f5', padding: '1px 5px', borderRadius: 3, border: '1px solid #ddd' }}>수동 확인</span>}
                          {it.spec && <span style={{ marginLeft: 4, fontSize: 10, color: '#888' }}>({it.spec})</span>}
                        </td>
                        <td style={{ padding: '3px 6px', textAlign: 'right' }}>{it.qty}</td>
                        <td style={{ padding: '3px 6px', textAlign: 'center' }}>{it.unit}</td>
                        <td style={{ padding: '3px 6px', textAlign: 'right' }}>{fmt(it.price)}원</td>
                        <td style={{ padding: '3px 6px', textAlign: 'right', fontWeight: 700 }}>{fmt(it.qty * it.price)}원</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={applyChatInput} disabled={chatPreview.length === 0}>
              ⚡ 자동 입력 ({chatPreview.length}건)
            </button>
            <button className="btn btn-outline" onClick={() => { setChatInput(''); setChatPreview([]) }}>지우기</button>
            <span style={{ flex: 1 }}></span>
            <span style={{ fontSize: 11, color: '#888', alignSelf: 'center' }}>DB: {QUICK_ITEMS.length}+ 품목 내장 · 수량 미지정 시 1로 표시, 단가 미지정 시 DB 시세 사용</span>
          </div>
        </div>
      </div>

      {/* Step 1: Basic Info */}
      <div className="card">
        <div className="card-header"><h3 className="step-title"><span className="step-badge">1</span> 기본 정보</h3></div>
        <div className="card-body">
          <div className="form-row-3">
            <div className="form-group"><label>고객 선택</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select style={{ flex: 1 }} value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value, projectId: '' })}>
                  <option value="">-- 선택 --</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {form.clientId && (
                  <button type="button" className="btn btn-outline btn-sm" title="선택 해제" onClick={() => setForm({ ...form, clientId: '', projectId: '' })}>✕</button>
                )}
                {form.clientId && (
                  <button type="button" className="btn btn-outline btn-sm" title="이 고객 삭제 (데이터에서 완전 삭제)" onClick={() => {
                    const c = clients.find(x => x.id === form.clientId)
                    if (!c) return
                    const relProjects = projects.filter(p => p.clientId === form.clientId)
                    const msg = relProjects.length > 0
                      ? `[${c.name}] 고객을 삭제합니다.\n연결된 프로젝트 ${relProjects.length}건도 함께 삭제됩니다. 계속?`
                      : `[${c.name}] 고객을 삭제합니다. 계속?`
                    if (!window.confirm(msg)) return
                    set('clients', clients.filter(x => x.id !== form.clientId))
                    if (relProjects.length > 0) set('projects', projects.filter(p => p.clientId !== form.clientId))
                    setForm({ ...form, clientId: '', projectId: '' })
                    showToast('삭제되었습니다', 'success')
                  }}>🗑</button>
                )}
              </div>
            </div>
            <div className="form-group"><label>프로젝트 선택 {form.clientId && <span style={{ fontSize: 11, color: 'var(--gray-500)', fontWeight: 400 }}>(해당 고객 {projects.filter(p => p.clientId === form.clientId).length}건)</span>}</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select style={{ flex: 1 }} value={form.projectId} onChange={e => {
                  const p = projects.find(x => x.id === e.target.value)
                  if (p) {
                    const c = clients.find(x => x.id === p.clientId) || {}
                    setForm({ ...form, projectId: e.target.value, clientId: p.clientId || form.clientId, workName: p.name || form.workName, workLocation: c.address || form.workLocation, area: p.area ? p.area + '평' : form.area })
                  } else {
                    setForm({ ...form, projectId: e.target.value })
                  }
                }}>
                  <option value="">-- 선택 --</option>
                  {(form.clientId ? projects.filter(p => p.clientId === form.clientId) : projects).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                {form.projectId && (
                  <button type="button" className="btn btn-outline btn-sm" title="선택 해제" onClick={() => setForm({ ...form, projectId: '' })}>✕</button>
                )}
                {form.projectId && (
                  <button type="button" className="btn btn-outline btn-sm" title="이 프로젝트 삭제" onClick={() => {
                    const p = projects.find(x => x.id === form.projectId)
                    if (!p) return
                    if (!window.confirm(`[${p.name}] 프로젝트를 삭제합니다. 계속?`)) return
                    set('projects', projects.filter(x => x.id !== form.projectId))
                    setForm({ ...form, projectId: '' })
                    showToast('삭제되었습니다', 'success')
                  }}>🗑</button>
                )}
              </div>
            </div>
            <div className="form-group"><label>작성일</label><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>공사 명칭 *</label><input value={form.workName} onChange={e => setForm({ ...form, workName: e.target.value })} placeholder="예: ○○아파트 101동 1201호 인테리어 공사" /><div className="help-text">고객에게 보여지는 공사명입니다</div></div>
            <div className="form-group"><label>공사 장소</label><input value={form.workLocation} onChange={e => setForm({ ...form, workLocation: e.target.value })} placeholder="예: 서울시 강남구 삼성동 ○○아파트 101동 1201호" /><div className="help-text">실제 공사가 진행될 주소</div></div>
          </div>
          <div className="form-row-4">
            <div className="form-group"><label>면적</label><input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} /></div>
            <div className="form-group"><label>착공일</label><input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></div>
            <div className="form-group"><label>준공예정일</label><input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></div>
            <div className="form-group"><label>유효기간</label><input value={form.validity} onChange={e => setForm({ ...form, validity: e.target.value })} placeholder="견적일로부터 30일" /></div>
          </div>
        </div>
      </div>

      {/* Market Price Reference */}
      <MarketPanel onApply={handleMarketApply} />

      {/* Step 2: Work Sections */}
      <div className="card">
        <div className="card-header">
          <h3><span className="step-title"><span className="step-badge">2</span> 공종별 내역</span> <span style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 400 }}>실행가만 입력하면 마진율로 소비자가 자동 계산!</span></h3>
          <button className="btn btn-outline btn-sm" onClick={() => setSections([...sections, emptySection()])}>+ 공종 추가</button>
        </div>
        <div className="card-body">
          {/* 금액 요약 3칸 카드 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div style={{ background: '#f5f5f5', border: '2px solid #111', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: '#000', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>&#128196; 소비자가 (고객용)</div>
              <div style={{ fontSize: 13 }}>공급가액: <strong>{fmt(conTotal)}</strong>원</div>
              {form.vat && <div style={{ fontSize: 13 }}>부가세: <strong>{fmt(Math.round(conTotal * 0.1))}</strong>원</div>}
              <div style={{ fontSize: 20, fontWeight: 700, color: '#000', marginTop: 4 }}>{fmt(form.vat ? conTotal + Math.round(conTotal * 0.1) : conTotal)}원 <span style={{ fontSize: 11, color: '#888', fontWeight: 400 }}>(VAT{form.vat ? '포함' : '별도'})</span></div>
            </div>
            <div style={{ background: '#f5f5f5', border: '2px solid #555', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: '#555', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>&#128176; 실행가 (내부 원가)</div>
              <div style={{ fontSize: 13 }}>공급가액: <strong>{fmt(exTotal)}</strong>원</div>
              {form.vat && <div style={{ fontSize: 13 }}>부가세: <strong>{fmt(Math.round(exTotal * 0.1))}</strong>원</div>}
              <div style={{ fontSize: 20, fontWeight: 700, color: '#555', marginTop: 4 }}>{fmt(form.vat ? exTotal + Math.round(exTotal * 0.1) : exTotal)}원</div>
            </div>
            <div style={{ background: '#f5f5f5', border: '2px solid #888', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: '#333', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>&#128200; 예상 마진</div>
              <div style={{ fontSize: 13 }}>마진 금액: <strong>{fmt(conTotal - exTotal)}</strong>원</div>
              <div style={{ fontSize: 13 }}>마진율: <strong>{exTotal > 0 ? Math.round((conTotal - exTotal) / exTotal * 100) : 0}</strong>%</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: conTotal - exTotal >= 0 ? '#333' : '#c00', marginTop: 4 }}>이익률 {conTotal > 0 ? Math.round((conTotal - exTotal) / conTotal * 100) : 0}%</div>
            </div>
          </div>
          {extraTotal > 0 && <div style={{ padding: '8px 16px', background: '#fffbf0', border: '1px solid #ffe58f', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>추가견적: <strong>{fmt(extraTotal)}원</strong> | 합산: <strong>{fmt(conTotal + extraTotal)}원</strong></div>}

          {/* 실행가 vs 견적가 비교 분석 */}
          {(() => {
            const exMat = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.exMat) || 0), 0), 0)
            const exLab = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.exLab) || 0), 0), 0)
            const exExp = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.exExp) || 0), 0), 0)
            const conMat = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.conMat) || 0), 0), 0)
            const conLab = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.conLab) || 0), 0), 0)
            const conExp = sections.reduce((s, sec) => s + sec.items.reduce((ss, it) => ss + Number(it.qty || 0) * (Number(it.conExp) || 0), 0), 0)
            const rate = (ex, con) => ex > 0 ? Math.round((con - ex) / ex * 100) : 0
            return (
              <div style={{ border: '1px solid #ddd', borderRadius: 10, overflow: 'hidden', marginBottom: 16 }}>
                <div style={{ padding: '10px 16px', background: '#fafafa', fontSize: 13, fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                  <span>실행가 vs 견적가 비교 분석</span>
                  <span style={{ color: '#2563eb', fontSize: 14 }}>+{fmt(conTotal - exTotal)}원</span>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead><tr style={{ background: '#333', color: '#fff' }}>
                    <th style={{ padding: 8, textAlign: 'left' }}>구분</th><th style={{ padding: 8, textAlign: 'right' }}>실행가</th><th style={{ padding: 8, textAlign: 'right' }}>견적가</th><th style={{ padding: 8, textAlign: 'right' }}>차이(마진)</th><th style={{ padding: 8, textAlign: 'center' }}>마진율</th>
                  </tr></thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #eee' }}><td style={{ padding: 8, fontWeight: 600 }}>재료비</td><td style={{ padding: 8, textAlign: 'right', color: '#555' }}>{fmt(exMat)}</td><td style={{ padding: 8, textAlign: 'right' }}>{fmt(conMat)}</td><td style={{ padding: 8, textAlign: 'right', fontWeight: 600 }}>{fmt(conMat - exMat)}</td><td style={{ padding: 8, textAlign: 'center' }}>{rate(exMat, conMat)}%</td></tr>
                    <tr style={{ borderBottom: '1px solid #eee' }}><td style={{ padding: 8, fontWeight: 600 }}>노무비</td><td style={{ padding: 8, textAlign: 'right', color: '#555' }}>{fmt(exLab)}</td><td style={{ padding: 8, textAlign: 'right' }}>{fmt(conLab)}</td><td style={{ padding: 8, textAlign: 'right', fontWeight: 600 }}>{fmt(conLab - exLab)}</td><td style={{ padding: 8, textAlign: 'center' }}>{rate(exLab, conLab)}%</td></tr>
                    <tr style={{ borderBottom: '1px solid #eee' }}><td style={{ padding: 8, fontWeight: 600 }}>경비</td><td style={{ padding: 8, textAlign: 'right', color: '#555' }}>{fmt(exExp)}</td><td style={{ padding: 8, textAlign: 'right' }}>{fmt(conExp)}</td><td style={{ padding: 8, textAlign: 'right', fontWeight: 600 }}>{fmt(conExp - exExp)}</td><td style={{ padding: 8, textAlign: 'center' }}>{rate(exExp, conExp)}%</td></tr>
                    <tr style={{ background: '#f5f5f5', borderTop: '2px solid #333' }}><td style={{ padding: 10, fontWeight: 700, fontSize: 13 }}>합계</td><td style={{ padding: 10, textAlign: 'right', fontWeight: 700, color: '#555', fontSize: 13 }}>{fmt(exTotal)}</td><td style={{ padding: 10, textAlign: 'right', fontWeight: 700, fontSize: 13 }}>{fmt(conTotal)}</td><td style={{ padding: 10, textAlign: 'right', fontWeight: 700, fontSize: 13 }}>{fmt(conTotal - exTotal)}</td><td style={{ padding: 10, textAlign: 'center', fontWeight: 700, fontSize: 13 }}>{rate(exTotal, conTotal)}%</td></tr>
                  </tbody>
                </table>
              </div>
            )
          })()}

          {sections.map((sec, si) => (
            <div key={si} className="doc-section">
              <div className="section-head">
                <select value={sec.workType} onChange={e => {
                  const newType = e.target.value
                  const m = Number(sec.margin || 0) / 100
                  const ns = [...sections]
                  // 공종 변경 시: 기존 단가 총합을 새 공종 비율로 재분배
                  ns[si] = { ...ns[si], workType: newType, items: ns[si].items.map(it => {
                    const exU = (Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)
                    const conU = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
                    if (exU === 0 && conU === 0) return it
                    const ex = splitUnit(exU, newType, it.name)
                    const result = { ...it, exMat: ex.mat, exLab: ex.lab, exExp: ex.exp }
                    if (autoMargin) {
                      result.conMat = Math.round(ex.mat * (1 + m))
                      result.conLab = Math.round(ex.lab * (1 + m))
                      result.conExp = Math.round(ex.exp * (1 + m))
                    } else if (conU > 0) {
                      const co = splitUnit(conU, newType, it.name)
                      result.conMat = co.mat; result.conLab = co.lab; result.conExp = co.exp
                    }
                    return result
                  }) }
                  setSections(ns)
                }}>
                  {WORK_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                <span style={{ fontSize: 11 }}>마진</span>
                <input type="number" value={sec.margin} style={{ width: 50 }} onChange={e => {
                  const raw = e.target.value
                  // 빈값이거나 음수면 sections 재계산 스킵 (사용자가 입력 중일 수 있음)
                  if (raw === '' || raw === '-') {
                    const ns = [...sections]; ns[si] = { ...ns[si], margin: '' }; setSections(ns); return
                  }
                  const newMargin = Number(raw)
                  if (isNaN(newMargin)) return
                  const m = newMargin / 100
                  const ns = [...sections]
                  ns[si] = { ...ns[si], margin: newMargin, items: autoMargin ? ns[si].items.map(it => ({
                    ...it,
                    conMat: Math.round((Number(it.exMat) || 0) * (1 + m)),
                    conLab: Math.round((Number(it.exLab) || 0) * (1 + m)),
                    conExp: Math.round((Number(it.exExp) || 0) * (1 + m))
                  })) : ns[si].items }
                  setSections(ns)
                }} />
                <span style={{ fontSize: 11 }}>%</span>
                <button className="btn btn-sm btn-outline" onClick={() => applyMargin(si)}>마진 적용</button>
                <button className="btn btn-sm btn-outline" onClick={() => setShowPreset({ ...showPreset, [si]: !showPreset[si] })}>자주쓰는 항목</button>
                {sections.length > 1 && <button className="btn btn-sm btn-danger" onClick={() => setSections(sections.filter((_, i) => i !== si))}>삭제</button>}
              </div>

              {showPreset[si] && (
                <div style={{ background: '#fff', border: '2px solid #e5e5e5', borderRadius: 14, padding: 16, marginBottom: 12 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead><tr style={{ background: 'var(--gray-100)', borderBottom: '2px solid var(--gray-300)' }}>
                      <th style={{ padding: '6px 4px', width: 30 }}></th><th style={{ padding: '6px 4px', textAlign: 'left' }}>품명</th><th style={{ padding: '6px 4px' }}>규격</th><th style={{ padding: '6px 4px' }}>단위</th><th style={{ padding: '6px 4px', textAlign: 'right' }}>재료비</th><th style={{ padding: '6px 4px', textAlign: 'right' }}>노무비</th><th style={{ padding: '6px 4px', textAlign: 'right' }}>합계</th>
                    </tr></thead>
                    <tbody>
                      {(PRESET_ITEMS[sec.workType] || PRESET_ITEMS['기타공사'] || []).map((it, pi) => (
                        <tr key={pi} style={{ borderBottom: '1px solid var(--gray-200)', cursor: 'pointer' }}>
                          <td style={{ padding: '5px 4px', textAlign: 'center' }}><button onClick={() => addPresetItem(si, it)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>&#10133;</button></td>
                          <td style={{ padding: '5px 4px', fontWeight: 600 }}>{it.name}</td>
                          <td style={{ padding: '5px 4px', color: 'var(--gray-500)', fontSize: 11 }}>{it.spec || ''}</td>
                          <td style={{ padding: '5px 4px', textAlign: 'center' }}>{it.unit}</td>
                          <td style={{ padding: '5px 4px', textAlign: 'right' }}>{fmt(it.exMat)}</td>
                          <td style={{ padding: '5px 4px', textAlign: 'right' }}>{fmt(it.exLab)}</td>
                          <td style={{ padding: '5px 4px', textAlign: 'right', fontWeight: 700 }}>{fmt((it.exMat || 0) + (it.exLab || 0) + (it.exExp || 0))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="item-table-wrap">
              {simpleMode ? (
                <table className="item-table item-table-simple">
                  <thead><tr>
                    <th>품명</th><th style={{ width: 120 }}>규격</th><th style={{ width: 60 }}>단위</th><th style={{ width: 70 }}>수량</th>
                    <th style={{ width: 110 }}>실행단가</th><th style={{ width: 110 }}>계약단가</th><th style={{ width: 110 }}>금액</th><th style={{ width: 40 }}></th>
                  </tr></thead>
                  <tbody>
                    {sec.items.map((it, ii) => {
                      const exUnit = (Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)
                      const conUnit = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
                      const amt = Number(it.qty || 0) * conUnit
                      // 간편모드 실행단가 입력 → 공종/품명 시세 비율로 재료·노무·경비 자동 분배
                      const handleEx = (v) => {
                        const { mat, lab, exp } = splitUnit(Number(v || 0), sec.workType, it.name)
                        const m = Number(sec.margin || 0) / 100
                        const ns = [...sections]
                        ns[si] = { ...ns[si], items: ns[si].items.map((x, j) => j !== ii ? x : ({
                          ...x, exMat: mat, exLab: lab, exExp: exp,
                          ...(autoMargin ? { conMat: Math.round(mat * (1 + m)), conLab: Math.round(lab * (1 + m)), conExp: Math.round(exp * (1 + m)) } : {})
                        })) }
                        setSections(ns)
                      }
                      // 간편모드 계약단가 입력 → 같은 비율로 자동 분배 (사용자 의도 반영)
                      const handleCon = (v) => {
                        const { mat, lab, exp } = splitUnit(Number(v || 0), sec.workType, it.name)
                        const ns = [...sections]
                        ns[si] = { ...ns[si], items: ns[si].items.map((x, j) => j === ii ? { ...x, conMat: mat, conLab: lab, conExp: exp } : x) }
                        setSections(ns)
                      }
                      const onKey = (e) => {
                        if (e.key === 'Enter' && ii === sec.items.length - 1) {
                          e.preventDefault()
                          const ns = [...sections]; ns[si] = { ...ns[si], items: [...ns[si].items, emptyRow()] }; setSections(ns)
                        }
                      }
                      // 품명 확정 시 현재 단가를 해당 품목 시세 비율로 재분배
                      const handleNameBlur = () => {
                        const curEx = (Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)
                        const curCon = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
                        if (curEx === 0 && curCon === 0) return
                        const m = Number(sec.margin || 0) / 100
                        const ex = splitUnit(curEx, sec.workType, it.name)
                        const ns = [...sections]
                        ns[si] = { ...ns[si], items: ns[si].items.map((x, j) => j !== ii ? x : ({
                          ...x,
                          exMat: ex.mat, exLab: ex.lab, exExp: ex.exp,
                          ...(autoMargin
                            ? { conMat: Math.round(ex.mat * (1 + m)), conLab: Math.round(ex.lab * (1 + m)), conExp: Math.round(ex.exp * (1 + m)) }
                            : (curCon > 0 ? (() => { const c = splitUnit(curCon, sec.workType, it.name); return { conMat: c.mat, conLab: c.lab, conExp: c.exp } })() : {}))
                        })) }
                        setSections(ns)
                      }
                      const [rM, rL, rE] = getRatio(sec.workType, it.name)
                      const hasEx = exUnit > 0
                      return (
                        <Fragment key={ii}>
                        <tr>
                          <td><input className="tbl-input" value={it.name} onChange={e => updateItem(si, ii, 'name', e.target.value)} onBlur={handleNameBlur} onKeyDown={onKey} /></td>
                          <td><input className="tbl-input" value={it.spec} onChange={e => updateItem(si, ii, 'spec', e.target.value)} /></td>
                          <td><input className="tbl-input" value={it.unit} onChange={e => updateItem(si, ii, 'unit', e.target.value)} /></td>
                          <td><input className="tbl-input tbl-input-num" type="number" value={it.qty} onChange={e => updateItem(si, ii, 'qty', Number(e.target.value))} /></td>
                          <td><input className="tbl-input tbl-input-num" type="number" value={exUnit} onChange={e => handleEx(Number(e.target.value))}
                            title={hasEx ? `자동 분배: 재료 ${fmt(it.exMat)} / 노무 ${fmt(it.exLab)} / 경비 ${fmt(it.exExp)}` : `시세 비율: 재료 ${Math.round(rM*100)}% / 노무 ${Math.round(rL*100)}% / 경비 ${Math.round(rE*100)}%`} /></td>
                          <td><input className="tbl-input tbl-input-num" type="number" value={conUnit} onChange={e => handleCon(Number(e.target.value))}
                            title={conUnit > 0 ? `자동 분배: 재료 ${fmt(it.conMat)} / 노무 ${fmt(it.conLab)} / 경비 ${fmt(it.conExp)}` : ''} /></td>
                          <td style={{ textAlign: 'right', fontWeight: 600, fontSize: 12 }}>{fmt(amt)}</td>
                          <td>{sec.items.length > 1 && <button onClick={() => { const ns = [...sections]; ns[si] = { ...ns[si], items: ns[si].items.filter((_, j) => j !== ii) }; setSections(ns) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)', fontSize: 16 }}>&times;</button>}</td>
                        </tr>
                        {hasEx && (
                          <tr className="ratio-preview-row">
                            <td colSpan={4} style={{ padding: '2px 6px 8px', fontSize: 10, color: '#888', borderBottom: '1px solid #eee' }}>
                              <span style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: 3, marginRight: 6 }}>시세 자동분배</span>
                              공종: {sec.workType} · 비율 {Math.round(rM*100)} : {Math.round(rL*100)} : {Math.round(rE*100)}
                            </td>
                            <td colSpan={4} style={{ padding: '2px 6px 8px', fontSize: 10, color: '#444', borderBottom: '1px solid #eee' }}>
                              실행 재료 <b>{fmt(it.exMat)}</b> · 노무 <b>{fmt(it.exLab)}</b> · 경비 <b>{fmt(it.exExp)}</b>
                              {conUnit > 0 && <> &nbsp;|&nbsp; 계약 재료 <b>{fmt(it.conMat)}</b> · 노무 <b>{fmt(it.conLab)}</b> · 경비 <b>{fmt(it.conExp)}</b></>}
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="item-table item-table-detail">
                  <thead><tr>
                    <th>품명</th><th>규격</th><th>단위</th><th>수량</th>
                    <th>실행재료</th><th>실행노무</th><th>실행경비</th>
                    <th>계약재료</th><th>계약노무</th><th>계약경비</th>
                    <th></th>
                  </tr></thead>
                  <tbody>
                    {sec.items.map((it, ii) => (
                      <tr key={ii}>
                        <td><input className="tbl-input" value={it.name} onChange={e => updateItem(si, ii, 'name', e.target.value)} /></td>
                        <td><input className="tbl-input" value={it.spec} onChange={e => updateItem(si, ii, 'spec', e.target.value)} /></td>
                        <td><input className="tbl-input" value={it.unit} onChange={e => updateItem(si, ii, 'unit', e.target.value)} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.qty} onChange={e => updateItem(si, ii, 'qty', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exMat} onChange={e => updateItem(si, ii, 'exMat', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exLab} onChange={e => updateItem(si, ii, 'exLab', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exExp} onChange={e => updateItem(si, ii, 'exExp', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.conMat} onChange={e => updateItem(si, ii, 'conMat', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.conLab} onChange={e => updateItem(si, ii, 'conLab', Number(e.target.value))} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.conExp} onChange={e => updateItem(si, ii, 'conExp', Number(e.target.value))} /></td>
                        <td>
                          {sec.items.length > 1 && <button onClick={() => { const ns = [...sections]; ns[si] = { ...ns[si], items: ns[si].items.filter((_, j) => j !== ii) }; setSections(ns) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)', fontSize: 16 }}>&times;</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => { const ns = [...sections]; ns[si] = { ...ns[si], items: [...ns[si].items, emptyRow()] }; setSections(ns) }}>+ 항목 추가</button>
                <div className="section-foot">
                  실행: {fmt(calcSectionTotal(sec, 'ex'))} | 계약: {fmt(calcSectionTotal(sec, 'con'))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 2.5: Extra Items (추가 견적) */}
      <div className="card">
        <div className="card-header">
          <h3 className="step-title"><span className="step-badge" style={{ background: '#555' }}>+</span> 추가 견적 (별도공사)</h3>
          <button className="btn btn-outline btn-sm" onClick={() => setExtraItems([...extraItems, { name: '', spec: '', qty: 1, unit: '식', exMat: 0, exLab: 0, exExp: 0, status: '별도' }])}>+ 항목 추가</button>
        </div>
        <div className="card-body">
          {extraItems.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20, fontSize: 14 }}>추가 견적 항목이 없습니다. 별도 공사가 있으면 추가하세요.</div>
          ) : (
            <>
              <table className="extra-tbl">
                <thead><tr><th>항목</th><th>규격</th><th>수량</th><th>단위</th><th>재료비</th><th>노무비</th><th>경비</th><th>합계</th><th>상태</th><th></th></tr></thead>
                <tbody>
                  {extraItems.map((it, i) => {
                    const total = Number(it.qty || 0) * ((Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0))
                    return (
                      <tr key={i}>
                        <td><input className="tbl-input" value={it.name} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], name: e.target.value }; setExtraItems(n) }} /></td>
                        <td><input className="tbl-input" value={it.spec || ''} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], spec: e.target.value }; setExtraItems(n) }} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.qty} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], qty: Number(e.target.value) }; setExtraItems(n) }} /></td>
                        <td><input className="tbl-input" value={it.unit} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], unit: e.target.value }; setExtraItems(n) }} style={{ width: 40 }} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exMat} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], exMat: Number(e.target.value) }; setExtraItems(n) }} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exLab} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], exLab: Number(e.target.value) }; setExtraItems(n) }} /></td>
                        <td><input className="tbl-input tbl-input-num" type="number" value={it.exExp || 0} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], exExp: Number(e.target.value) }; setExtraItems(n) }} /></td>
                        <td style={{ textAlign: 'right', fontWeight: 600, fontSize: 11 }}>{fmt(total)}</td>
                        <td>
                          <select value={it.status || '별도'} onChange={e => { const n = [...extraItems]; n[i] = { ...n[i], status: e.target.value }; setExtraItems(n) }} style={{ padding: '2px 4px', border: '1px solid var(--gray-300)', borderRadius: 4, fontSize: 11 }}>
                            <option>별도</option><option>확정</option><option>진행중</option><option>완료</option>
                          </select>
                        </td>
                        <td><button onClick={() => setExtraItems(extraItems.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)', fontSize: 16 }}>&times;</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <div style={{ textAlign: 'right', fontWeight: 700, fontSize: 14, marginTop: 8 }}>
                추가 견적 합계: {fmt(extraTotal)}원
              </div>
            </>
          )}
        </div>
      </div>

      {/* Step 3: Payment */}
      <div className="card">
        <div className="card-header"><h3 className="step-title"><span className="step-badge">3</span> 대금 지급 조건</h3></div>
        <div className="card-body">
          {/* Payment amounts display */}
          <div className="form-row-4" style={{ marginBottom: 16 }}>
            {['계약금', '착수금', '중도금', '잔금'].map((label, i) => {
              const pct = [form.pay1, form.pay2, form.pay3, form.pay4][i]
              const amt = Math.round(conTotal * pct / 100)
              return (
                <div key={i} style={{ border: '1px solid var(--gray-200)', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: 'var(--gray-500)', fontWeight: 600 }}>{label} ({pct}%)</div>
                  <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{fmt(amt)}원</div>
                </div>
              )
            })}
          </div>
          <div className="form-row-4">
            <div className="form-group"><label>계약금 (%)</label><input type="number" value={form.pay1} onChange={e => setForm({ ...form, pay1: Number(e.target.value) })} /></div>
            <div className="form-group"><label>착수금 (%)</label><input type="number" value={form.pay2} onChange={e => setForm({ ...form, pay2: Number(e.target.value) })} /></div>
            <div className="form-group"><label>중도금 (%)</label><input type="number" value={form.pay3} onChange={e => setForm({ ...form, pay3: Number(e.target.value) })} /></div>
            <div className="form-group"><label>잔금 (%)</label><input type="number" value={form.pay4} onChange={e => setForm({ ...form, pay4: Number(e.target.value) })} /></div>
          </div>
          <div className="form-row-4">
            <div className="form-group"><label>계약금 납부일</label><input type="date" value={form.pay1Date} onChange={e => setForm({ ...form, pay1Date: e.target.value })} /></div>
            <div className="form-group"><label>착수금 납부일</label><input type="date" value={form.pay2Date} onChange={e => setForm({ ...form, pay2Date: e.target.value })} /></div>
            <div className="form-group"><label>중도금 납부일</label><input type="date" value={form.pay3Date} onChange={e => setForm({ ...form, pay3Date: e.target.value })} /></div>
            <div className="form-group"><label>잔금 납부일</label><input type="date" value={form.pay4Date} onChange={e => setForm({ ...form, pay4Date: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label><input type="checkbox" checked={form.vat} onChange={e => setForm({ ...form, vat: e.target.checked })} style={{ marginRight: 8 }} />부가세 포함</label></div>
            <div className="form-group"><label>하자보수 기간</label><input value={form.warranty} onChange={e => setForm({ ...form, warranty: e.target.value })} placeholder="준공일로부터 1년" /></div>
          </div>
          <div className="form-group"><label>특약사항</label><textarea rows={3} value={form.special} onChange={e => setForm({ ...form, special: e.target.value })} placeholder="특약사항을 입력하세요..." /></div>
          <div className="form-group"><label>비고</label><textarea rows={2} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="추가 메모..." /></div>
        </div>
      </div>

      {/* Step 4: Contract Articles (고정 16조) */}
      <div className="card">
        <div className="card-header">
          <h3 className="step-title"><span className="step-badge">4</span> 계약서 조항 (고정 {CONTRACT_ARTICLES.length}조)</h3>
          <button className="btn btn-outline btn-sm" onClick={() => setShowArticles(!showArticles)}>{showArticles ? '조항 숨기기' : '조항 보기'}</button>
        </div>
        <div style={{ padding: '14px 20px', background: '#f9f9f9', fontSize: 13, color: '#555', borderBottom: '1px solid var(--gray-200)' }}>
          계약서에 포함되는 표준 {CONTRACT_ARTICLES.length}개 조항이 자동 적용됩니다. 공사개요, 금액, 납부조건, 하자보수, 특약사항은 위에서 입력한 정보로 자동 채워집니다.
        </div>
        {showArticles && (
          <div style={{ padding: 20, maxHeight: 400, overflowY: 'auto' }}>
            {CONTRACT_ARTICLES.map((art, i) => {
              const autoLabel = { amount: '금액 자동계산', payment: '납부조건 자동생성', warranty: '하자보수 자동입력', special: '특약 자동입력' }
              return (
                <div key={i} style={{ marginBottom: 14, padding: '12px 16px', background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: '#111' }}>제{i + 1}조 ({art.title})</span>
                    {art.auto && <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#111', color: '#fff' }}>{autoLabel[art.auto] || '자동'}</span>}
                  </div>
                  <div style={{ paddingLeft: 12, fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.8 }}>
                    {art.clauses.map((cl, j) => <div key={j}>{cl}</div>)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Save Button */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 20, marginBottom: 40 }}>
        <button className="btn btn-primary" onClick={save} style={{ padding: '16px 48px', fontSize: 16 }}>&#128190; 문서 저장</button>
      </div>

      {/* 📱 모바일 하단 sticky 합계 + 액션 바 */}
      <div className="doc-mobile-bottombar" style={{ display: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: '#aaa', textTransform: 'uppercase' }}>견적가</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmt(conTotal)}원</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>실행 {fmt(exTotal)} · 마진 {marginPct}%</div>
          </div>
          <button className="btn btn-primary" onClick={save} style={{ background: '#fff', color: '#111', minHeight: 48, padding: '10px 18px' }}>저장</button>
          <button className="btn btn-primary" onClick={() => setShowPrintSheet(true)} style={{ minHeight: 48, padding: '10px 14px' }}>🖨 출력</button>
        </div>
      </div>

      {/* 모바일 출력 시트 (바텀 시트) */}
      {showPrintSheet && (
        <div onClick={() => setShowPrintSheet(false)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200,
          display: 'flex', alignItems: 'flex-end'
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#fff', borderRadius: '16px 16px 0 0', padding: '20px 16px env(safe-area-inset-bottom, 20px)',
            width: '100%', boxShadow: '0 -8px 24px rgba(0,0,0,0.15)'
          }}>
            <div style={{ width: 40, height: 4, background: '#ddd', borderRadius: 2, margin: '0 auto 14px' }}></div>
            <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 16 }}>출력 종류 선택</div>
            <button onClick={() => { printEstimate(); setShowPrintSheet(false) }}
              style={{ width: '100%', padding: '14px', background: '#111', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, marginBottom: 8, cursor: 'pointer' }}>
              📄 견적서 (고객 제출용 1페이지)
            </button>
            <button onClick={() => { printDetailed(); setShowPrintSheet(false) }}
              style={{ width: '100%', padding: '14px', background: '#fff', color: '#111', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 15, fontWeight: 600, marginBottom: 8, cursor: 'pointer' }}>
              📋 상세 견적서 (공정별 재료/노무/경비)
            </button>
            <button onClick={() => { printContract(); setShowPrintSheet(false) }}
              style={{ width: '100%', padding: '14px', background: '#fff', color: '#111', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 15, fontWeight: 600, marginBottom: 8, cursor: 'pointer' }}>
              📜 공사 계약서 (16조 자동)
            </button>
            <button onClick={() => setShowPrintSheet(false)}
              style={{ width: '100%', padding: '12px', background: 'transparent', color: '#666', border: 'none', fontSize: 14, cursor: 'pointer' }}>
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
