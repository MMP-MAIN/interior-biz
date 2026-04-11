import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export default function Login() {
  const { user, loading, loginWithGoogle } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: 18, color: '#737373' }}>
        로딩 중...
      </div>
    )
  }

  if (user) return <Navigate to="/" />

  return (
    <div className="login-overlay" style={{ display: 'flex' }}>
      <div className="login-box">
        <div style={{ fontSize: 48, marginBottom: 16 }}>&#127968;</div>
        <h2 style={{ fontSize: 24, fontWeight: 700 }}>인테리어 사업 관리</h2>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: '#737373', marginBottom: 24, marginTop: 16 }}>
          팀원들과 데이터를 실시간으로 공유합니다.<br />
          Google 계정으로 간편하게 로그인하세요.
        </p>
        <button
          className="btn btn-primary"
          onClick={loginWithGoogle}
          style={{ padding: '16px 40px', fontSize: 17, borderRadius: 14, boxShadow: '0 4px 12px rgba(0,0,0,.2)' }}
        >
          &#128100; Google 로그인
        </button>
      </div>
    </div>
  )
}
