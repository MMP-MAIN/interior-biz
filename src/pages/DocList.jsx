import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { printEstimateDoc, printDetailedDoc, printContractDoc } from '../utils/print'

export default function DocList() {
  const { get, set, fmt, getSettings } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [filterYear, setFilterYear] = useState('')
  const [filterMonth, setFilterMonth] = useState('')

  const documents = get('documents')
  const clients = get('clients')
  const projects = get('projects')

  const getClient = (cid) => clients.find(c => c.id === cid) || {}
  const getProject = (pid) => projects.find(p => p.id === pid) || {}

  // Year options from documents
  const years = [...new Set(documents.map(d => (d.date || '').substring(0, 4)).filter(y => y))].sort().reverse()

  // Filter documents
  const filtered = documents.filter(d => {
    const dt = d.date || ''
    if (filterYear && !dt.startsWith(filterYear)) return false
    if (filterMonth && dt.substring(5, 7) !== filterMonth) return false
    return true
  })

  const deleteDoc = (id) => {
    if (!confirm('이 문서를 삭제하시겠습니까?\n관련 입금·지출 추적 기록도 함께 삭제됩니다.')) return
    const dx = get('docExpenses') || []
    const di = get('docIncomes') || []
    set('documents', documents.filter(d => d.id !== id))
    set('docExpenses', dx.filter(x => x.docId !== id))
    set('docIncomes', di.filter(x => x.docId !== id))
    showToast('문서·입출금 기록 삭제 완료')
  }

  // 기존 문서를 복사해 새 문서 작성 화면으로 이동
  const copyDoc = (id) => {
    const d = documents.find(x => x.id === id)
    if (!d) return
    const newNum = `EST-${new Date().getFullYear()}-${String(documents.length + 1).padStart(3, '0')}`
    const newDoc = {
      ...d,
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      number: newNum,
      date: new Date().toISOString().split('T')[0]
    }
    set('documents', [newDoc, ...documents])
    showToast('복사 완료 — 새 문서로 이동합니다')
    navigate(`/documents/${newDoc.id}`)
  }

  // Print helpers - uses shared print utility
  const openPrint = (docId, type) => {
    const d = documents.find(x => x.id === docId)
    if (!d) return
    const s = getSettings() || {}
    const client = getClient(d.clientId)
    if (type === 'estimate') printEstimateDoc(d, s, client)
    else if (type === 'detailed') printDetailedDoc(d, s, client)
    else if (type === 'contract') printContractDoc(d, s, client)
  }

  return (
    <div>
      <div className="page-header">
        <h2>문서 보관함</h2>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>+ 새 견적서 작성</button>
      </div>
      {documents.length === 0 && (
        <div style={{ padding: '20px 24px', marginBottom: 16, border: '1.5px dashed #111', borderRadius: 10, background: '#fafafa', textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>아직 작성한 견적서가 없습니다</div>
          <div style={{ fontSize: 13, color: '#555', marginBottom: 14 }}>여기는 작성한 견적서·계약서가 모이는 공간이에요. 첫 견적서를 작성해보세요.</div>
          <button className="btn btn-primary" onClick={() => navigate('/documents')}>+ 첫 견적서 작성하기</button>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }}>
          <option value="">전체 년도</option>
          {years.map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
        <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }}>
          <option value="">전체 월</option>
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => <option key={m} value={m}>{Number(m)}월</option>)}
        </select>
        {(filterYear || filterMonth) && <button className="btn btn-outline btn-sm" onClick={() => { setFilterYear(''); setFilterMonth('') }}>초기화</button>}
        <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>{filtered.length}건{(filterYear || filterMonth) ? ' (필터 적용)' : ''}</span>
      </div>

      <div className="card">
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr><th>문서번호</th><th>공사명</th><th>고객</th><th>소비자가</th><th>실행가</th><th>마진</th><th>작성일</th><th>문서출력</th><th>관리</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>작성된 문서가 없습니다.</td></tr>
              ) : filtered.map(d => {
                const margin = (d.conTotal || 0) - (d.exTotal || 0)
                return (
                  <tr key={d.id}>
                    <td><strong>{d.number}</strong></td>
                    <td>{d.workName || '-'}</td>
                    <td>{getClient(d.clientId).name || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(d.conTotal)}원</td>
                    <td style={{ textAlign: 'right' }}>{fmt(d.exTotal)}원</td>
                    <td style={{ textAlign: 'right' }}><span className={`margin-box ${margin >= 0 ? 'positive' : 'negative'}`}>{fmt(margin)}원</span></td>
                    <td>{d.date || '-'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => openPrint(d.id, 'estimate')}>견적서</button>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px', marginLeft: 2 }} onClick={() => openPrint(d.id, 'detailed')}>상세</button>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px', marginLeft: 2 }} onClick={() => openPrint(d.id, 'contract')}>계약서</button>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/documents/${d.id}`)}>수정</button>
                      <button className="btn btn-outline btn-sm" style={{ marginLeft: 4 }} onClick={() => copyDoc(d.id)} title="이 문서를 복사해 새 견적서로">복사</button>
                      <button className="btn btn-outline btn-sm" style={{ marginLeft: 4 }} onClick={() => navigate(`/expenses/${d.id}`)}>지출</button>
                      <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteDoc(d.id)}>삭제</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
