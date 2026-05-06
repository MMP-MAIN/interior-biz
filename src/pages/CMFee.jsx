import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { CM_ARTICLES, FEE_PAYMENT_MODELS } from '../constants/cmContract'
import { printCMDoc } from '../utils/print'

const today = () => new Date().toISOString().split('T')[0]
const fmt = (n) => Number(n || 0).toLocaleString('ko-KR')

const initialStages = (modelKey = 'standard') => {
  return FEE_PAYMENT_MODELS[modelKey].stages.map(s => ({ ...s, date: '' }))
}

export default function CMFee() {
  const navigate = useNavigate()
  const { get, set, uid, getSettings, addActivity } = useData()
  const { showToast } = useToast()

  const clients = get('clients') || []
  const docs = get('cmContracts') || []

  const [selectedId, setSelectedId] = useState('')
  const [model, setModel] = useState('standard')
  const [form, setForm] = useState({
    clientId: '',
    clientName: '', clientPhone: '', clientAddress: '',
    workName: '', workLocation: '', area: '',
    date: today(), startDate: '', endDate: '',
    fee: 5000000,
    stages: initialStages('standard'),
    expectedActual: '',
    special: '',
  })

  const selected = docs.find(d => d.id === selectedId)
  useEffect(() => {
    if (selected) {
      setForm(prev => ({ ...prev, ...selected }))
    }
  }, [selectedId])

  const pickClient = (cid) => {
    const c = clients.find(x => x.id === cid)
    if (c) setForm({ ...form, clientId: cid, clientName: c.name || '', clientPhone: c.phone || '', clientAddress: c.address || '' })
    else setForm({ ...form, clientId: '' })
  }

  const applyModel = (key) => {
    setModel(key)
    setForm({ ...form, stages: initialStages(key) })
  }

  const updateStage = (i, field, value) => {
    const ns = form.stages.map((s, idx) => idx === i ? { ...s, [field]: value } : s)
    setForm({ ...form, stages: ns })
  }

  const totalPct = form.stages.reduce((s, x) => s + (Number(x.pct) || 0), 0)
  const fee = Number(form.fee || 0)
  const vat = Math.round(fee * 0.1)

  const save = () => {
    if (!form.clientName.trim()) { showToast('고객명을 입력하세요', 'error'); return }
    if (!form.workName.trim()) { showToast('공사명을 입력하세요', 'error'); return }
    if (totalPct !== 100) { showToast(`결제 비율 합계가 100%여야 합니다 (현재 ${totalPct}%)`, 'error'); return }
    const data = { ...form, id: selectedId || uid(), updatedAt: new Date().toISOString() }
    const list = selectedId ? docs.map(d => d.id === selectedId ? data : d) : [data, ...docs]
    set('cmContracts', list)
    setSelectedId(data.id)
    addActivity(`CM for Fee 계약 "${form.workName}" ${selectedId ? '수정' : '저장'}`)
    showToast('저장 완료', 'success')
  }

  const newDoc = () => {
    setSelectedId('')
    setModel('standard')
    setForm({
      clientId: '', clientName: '', clientPhone: '', clientAddress: '',
      workName: '', workLocation: '', area: '',
      date: today(), startDate: '', endDate: '',
      fee: 5000000, stages: initialStages('standard'),
      expectedActual: '', special: '',
    })
  }

  const deleteDoc = () => {
    if (!selectedId) return
    if (!confirm('이 계약서를 삭제할까요?')) return
    set('cmContracts', docs.filter(d => d.id !== selectedId))
    newDoc()
    showToast('삭제됨')
  }

  const printDoc = () => {
    const settings = getSettings() || {}
    const client = { name: form.clientName, phone: form.clientPhone, address: form.clientAddress }
    printCMDoc(form, settings, client)
  }

  return (
    <div className="doc-edit-wrap">
      <div className="page-header">
        <h2>📜 CM for Fee 감리 계약</h2>
        <div className="btn-group doc-print-bar">
          <button className="btn btn-primary" onClick={printDoc}>🖨 계약서 출력</button>
          <button className="btn btn-outline" onClick={save}>💾 저장</button>
          <button className="btn btn-outline" onClick={newDoc}>+ 새 계약</button>
          {selectedId && <button className="btn btn-danger" onClick={deleteDoc}>삭제</button>}
        </div>
      </div>

      <div style={{ padding: '14px 18px', marginBottom: 16, border: '1.5px dashed #111', borderRadius: 10, background: '#fafafa' }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>CM for Fee = 감리수수료 정액제 계약</div>
        <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>
          ✓ <strong>실비(자재·시공·외주)는 갑(고객)이 시공사·자재상에게 직접 결제</strong> — 위코는 청구·수금 안 함<br />
          ✓ <strong>위코는 감리수수료(Fee)만 받음</strong> — 디자인·시공사 매칭·공정 관리·현장 감리·자재 자문<br />
          ✓ <strong>하자보수 2개월</strong> — 감리 범위 한정 (시공 부실은 시공사 책임)<br />
          ✓ <strong>책임 한정</strong>: 을의 책임은 감리수수료를 한도로 함
        </div>
      </div>

      {/* 모바일 상단 요약 */}
      <div className="doc-mobile-summary" style={{ display: 'none' }}>
        <div style={{ background: '#111', color: '#fff', padding: '14px 16px', borderRadius: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>
            {form.workName || '공사명을 입력하세요'} {form.area && `· ${form.area}`}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.85 }}>감리수수료 (VAT 별도)</span>
            <span style={{ fontSize: 22, fontWeight: 800 }}>{fmt(fee)}원</span>
          </div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>VAT 포함 {fmt(fee + vat)}원 · 실비 별도 (고객 직접 결제)</div>
        </div>
      </div>

      {/* 저장된 계약서 */}
      {docs.length > 0 && (
        <div style={{ marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: 13, fontWeight: 600 }}>저장된 계약:</label>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)}
            style={{ padding: '6px 10px', border: '1px solid #d4d4d4', borderRadius: 6, fontSize: 13, minWidth: 200 }}>
            <option value="">-- 새 계약 --</option>
            {docs.map(d => <option key={d.id} value={d.id}>{d.workName} ({d.date})</option>)}
          </select>
        </div>
      )}

      {/* 1. 고객 (갑) */}
      <div className="card">
        <div className="card-header"><h3>1. 발주자 정보 (갑)</h3></div>
        <div className="card-body">
          {clients.length > 0 && (
            <div className="form-group">
              <label>기존 고객 선택</label>
              <select value={form.clientId} onChange={e => pickClient(e.target.value)}>
                <option value="">-- 직접 입력 --</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone && '(' + c.phone + ')'}</option>)}
              </select>
            </div>
          )}
          <div className="form-row">
            <div className="form-group"><label>발주자 (갑) *</label><input value={form.clientName} onChange={e => setForm({ ...form, clientName: e.target.value })} placeholder="홍길동" /></div>
            <div className="form-group"><label>연락처</label><input value={form.clientPhone} onChange={e => setForm({ ...form, clientPhone: e.target.value })} placeholder="010-1234-5678" /></div>
          </div>
          <div className="form-group"><label>주소</label><input value={form.clientAddress} onChange={e => setForm({ ...form, clientAddress: e.target.value })} /></div>
        </div>
      </div>

      {/* 2. 공사 정보 */}
      <div className="card">
        <div className="card-header"><h3>2. 공사 정보</h3></div>
        <div className="card-body">
          <div className="form-group"><label>공사 명칭 *</label><input value={form.workName} onChange={e => setForm({ ...form, workName: e.target.value })} placeholder="○○아파트 101동 1201호 인테리어" /></div>
          <div className="form-group"><label>현장 주소</label><input value={form.workLocation} onChange={e => setForm({ ...form, workLocation: e.target.value })} /></div>
          <div className="form-row-3">
            <div className="form-group"><label>면적</label><input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} placeholder="33평" /></div>
            <div className="form-group"><label>착공일</label><input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></div>
            <div className="form-group"><label>준공예정일</label><input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <div className="form-group"><label>계약일</label><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
        </div>
      </div>

      {/* 3. 감리수수료 */}
      <div className="card">
        <div className="card-header"><h3>3. 감리수수료 (Fee)</h3>
          <span style={{ fontSize: 11, color: '#888' }}>실비 별도</span>
        </div>
        <div className="card-body">
          <div style={{ marginBottom: 16, padding: 14, background: '#111', color: '#fff', borderRadius: 8 }}>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>총 감리수수료 (공급가액)</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <input type="number" value={form.fee} onChange={e => setForm({ ...form, fee: Number(e.target.value) })}
                step={100000}
                style={{ flex: 1, minWidth: 140, padding: '12px 14px', border: 'none', borderRadius: 6, fontSize: 18, fontWeight: 700, color: '#111', textAlign: 'right' }} />
              <span style={{ fontSize: 14 }}>원</span>
            </div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 6 }}>VAT 10%: {fmt(vat)}원 · VAT 포함 합계: <strong>{fmt(fee + vat)}원</strong></div>
          </div>

          {/* 결제 방식 선택 */}
          <label style={{ fontWeight: 600, fontSize: 13, marginBottom: 6, display: 'block' }}>결제 방식</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {Object.entries(FEE_PAYMENT_MODELS).map(([k, v]) => (
              <button key={k} type="button" onClick={() => applyModel(k)}
                style={{ padding: '8px 14px', borderRadius: 6, border: '1.5px solid ' + (model === k ? '#111' : '#d4d4d4'), background: model === k ? '#111' : '#fff', color: model === k ? '#fff' : '#333', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                {v.label}
              </button>
            ))}
          </div>

          {/* 단계별 결제 */}
          <label style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'block' }}>단계별 분할 ({form.stages.length}단계)</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {form.stages.map((s, i) => (
              <div key={i} style={{ padding: 12, border: '1px solid #e5e5e5', borderRadius: 8 }}>
                <input value={s.label || ''} onChange={e => updateStage(i, 'label', e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 13, fontWeight: 600, marginBottom: 6 }} placeholder="단계명" />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, color: '#111', fontWeight: 700 }}>{fmt(Math.round(fee * (s.pct || 0) / 100))}원</span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="number" value={s.pct || 0} onChange={e => updateStage(i, 'pct', Number(e.target.value))}
                      style={{ width: 60, padding: '6px 8px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 13, textAlign: 'right' }} />
                    <span style={{ fontSize: 12 }}>%</span>
                  </div>
                </div>
                <input type="date" value={s.date || ''} onChange={e => updateStage(i, 'date', e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', border: '1px solid #d4d4d4', borderRadius: 4, fontSize: 12, boxSizing: 'border-box', marginBottom: 4 }} />
                <div style={{ fontSize: 10, color: '#888' }}>{s.when || '입금 예정 안내'}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: totalPct === 100 ? '#666' : '#c00' }}>
            비율 합계: <strong>{totalPct}%</strong> (100%가 되도록)
          </div>
        </div>
      </div>

      {/* 4. 실비 안내 */}
      <div className="card">
        <div className="card-header"><h3>4. 실비 (참고 — 고객 직접 결제)</h3></div>
        <div className="card-body">
          <div style={{ padding: 12, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 6, fontSize: 12, color: '#444', lineHeight: 1.7, marginBottom: 10 }}>
            ⚠ 자재비·시공비·외주비·운반·폐기물 등 모든 실비는 <strong>갑(고객)이 시공사·자재상에 직접 결제</strong>합니다. 위코는 청구·수금 대행하지 않으며, 아래는 예산 가이드 목적의 참고사항입니다.
          </div>
          <div className="form-group">
            <label>예상 실비 범위 (선택, 출력에는 포함되지 않음)</label>
            <textarea rows={2} value={form.expectedActual} onChange={e => setForm({ ...form, expectedActual: e.target.value })}
              placeholder="예: 33평 올수리 자재+시공 합계 약 5,500만원 ~ 7,000만원 예상" />
          </div>
        </div>
      </div>

      {/* 5. 특약 */}
      <div className="card">
        <div className="card-header"><h3>5. 특약사항 (선택)</h3></div>
        <div className="card-body">
          <textarea rows={3} value={form.special} onChange={e => setForm({ ...form, special: e.target.value })}
            placeholder="한 줄에 한 항목씩. 출력 시 자동으로 번호가 매겨집니다." />
        </div>
      </div>

      {/* 표준 조항 미리보기 */}
      <div className="card">
        <div className="card-header"><h3>📋 표준 조항 ({CM_ARTICLES.length}개)</h3>
          <span style={{ fontSize: 11, color: '#888' }}>출력 시 자동 포함</span>
        </div>
        <div className="card-body" style={{ maxHeight: 320, overflowY: 'auto' }}>
          {CM_ARTICLES.map((art, i) => (
            <div key={i} style={{ marginBottom: 10, padding: '8px 12px', background: '#fafafa', borderRadius: 6 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#111' }}>제{i + 1}조 ({art.title})</div>
              <div style={{ paddingLeft: 8, fontSize: 12, color: '#555', lineHeight: 1.7, marginTop: 4 }}>
                {art.clauses.map((c, j) => <div key={j}>{c}</div>)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 모바일 하단 sticky */}
      <div className="doc-mobile-bottombar" style={{ display: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: '#aaa', textTransform: 'uppercase' }}>감리수수료</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmt(fee)}원</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>VAT포함 {fmt(fee + vat)} · 하자 2개월</div>
          </div>
          <button className="btn btn-primary" onClick={save} style={{ background: '#fff', color: '#111', minHeight: 48, padding: '10px 18px' }}>저장</button>
          <button className="btn btn-primary" onClick={printDoc} style={{ minHeight: 48, padding: '10px 14px' }}>🖨 출력</button>
        </div>
      </div>
    </div>
  )
}
