import { useState, useEffect } from 'react'
import { useData } from '../contexts/DataContext'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

export default function Settings() {
  const { getSettings, saveSettings, get, set } = useData()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [form, setForm] = useState({})

  useEffect(() => {
    setForm(getSettings())
  }, [getSettings])

  const save = () => {
    saveSettings(form)
    showToast('설정 저장 완료')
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

  return (
    <div>
      <div className="page-header"><h2>설정</h2></div>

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
                <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>Firebase 실시간 동기화 활성</div>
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
