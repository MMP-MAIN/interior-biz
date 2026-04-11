import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export default function Pending() {
  const { user, loading, approved, pending, logout } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: 18, color: '#737373' }}>
        로딩 중...
      </div>
    )
  }

  if (!user) return <Navigate to="/login" />
  if (approved) return <Navigate to="/" />

  return (
    <div className="login-overlay" style={{ display: 'flex' }}>
      <div className="login-box">
        <div style={{ fontSize: 48, marginBottom: 16 }}>&#9200;</div>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>승인 대기 중</h2>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: '#737373', marginTop: 12, marginBottom: 8 }}>
          <strong>{user.displayName || user.email}</strong>님,<br />
          관리자의 승인을 기다리고 있습니다.
        </p>
        <p style={{ fontSize: 13, color: '#a3a3a3', marginBottom: 24 }}>
          관리자가 승인하면 자동으로 접속됩니다.<br />
          이 페이지를 새로고침해서 확인해보세요.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button
            className="btn btn-outline"
            onClick={() => window.location.reload()}
            style={{ padding: '12px 24px', fontSize: 14 }}
          >
            &#128260; 새로고침
          </button>
          <button
            className="btn btn-outline"
            onClick={logout}
            style={{ padding: '12px 24px', fontSize: 14 }}
          >
            로그아웃
          </button>
        </div>
      </div>
    </div>
  )
}
