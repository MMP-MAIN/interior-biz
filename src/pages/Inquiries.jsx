import { useState, useEffect } from 'react'
import { ref, onValue, update, remove } from 'firebase/database'
import { rtdb } from '../firebase'
import { useToast } from '../contexts/ToastContext'

const TYPE_BADGE = {
  '아파트 · 주거': 'badge-blue',
  '상가 · 매장': 'badge-purple',
  '사무실': 'badge-green',
  '부분 공사 (욕실·주방 등)': 'badge-orange',
  '기타': 'badge-gray'
}

export default function Inquiries() {
  const { showToast } = useToast()
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const r = ref(rtdb, 'inquiries')
    const unsub = onValue(r, (snap) => {
      const val = snap.val() || {}
      const list = Object.entries(val)
        .map(([id, v]) => ({ id, ...v }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setInquiries(list)
      setLoading(false)
    }, () => setLoading(false))
    return () => unsub()
  }, [])

  const setStatus = async (id, status) => {
    try {
      await update(ref(rtdb, `inquiries/${id}`), { status })
      showToast(status === 'done' ? '처리완료로 변경했습니다' : '신규로 되돌렸습니다')
    } catch { showToast('변경 실패: 권한을 확인하세요') }
  }

  const removeInquiry = async (id) => {
    if (!confirm('이 문의를 삭제할까요? 복구할 수 없습니다.')) return
    try {
      await remove(ref(rtdb, `inquiries/${id}`))
      if (selected?.id === id) setSelected(null)
      showToast('삭제했습니다')
    } catch { showToast('삭제 실패: 권한을 확인하세요') }
  }

  const newCount = inquiries.filter(q => q.status !== 'done').length
  const shown = inquiries.filter(q =>
    filter === 'all' ? true : filter === 'new' ? q.status !== 'done' : q.status === 'done'
  )

  const fmtDate = (iso) => iso
    ? new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-'

  return (
    <div>
      <div className="page-header">
        <h2>고객 문의</h2>
        <span className="badge badge-blue">신규 {newCount}건</span>
      </div>

      <div className="tabs">
        <button className={`tab-btn${filter === 'all' ? ' active' : ''}`} onClick={() => setFilter('all')}>전체 ({inquiries.length})</button>
        <button className={`tab-btn${filter === 'new' ? ' active' : ''}`} onClick={() => setFilter('new')}>신규 ({newCount})</button>
        <button className={`tab-btn${filter === 'done' ? ' active' : ''}`} onClick={() => setFilter('done')}>처리완료 ({inquiries.length - newCount})</button>
      </div>

      <div className="card"><div className="card-body">
        <table>
          <thead><tr><th>접수일시</th><th>이름</th><th>연락처</th><th>유형</th><th>평수</th><th>예산</th><th>상태</th><th>관리</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>불러오는 중…</td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>
                {inquiries.length === 0 ? '홈페이지에서 접수된 문의가 아직 없습니다.' : '해당 상태의 문의가 없습니다.'}
              </td></tr>
            ) : shown.map(q => (
              <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(q)}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(q.createdAt)}</td>
                <td><strong>{q.name}</strong></td>
                <td><a href={`tel:${q.phone}`} onClick={e => e.stopPropagation()} style={{ textDecoration: 'underline' }}>{q.phone}</a></td>
                <td><span className={`badge ${TYPE_BADGE[q.type] || 'badge-gray'}`}>{q.type || '-'}</span></td>
                <td>{q.size || '-'}</td>
                <td>{q.budget || '-'}</td>
                <td>
                  {q.status === 'done'
                    ? <span className="badge badge-gray">처리완료</span>
                    : <span className="badge badge-blue">신규</span>}
                </td>
                <td onClick={e => e.stopPropagation()}>
                  <div className="btn-group">
                    {q.status === 'done'
                      ? <button className="btn btn-outline btn-sm" onClick={() => setStatus(q.id, 'new')}>복원</button>
                      : <button className="btn btn-primary btn-sm" onClick={() => setStatus(q.id, 'done')}>완료</button>}
                    <button className="btn btn-outline btn-sm" onClick={() => removeInquiry(q.id)}>삭제</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>

      {selected && (
        <div className="modal-overlay show" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>문의 상세</h3>
              <button className="modal-close" onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>이름</label><div>{selected.name}</div></div>
                <div className="form-group"><label>연락처</label><div><a href={`tel:${selected.phone}`} style={{ textDecoration: 'underline' }}>{selected.phone}</a></div></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>공사 유형</label><div>{selected.type || '-'}</div></div>
                <div className="form-group"><label>평수</label><div>{selected.size || '-'}</div></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>예산</label><div>{selected.budget || '-'}</div></div>
                <div className="form-group"><label>희망 시기</label><div>{selected.timing || '-'}</div></div>
              </div>
              <div className="form-group">
                <label>문의 내용</label>
                <div style={{ whiteSpace: 'pre-wrap', background: 'var(--gray-50)', borderRadius: 10, padding: 14, minHeight: 60 }}>
                  {selected.message || '(내용 없음)'}
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>접수: {fmtDate(selected.createdAt)} · 출처: {selected.source || '홈페이지'}</div>
            </div>
            <div className="modal-footer">
              {selected.status === 'done'
                ? <button className="btn btn-outline" onClick={() => { setStatus(selected.id, 'new'); setSelected(null) }}>신규로 복원</button>
                : <button className="btn btn-primary" onClick={() => { setStatus(selected.id, 'done'); setSelected(null) }}>처리완료</button>}
              <button className="btn btn-outline" onClick={() => setSelected(null)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
