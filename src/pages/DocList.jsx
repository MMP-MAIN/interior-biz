import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'

export default function DocList() {
  const { get, set, fmt } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const documents = get('documents')
  const clients = get('clients')
  const projects = get('projects')

  const getClient = (cid) => clients.find(c => c.id === cid) || {}
  const getProject = (pid) => projects.find(p => p.id === pid) || {}

  const deleteDoc = (id) => {
    if (!confirm('이 문서를 삭제하시겠습니까?')) return
    set('documents', documents.filter(d => d.id !== id))
    showToast('문서 삭제 완료')
  }

  return (
    <div>
      <div className="page-header">
        <h2>문서 목록</h2>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>+ 새 문서 작성</button>
      </div>

      <div className="card">
        <div className="card-body">
          <table>
            <thead>
              <tr><th>문서번호</th><th>공사명</th><th>고객</th><th>프로젝트</th><th>소비자가</th><th>실행가</th><th>마진</th><th>작성일</th><th>관리</th></tr>
            </thead>
            <tbody>
              {documents.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>작성된 문서가 없습니다.</td></tr>
              ) : documents.map(d => {
                const margin = (d.conTotal || 0) - (d.exTotal || 0)
                return (
                  <tr key={d.id}>
                    <td><strong>{d.number}</strong></td>
                    <td>{d.workName || '-'}</td>
                    <td>{getClient(d.clientId).name || '-'}</td>
                    <td>{getProject(d.projectId).name || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(d.conTotal)}원</td>
                    <td style={{ textAlign: 'right' }}>{fmt(d.exTotal)}원</td>
                    <td style={{ textAlign: 'right' }}><span className={`margin-box ${margin >= 0 ? 'positive' : 'negative'}`}>{fmt(margin)}원</span></td>
                    <td>{d.date || '-'}</td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/documents/${d.id}`)}>수정</button>
                      <button className="btn btn-outline btn-sm" style={{ marginLeft: 4 }} onClick={() => navigate(`/expenses/${d.id}`)}>수입/지출</button>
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
