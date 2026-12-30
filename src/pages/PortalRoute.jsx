import React from 'react'
import ProtectedRoute from '../components/ProtectedRoute'
import Portal from './Portal'

export default function PortalRoute({ children }) {
  return <ProtectedRoute>{children || <Portal />}</ProtectedRoute>
}
