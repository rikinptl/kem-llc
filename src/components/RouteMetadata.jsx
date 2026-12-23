import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { applyRouteMeta } from '../lib/routeMeta'

export default function RouteMetadata() {
  const { pathname } = useLocation()

  useEffect(() => {
    applyRouteMeta(pathname)
  }, [pathname])

  return null
}
