import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Pending from './pages/Pending'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Documents from './pages/Documents'
import DocList from './pages/DocList'
import Expenses from './pages/Expenses'
import Schedule from './pages/Schedule'
import Finance from './pages/Finance'
import Vendors from './pages/Vendors'
import Manual from './pages/Manual'
import Pricing from './pages/Pricing'
import ConstructionSchedule from './pages/ConstructionSchedule'
import QuickStart from './pages/QuickStart'
import CMFee from './pages/CMFee'
import Settings from './pages/Settings'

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
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="documents" element={<Documents />} />
        <Route path="documents/:id" element={<Documents />} />
        <Route path="doc-list" element={<DocList />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="expenses/:docId" element={<Expenses />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="finance" element={<AdminRoute><Finance /></AdminRoute>} />
        <Route path="vendors" element={<Vendors />} />
        <Route path="manual" element={<Manual />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="construction-schedule" element={<ConstructionSchedule />} />
        <Route path="start" element={<QuickStart />} />
        <Route path="cm-fee" element={<CMFee />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
