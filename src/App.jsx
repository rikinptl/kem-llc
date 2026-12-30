import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import RouteMetadata from './components/RouteMetadata'
import Home from './pages/Home'
import Solutions from './pages/Solutions'
import InfrastructurePage from './pages/Infrastructure'
import CaseStudies from './pages/CaseStudies'
import CaseStudyDetail from './pages/CaseStudyDetail'
import Contact from './pages/Contact'
import NotFound from './pages/NotFound'

const Services = lazy(() => import('./pages/Services'))
const AuthBoundary = lazy(() => import('./components/AuthBoundary'))
const Login = lazy(() => import('./pages/Login'))
const PortalRoute = lazy(() => import('./pages/PortalRoute'))
const Portal = lazy(() => import('./pages/Portal'))
const PortalAdmin = lazy(() => import('./pages/PortalAdmin'))
const PortalInvite = lazy(() => import('./pages/PortalInvite'))

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white pt-28">
      <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-muted">Loading</p>
    </div>
  )
}

function AuthRoute({ children }) {
  return (
    <Suspense fallback={<PageFallback />}>
      <AuthBoundary>{children}</AuthBoundary>
    </Suspense>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <AuthRoute>
            <Login />
          </AuthRoute>
        }
      />
      <Route path="/owner" element={<Navigate to="/portal" replace />} />
      <Route path="/sales" element={<Navigate to="/portal" replace />} />
      <Route path="/portal/owner" element={<Navigate to="/portal" replace />} />
      <Route path="/portal/sales" element={<Navigate to="/portal" replace />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="solutions" element={<Solutions />} />
        <Route path="infrastructure" element={<InfrastructurePage />} />
        <Route
          path="services"
          element={
            <Suspense fallback={<PageFallback />}>
              <Services />
            </Suspense>
          }
        />
        <Route path="case-studies" element={<CaseStudies />} />
        <Route path="case-studies/:slug" element={<CaseStudyDetail />} />
        <Route path="contact" element={<Contact />} />
        <Route
          path="portal"
          element={
            <AuthRoute>
              <PortalRoute>
                <Portal />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/admin"
          element={
            <AuthRoute>
              <PortalRoute>
                <PortalAdmin />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/admin/clients"
          element={
            <AuthRoute>
              <PortalRoute>
                <PortalAdmin />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/admin/clients/:clientId"
          element={
            <AuthRoute>
              <PortalRoute>
                <PortalAdmin />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/admin/projects"
          element={
            <AuthRoute>
              <PortalRoute>
                <PortalAdmin />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/admin/invites"
          element={
            <AuthRoute>
              <PortalRoute>
                <PortalAdmin />
              </PortalRoute>
            </AuthRoute>
          }
        />
        <Route
          path="portal/invite/:inviteId"
          element={
            <AuthRoute>
              <PortalInvite />
            </AuthRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <RouteMetadata />
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
