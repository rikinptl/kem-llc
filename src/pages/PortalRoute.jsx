import React from 'react'
import ProtectedRoute from '../components/ProtectedRoute'
import Portal from './Portal'

export default function PortalRoute() {
  return (
    <ProtectedRoute>
      <Portal />
    </ProtectedRoute>
  )
}
