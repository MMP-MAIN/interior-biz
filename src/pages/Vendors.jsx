import { useState } from 'react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'
import { CATALOG, CATALOG_CATEGORIES } from '../constants/catalog'

export default function Vendors() {
  const { get, set, uid, addActivity } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('vendors')
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState('vendor')
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState(null)
  const [catCat, setCatCat] = useState('all')
  const [catSearch, setCatSearch] = useState('')

  const vendors = get('vendors')
  const materials = get('materials')

  const openVendorModal = (id) => {
    setModalType('vendor')
    if (id) { const v = vendors.find(x => x.id === id); if (v) { setForm(v); setEditId(id) } }
    else { setForm({ name: '', field: '', contact: '', phone: '', email: '', rating: 3, memo: '' }); setEditId(null) }
    setShowModal(true)
  }

  const openMaterialModal = (id) => {
    setModalType('material')
    if (id) { const m = materials.find(x => x.id === id); if (m) { setForm(m); setEditId(id) } }
    else { setForm({ name: '', category: '', price: '', unit: '', vendorId: '', memo: '' }); setEditId(null) }
    setShowModal(true)
  }

  const save = () => {
    if (modalType === 'vendor') {
      if (!form.name) { alert('업체명을 입력하세요.'); return }
      const all = [...vendors]
      const data = { id: editId || uid(), ...form }
      if (editId) { const i = all.findIndex(v => v.id === editId); if (i >= 0) all[i] = data }
      else all.unshift(data)
      set('vendors', all)
      addActivity(`업체 "${form.name}" ${editId ? '수정' : '등록'}`)
    } else {
      if (!form.name) { alert('자재명을 입력하세요.'); return }
      const all = [...materials]
      const data = { id: editId || uid(), ...form, price: Number(form.price || 0) }
      if (editId) { const i = all.findIndex(m => m.id === editId); if (i >= 0) all[i] = data }
      else all.unshift(data)
      set('materials', all)
      addActivity(`자재 "${form.name}" ${editId ? '수정' : '등록'}`)
    }
    setShowModal(false)
    showToast('저장 완료')
  }

  return (
    <div>
      <div className="page-header">
        <h2>업체·자재 관리</h2>
        <div className="btn-group">
          {tab === 'vendors' && <button className="btn btn-primary" onClick={() => openVendorModal()}>+ 업체 등록</button>}
          {tab === 'materials' && <button className="btn btn-primary" onClick={() => openMaterialModal()}>+ 자재 등록</button>}
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'vendors' ? ' active' : ''}`} onClick={() => setTab('vendors')}>🏢 업체 관리</button>
        <button className={`tab-btn${tab === 'materials' ? ' active' : ''}`} onClick={() => setTab('materials')}>📦 내 자재</button>
        <button className={`tab-btn${tab === 'catalog' ? ' active' : ''}`} onClick={() => setTab('catalog')}>📋 자재 카탈로그</button>
      </div>

      {tab === 'vendors' && (
        <div className="card"><div className="card-body">
          <table>
            <thead><tr><th>업체명</th><th>분야</th><th>담당자</th><th>연락처</th><th>평점</th><th>관리</th></tr></thead>
            <tbody>
              {vendors.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>등록된 업체가 없습니다.</td></tr>
              ) : vendors.map(v => (
                <tr key={v.id}>
                  <td><strong>{v.name}</strong></td>
                  <td>{v.field || '-'}</td>
                  <td>{v.contact || '-'}</td>
                  <td>{v.phone || '-'}</td>
                  <td>{'★'.repeat(Number(v.rating || 0))}{'☆'.repeat(5 - Number(v.rating || 0))}</td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => openVendorModal(v.id)}>수정</button>
                    <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => { if (confirm('삭제?')) set('vendors', vendors.filter(x => x.id !== v.id)) }}>삭제</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}

      {tab === 'materials' && (
        <div className="card"><div className="card-body">
          <table>
            <thead><tr><th>자재명</th><th>카테고리</th><th>단가</th><th>단위</th><th>업체</th><th>관리</th></tr></thead>
            <tbody>
              {materials.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>등록된 자재가 없습니다. <br /><span style={{ fontSize: 12 }}>업계 표준 자재는 옆 탭 "📋 자재 카탈로그"에서 확인하세요.</span></td></tr>
              ) : materials.map(m => (
                <tr key={m.id}>
                  <td><strong>{m.name}</strong></td>
                  <td>{m.category || '-'}</td>
                  <td style={{ textAlign: 'right' }}>{Number(m.price || 0).toLocaleString()}원</td>
                  <td>{m.unit || '-'}</td>
                  <td>{(vendors.find(v => v.id === m.vendorId) || {}).name || '-'}</td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => openMaterialModal(m.id)}>수정</button>
                    <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => { if (confirm('삭제?')) set('materials', materials.filter(x => x.id !== m.id)) }}>삭제</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}

      {tab === 'catalog' && (() => {
        const filtered = CATALOG.filter(item => {
          if (catCat !== 'all' && item.cat !== catCat) return false
          if (catSearch) {
            const q = catSearch.toLowerCase()
            return (item.brand + ' ' + item.product + ' ' + item.spec + ' ' + (item.note || '')).toLowerCase().includes(q)
          }
          return true
        })
        return (
          <>
            <div style={{ padding: '12px 16px', marginBottom: 12, background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 13, color: '#444', lineHeight: 1.7 }}>
              💡 인테리어 업계에서 자주 사용하는 <strong>{CATALOG.length}+ 자재</strong>의 브랜드·모델·공급가·소비자가입니다.<br />
              · 📋 <strong>복사</strong>: 견적서 작성 시 규격 필드에 붙여넣기<br />
              · ➕ <strong>내 자재로 등록</strong>: 거래처 별로 단가 조정해 "내 자재" 탭에 저장 (자주 쓸 때 편리)
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {CATALOG_CATEGORIES.map(c => (
                <button key={c.key} onClick={() => setCatCat(c.key)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #d4d4d4', background: catCat === c.key ? '#111' : '#fff', color: catCat === c.key ? '#fff' : '#333', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 12 }}>
              <input type="text" placeholder="브랜드·제품명·규격 검색 (예: LX, 강마루, 600x600)..." value={catSearch} onChange={e => setCatSearch(e.target.value)}
                style={{ width: 360, maxWidth: '100%', padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div className="card">
              <div className="card-header">
                <h3>자재 카탈로그 · {filtered.length}건 / 전체 {CATALOG.length}</h3>
                <span style={{ fontSize: 11, color: '#888' }}>한국 인테리어 업계 표준</span>
              </div>
              <div className="card-body" style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 70 }}>분류</th>
                      <th style={{ width: 110 }}>브랜드</th>
                      <th>제품명</th>
                      <th>규격</th>
                      <th style={{ width: 50, textAlign: 'center' }}>단위</th>
                      <th style={{ width: 90, textAlign: 'right' }}>공급가</th>
                      <th style={{ width: 90, textAlign: 'right' }}>소비자가</th>
                      <th style={{ width: 70, textAlign: 'right' }}>마진</th>
                      <th style={{ width: 130 }}>관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={9} style={{ textAlign: 'center', padding: 30, color: '#888' }}>검색 결과 없음</td></tr>
                    ) : filtered.map((item, i) => {
                      const margin = item.consumer > 0 && item.supply > 0 ? Math.round((item.consumer - item.supply) / item.supply * 100) : 0
                      const copyText = `${item.brand} ${item.product} ${item.spec}`
                      const importToMaterials = () => {
                        const all = [...materials]
                        all.unshift({
                          id: uid(),
                          name: `${item.brand} ${item.product}`,
                          category: item.cat,
                          spec: item.spec,
                          price: item.consumer,
                          supplyPrice: item.supply,
                          unit: item.unit,
                          vendorId: '',
                          memo: item.note || '',
                        })
                        set('materials', all)
                        addActivity(`자재 카탈로그에서 "${item.brand} ${item.product}" 가져옴`)
                        showToast('내 자재로 추가됨', 'success')
                      }
                      return (
                        <tr key={i}>
                          <td style={{ fontSize: 11, color: '#666' }}>{item.cat}</td>
                          <td style={{ fontWeight: 600, fontSize: 12 }}>{item.brand}</td>
                          <td><strong>{item.product}</strong>{item.note && <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>{item.note}</div>}</td>
                          <td style={{ fontSize: 11, color: '#555' }}>{item.spec}</td>
                          <td style={{ fontSize: 12, textAlign: 'center' }}>{item.unit}</td>
                          <td style={{ textAlign: 'right', fontSize: 12, color: '#555' }}>{Number(item.supply).toLocaleString()}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{Number(item.consumer).toLocaleString()}</td>
                          <td style={{ textAlign: 'right', fontSize: 11, color: '#666' }}>+{margin}%</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button onClick={() => {
                              if (navigator.clipboard) {
                                navigator.clipboard.writeText(copyText)
                                showToast(`복사: ${item.brand} ${item.product}`, 'success')
                              }
                            }} className="btn btn-outline btn-sm" style={{ padding: '3px 8px', fontSize: 11 }}>📋</button>
                            <button onClick={importToMaterials}
                              className="btn btn-outline btn-sm" style={{ padding: '3px 8px', fontSize: 11, marginLeft: 4 }} title="내 자재 탭에 추가">➕</button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      })()}

      <Modal show={showModal} onClose={() => setShowModal(false)} title={modalType === 'vendor' ? (editId ? '업체 수정' : '업체 등록') : (editId ? '자재 수정' : '자재 등록')}
        footer={<><button className="btn btn-outline" onClick={() => setShowModal(false)}>취소</button><button className="btn btn-primary" onClick={save}>저장</button></>}>
        {modalType === 'vendor' ? (
          <>
            <div className="form-row">
              <div className="form-group"><label>업체명 *</label><input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label>분야</label><input value={form.field || ''} onChange={e => setForm({ ...form, field: e.target.value })} placeholder="목공, 전기, 타일..." /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>담당자</label><input value={form.contact || ''} onChange={e => setForm({ ...form, contact: e.target.value })} /></div>
              <div className="form-group"><label>연락처</label><input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>이메일</label><input value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label>평점</label>
                <select value={form.rating || 3} onChange={e => setForm({ ...form, rating: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map(r => <option key={r} value={r}>{r}점</option>)}
                </select>
              </div>
            </div>
            <div className="form-group"><label>메모</label><textarea rows={2} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
          </>
        ) : (
          <>
            <div className="form-row">
              <div className="form-group"><label>자재명 *</label><input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label>카테고리</label><input value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>단가</label><input type="number" value={form.price || ''} onChange={e => setForm({ ...form, price: e.target.value })} /></div>
              <div className="form-group"><label>단위</label><input value={form.unit || ''} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="개, m², 식..." /></div>
            </div>
            <div className="form-group"><label>업체</label>
              <select value={form.vendorId || ''} onChange={e => setForm({ ...form, vendorId: e.target.value })}>
                <option value="">-- 선택 --</option>
                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label>메모</label><textarea rows={2} value={form.memo || ''} onChange={e => setForm({ ...form, memo: e.target.value })} /></div>
          </>
        )}
      </Modal>
    </div>
  )
}
