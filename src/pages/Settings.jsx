import { useState, useEffect } from 'react'
import { useData } from '../contexts/DataContext'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

export default function Settings() {
  const { getSettings, saveSettings, get, set } = useData()
  const { user, isAdmin, getMembers, approveMember, rejectMember, removeMember, setMemberRole } = useAuth()
  const { showToast } = useToast()
  const [form, setForm] = useState({})
  const [members, setMembers] = useState([])
  const [loadingMembers, setLoadingMembers] = useState(false)

  useEffect(() => {
    setForm(getSettings())
  }, [getSettings])

  useEffect(() => {
    if (isAdmin) loadMembers()
  }, [isAdmin])

  const loadMembers = async () => {
    setLoadingMembers(true)
    try {
      const list = await getMembers()
      setMembers(list)
    } catch (e) {
      console.error(e)
    }
    setLoadingMembers(false)
  }

  const save = () => {
    saveSettings(form)
    showToast('설정 저장 완료')
  }

  const handleApprove = async (uid) => {
    await approveMember(uid)
    showToast('승인 완료')
    loadMembers()
  }

  const handleReject = async (uid) => {
    if (!confirm('이 사용자의 가입 요청을 거절하시겠습니까?')) return
    await rejectMember(uid)
    showToast('거절 완료')
    loadMembers()
  }

  const handleBlock = async (uid) => {
    if (!confirm('이 사용자의 접근을 차단하시겠습니까?')) return
    await removeMember(uid)
    showToast('차단 완료')
    loadMembers()
  }

  const handleRoleChange = async (uid, role) => {
    await setMemberRole(uid, role)
    showToast('권한 변경 완료')
    loadMembers()
  }

  const exportData = () => {
    const allData = {
      clients: get('clients'), projects: get('projects'), documents: get('documents'),
      schedules: get('schedules'), finances: get('finances'), vendors: get('vendors'),
      materials: get('materials'), activities: get('activities'), docExpenses: get('docExpenses'),
      consultLogs: get('consultLogs'), conceptBoards: get('conceptBoards'),
      settings: getSettings(), _savedAt: new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `인테리어_데이터_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('데이터 내보내기 완료')
  }

  const importData = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        const keys = ['clients', 'projects', 'documents', 'schedules', 'finances', 'vendors', 'materials', 'activities', 'docExpenses', 'consultLogs', 'conceptBoards']
        keys.forEach(k => { if (data[k]) set(k, data[k]) })
        if (data.settings) saveSettings(data.settings)
        showToast('데이터 불러오기 완료')
      } catch (err) {
        alert('파일 읽기 실패: ' + err.message)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const pendingMembers = members.filter(m => m.status === 'pending')
  const approvedMembers = members.filter(m => m.status === 'approved')
  const blockedMembers = members.filter(m => m.status === 'blocked')

  const statusBadge = (status) => {
    if (status === 'approved') return <span className="badge badge-green">승인됨</span>
    if (status === 'pending') return <span className="badge badge-orange">대기중</span>
    if (status === 'blocked') return <span className="badge badge-red">차단됨</span>
    return <span className="badge badge-gray">{status}</span>
  }

  return (
    <div>
      <div className="page-header"><h2>설정</h2></div>

      {/* Member Management - Admin Only */}
      {isAdmin && (
        <div className="card">
          <div className="card-header">
            <h3>&#128101; 멤버 관리</h3>
            <button className="btn btn-outline btn-sm" onClick={loadMembers}>&#128260; 새로고침</button>
          </div>
          <div className="card-body">
            {/* Pending Approvals */}
            {pendingMembers.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  &#9200; 승인 대기 ({pendingMembers.length}명)
                  <span style={{ background: '#fee', color: '#c00', padding: '2px 10px', borderRadius: 12, fontSize: 12 }}>새 요청</span>
                </h4>
                {pendingMembers.map(m => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, background: '#fffbeb', border: '2px solid #fbbf24', borderRadius: 12, marginBottom: 8 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#111', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16 }}>
                      {(m.displayName || 'U')[0].toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>{m.displayName || '이름 없음'}</div>
                      <div style={{ fontSize: 13, color: '#737373' }}>{m.email}</div>
                      <div style={{ fontSize: 11, color: '#a3a3a3' }}>가입 요청: {m.joinedAt ? new Date(m.joinedAt).toLocaleDateString('ko-KR') : '-'}</div>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleApprove(m.id)}>&#10003; 승인</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleReject(m.id)}>&#10007; 거절</button>
                  </div>
                ))}
              </div>
            )}

            {/* Approved Members */}
            <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>&#9989; 승인된 멤버 ({approvedMembers.length}명)</h4>
            {loadingMembers ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#a3a3a3' }}>로딩 중...</div>
            ) : approvedMembers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#a3a3a3' }}>승인된 멤버가 없습니다.</div>
            ) : (
              <table>
                <thead><tr><th>이름</th><th>이메일</th><th>권한</th><th>마지막 접속</th><th>관리</th></tr></thead>
                <tbody>
                  {approvedMembers.map(m => (
                    <tr key={m.id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#111', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                          {(m.displayName || 'U')[0].toUpperCase()}
                        </div>
                        <strong>{m.displayName || '이름 없음'}</strong>
                      </td>
                      <td>{m.email}</td>
                      <td>
                        <select value={m.role || 'member'} onChange={e => handleRoleChange(m.id, e.target.value)}
                          style={{ padding: '4px 8px', border: '1px solid var(--gray-300)', borderRadius: 6, fontSize: 13 }}
                          disabled={m.id === user?.uid}
                        >
                          <option value="admin">관리자</option>
                          <option value="member">멤버</option>
                        </select>
                      </td>
                      <td style={{ fontSize: 12, color: '#737373' }}>
                        {m.lastLogin ? new Date(m.lastLogin).toLocaleDateString('ko-KR') : '-'}
                      </td>
                      <td>
                        {m.id !== user?.uid && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleBlock(m.id)}>차단</button>
                        )}
                        {m.id === user?.uid && <span style={{ fontSize: 12, color: '#a3a3a3' }}>나</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Blocked Members */}
            {blockedMembers.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#737373' }}>&#128683; 차단된 사용자 ({blockedMembers.length}명)</h4>
                {blockedMembers.map(m => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#f5f5f5', borderRadius: 8, marginBottom: 6 }}>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600 }}>{m.displayName || '이름 없음'}</span>
                      <span style={{ fontSize: 13, color: '#737373', marginLeft: 8 }}>{m.email}</span>
                    </div>
                    <button className="btn btn-outline btn-sm" onClick={() => handleApprove(m.id)}>차단 해제</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleReject(m.id)}>삭제</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><h3>&#9881; 회사 정보</h3></div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group"><label>회사명</label><input value={form.company || ''} onChange={e => setForm({ ...form, company: e.target.value })} /></div>
            <div className="form-group"><label>대표자</label><input value={form.ceo || ''} onChange={e => setForm({ ...form, ceo: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>사업자번호</label><input value={form.biznum || ''} onChange={e => setForm({ ...form, biznum: e.target.value })} /></div>
            <div className="form-group"><label>연락처</label><input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>주소</label><input value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
            <div className="form-group"><label>이메일</label><input value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div className="form-group"><label>계좌정보</label><input value={form.bank || ''} onChange={e => setForm({ ...form, bank: e.target.value })} placeholder="은행명 계좌번호 예금주" /></div>
          <button className="btn btn-primary" onClick={save}>설정 저장</button>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>&#128100; 계정 정보</h3></div>
        <div className="card-body">
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, background: 'var(--gray-50)', borderRadius: 12 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#111', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700 }}>
                {(user.displayName || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{user.displayName || '사용자'}</div>
                <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>{user.email}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>
                  {isAdmin ? '&#128081; 관리자' : '멤버'} | Firebase 실시간 동기화 활성
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>&#128190; 데이터 관리</h3></div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-outline" onClick={exportData}>&#128190; JSON 내보내기</button>
            <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
              &#128194; JSON 불러오기
              <input type="file" accept=".json" onChange={importData} style={{ display: 'none' }} />
            </label>
          </div>
          <div className="help-text" style={{ marginTop: 8 }}>데이터는 Firebase에 자동 저장됩니다. JSON 내보내기/불러오기는 백업용입니다.</div>
        </div>
      </div>
    </div>
  )
}
