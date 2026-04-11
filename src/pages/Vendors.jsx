import { useState } from 'react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/Modal'

export default function Vendors() {
  const { get, set, uid, addActivity } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('vendors')
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState('vendor')
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState(null)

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
        <h2>업체/자재 관리</h2>
        <div className="btn-group">
          <button className="btn btn-primary" onClick={() => tab === 'vendors' ? openVendorModal() : openMaterialModal()}>+ {tab === 'vendors' ? '업체' : '자재'} 등록</button>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'vendors' ? ' active' : ''}`} onClick={() => setTab('vendors')}>업체 관리</button>
        <button className={`tab-btn${tab === 'materials' ? ' active' : ''}`} onClick={() => setTab('materials')}>자재 관리</button>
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
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>등록된 자재가 없습니다.</td></tr>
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
