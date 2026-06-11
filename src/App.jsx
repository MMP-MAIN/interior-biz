import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'

// 진입 즉시 필요 (로그인 흐름)
import Login from './pages/Login'
import Pending from './pages/Pending'
import Dashboard from './pages/Dashboard'

// 나머지는 지연 로딩 (필요 시 다운로드)
const Projects = lazy(() => import('./pages/Projects'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Documents = lazy(() => import('./pages/Documents'))
const DocList = lazy(() => import('./pages/DocList'))
const Expenses = lazy(() => import('./pages/Expenses'))
const Schedule = lazy(() => import('./pages/Schedule'))
const Finance = lazy(() => import('./pages/Finance'))
const Vendors = lazy(() => import('./pages/Vendors'))
const Manual = lazy(() => import('./pages/Manual'))
const Pricing = lazy(() => import('./pages/Pricing'))
const ConstructionSchedule = lazy(() => import('./pages/ConstructionSchedule'))
const QuickStart = lazy(() => import('./pages/QuickStart'))
const CMFee = lazy(() => import('./pages/CMFee'))
const Settings = lazy(() => import('./pages/Settings'))
const Inquiries = lazy(() => import('./pages/Inquiries'))

const PageFallback = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: 14, color: '#737373' }}>
    페이지 불러오는 중…
  </div>
)
const wrap = (Component) => (
  <Suspense fallback={<PageFallback />}>
    <Component />
  </Suspense>
)

function ProtectedRoute({ children }) {
  const { user, loading, approved, pending } = useAuth()
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: 18, color: '#737373' }}>
        로딩 중...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" />
  if (pending || !approved) return <Navigate to="/pending" />
  return children
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/pending" element={<Pending />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="projects" element={wrap(Projects)} />
        <Route path="projects/:id" element={wrap(ProjectDetail)} />
        <Route path="documents" element={wrap(Documents)} />
        <Route path="documents/:id" element={wrap(Documents)} />
        <Route path="doc-list" element={wrap(DocList)} />
        <Route path="expenses" element={wrap(Expenses)} />
        <Route path="expenses/:docId" element={wrap(Expenses)} />
        <Route path="schedule" element={wrap(Schedule)} />
        <Route path="finance" element={<AdminRoute>{wrap(Finance)}</AdminRoute>} />
        <Route path="vendors" element={wrap(Vendors)} />
        <Route path="manual" element={wrap(Manual)} />
        <Route path="pricing" element={wrap(Pricing)} />
        <Route path="construction-schedule" element={wrap(ConstructionSchedule)} />
        <Route path="start" element={wrap(QuickStart)} />
        <Route path="cm-fee" element={wrap(CMFee)} />
        <Route path="inquiries" element={wrap(Inquiries)} />
        <Route path="settings" element={wrap(Settings)} />
      </Route>
    </Routes>
  )
}
