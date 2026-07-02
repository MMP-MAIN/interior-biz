import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'

const NAV_ITEMS = [
  { label: '자주 쓰는', items: [
    { to: '/start', icon: '\u{1F680}', text: '시작하기' },
    { to: '/schedule', icon: '\u{1F4C5}', text: '일정' },
    { to: '/construction-schedule', icon: '\u{1F4CA}', text: '공정 스케줄' },
    { to: '/expenses', icon: '\u{1F4B5}', text: '수입/지출' },
    { to: '/finance', icon: '\u{1F4B0}', text: '재무', adminOnly: true }
  ]},
  { label: '운영', items: [
    { to: '/', icon: '\u{1F3E0}', text: '대시보드' },
    { to: '/projects', icon: '\u{1F4C2}', text: '프로젝트·고객' },
    { to: '/inquiries', icon: '\u{1F4E8}', text: '고객 문의' },
    { to: '/documents', icon: '\u{270F}', text: '견적 작성' },
    { to: '/cm-fee', icon: '\u{1F4DC}', text: 'CM 감리 계약' },
    { to: '/doc-list', icon: '\u{1F4C4}', text: '문서 보관함' },
    { to: '/vendors', icon: '\u{1F527}', text: '업체·자재' }
  ]},
  { label: '도구', items: [
    { to: '/pricing', icon: '\u{1F4D1}', text: '평당 시세' },
    { to: '/manual', icon: '\u{1F4D6}', text: '가이드' },
    { to: '/settings', icon: '\u2699', text: '설정' }
  ]}
]

export default function Sidebar({ open, onClose }) {
  const { user, logout, isAdmin } = useAuth()
  const { modifiedInfo } = useData()
  const location = useLocation()

  // Find most recent modification across all collections
  const lastMod = Object.values(modifiedInfo || {}).sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0]

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-header">
        <h1>INTERIOR BIZ</h1>
        <p>인테리어 사업 관리</p>
      </div>

      {user && (
        <div className="user-bar" style={{ display: 'flex' }}>
          <div className="avatar">{(user.displayName || 'U')[0].toUpperCase()}</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 500 }}>{user.displayName || user.email || '사용자'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="online-dot on"></span>
              <span style={{ color: 'var(--gray-400)' }}>{isAdmin ? '관리자' : '멤버'}</span>
            </div>
          </div>
          <button
            onClick={logout}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer', fontSize: 11 }}
          >
            로그아웃
          </button>
        </div>
      )}

      <nav className="nav-section">
        {NAV_ITEMS.map(section => (
          <div key={section.label}>
            <label>{section.label}</label>
            {section.items
              .filter(item => !item.adminOnly || isAdmin)
              .map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  onClick={onClose}
                >
                  <span className="icon">{item.icon}</span> {item.text}
                </NavLink>
              ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div id="save-indicator" className="save-indicator" style={{ marginBottom: 8, justifyContent: 'center' }}>
          <div className="dot"></div> 실시간 클라우드 저장
        </div>
        {lastMod && (
          <div style={{ fontSize: 11, color: 'var(--gray-500)', textAlign: 'center', lineHeight: 1.4 }}>
            마지막 수정: <strong style={{ color: 'var(--gray-300)' }}>{lastMod.by}</strong><br />
            {lastMod.at ? new Date(lastMod.at).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
          </div>
        )}
      </div>
    </aside>
  )
}
