import React, { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navigation from './Navigation'
import Footer from './Footer'
import Preloader from './Preloader'
import PremiumCursor from './premium/PremiumCursor'
import FilmGrain from './premium/FilmGrain'
import StructuredData from './StructuredData'
import { ORGANIZATION_JSON_LD } from '../lib/structuredData'
import { installOutboundTracking } from '../lib/analytics'
import Lenis from 'lenis'

const Layout = () => {
  const lenisRef = useRef(null)
  const location = useLocation()

  useEffect(() => installOutboundTracking(), [])

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 1,
      gestureOrientation: 'vertical',
      smoothWheel: true,
    })
    lenisRef.current = lenis

    function raf(time) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)

    return () => {
      lenis.destroy()
    }
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const lenis = lenisRef.current
      const hashTarget = location.hash ? document.querySelector(location.hash) : null
      if (hashTarget) {
        if (lenis) {
          lenis.scrollTo(hashTarget, { immediate: true, offset: -96 })
        } else {
          hashTarget.scrollIntoView()
        }
        return
      }
      if (lenis) {
        lenis.scrollTo(0, { immediate: true })
      } else {
        window.scrollTo(0, 0)
      }
    })
    return () => cancelAnimationFrame(id)
  }, [location.pathname, location.hash])

  return (
    <div className="min-h-screen bg-white text-slate-900 landing-page premium-shell">
      <StructuredData id="kem-organization-jsonld" data={ORGANIZATION_JSON_LD} />
      <FilmGrain />
      <PremiumCursor />
      <Preloader>
        <Navigation />
        <main className="min-h-screen">
          <Outlet />
        </main>
        <Footer />
      </Preloader>
    </div>
  )
}

export default Layout
