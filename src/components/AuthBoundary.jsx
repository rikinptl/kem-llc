import React from 'react'
import { AuthProvider } from '../context/AuthContext'

export default function AuthBoundary({ children }) {
  return <AuthProvider>{children}</AuthProvider>
}
