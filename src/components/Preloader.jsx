import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import KemLogo from './KemLogo'

const SESSION_KEY = 'kem_intro_seen'
const ENTER_MS = 380
const HOLD_MS = 320
const ZOOM_MS = 650
const FALLBACK_MS = 2200
const ZOOM_EASE = [0.22, 1, 0.36, 1]
const ENTER_EASE = [0.42, 0, 1, 1]
const HOLD_EASE = [0.25, 0.1, 0.25, 1]
const BACKDROP = '#FAF9F6'

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function hasSeenIntro() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    // Private mode or blocked storage should never trap the visitor.
  }
}

function shouldPlayIntro() {
  if (typeof window === 'undefined') return false
  if (prefersReducedMotion()) return false
  if (hasSeenIntro()) return false
  return true
}

function lockScroll() {
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
}

function unlockScroll() {
  document.documentElement.style.overflow = ''
  document.body.style.overflow = ''
}

function clearWrapperMotion(node) {
  if (!node) return
  node.style.transform = ''
  node.style.transition = ''
  node.style.willChange = ''
  node.style.removeProperty('transform')
  node.style.removeProperty('transition')
  node.style.removeProperty('will-change')
}

const Preloader = ({ children }) => {
  const playIntroRef = useRef(null)
  if (playIntroRef.current === null) {
    playIntroRef.current = shouldPlayIntro()
  }
  const playIntro = playIntroRef.current

  const wrapperRef = useRef(null)
  const finishedRef = useRef(false)
  const [phase, setPhase] = useState(playIntro ? 'enter' : 'done')
  const [overlayMounted, setOverlayMounted] = useState(playIntro)

  useEffect(() => {
    if (!playIntro) {
      markIntroSeen()
      return undefined
    }

    const wrapper = wrapperRef.current
    if (wrapper) {
      wrapper.style.willChange = 'transform'
      wrapper.style.transform = 'scale(0.95)'
    }
    lockScroll()

    const finish = () => {
      if (finishedRef.current) return
      finishedRef.current = true
      unlockScroll()
      clearWrapperMotion(wrapperRef.current)
      markIntroSeen()
      setPhase('done')
      setOverlayMounted(false)
    }

    const holdTimer = window.setTimeout(() => {
      setPhase('hold')
    }, ENTER_MS)

    const zoomTimer = window.setTimeout(() => {
      setPhase('zoom')
      unlockScroll()
      const site = wrapperRef.current
      if (site) {
        site.style.willChange = 'transform'
        site.style.transition = `transform ${ZOOM_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
        site.style.transform = 'scale(1)'
      }
    }, ENTER_MS + HOLD_MS)

    const doneTimer = window.setTimeout(() => {
      finish()
    }, ENTER_MS + HOLD_MS + ZOOM_MS)

    const fallbackTimer = window.setTimeout(() => {
      finish()
    }, FALLBACK_MS)

    return () => {
      window.clearTimeout(holdTimer)
      window.clearTimeout(zoomTimer)
      window.clearTimeout(doneTimer)
      window.clearTimeout(fallbackTimer)
      unlockScroll()
      clearWrapperMotion(wrapperRef.current)
    }
  }, [playIntro])

  const logoAnimate =
    phase === 'enter'
      ? { opacity: 1, scale: 1 }
      : phase === 'hold'
        ? { opacity: 1, scale: 1.03 }
        : { opacity: 0, scale: 3.4 }

  const logoTransition =
    phase === 'enter'
      ? { duration: ENTER_MS / 1000, ease: ENTER_EASE }
      : phase === 'hold'
        ? { duration: HOLD_MS / 1000, ease: HOLD_EASE }
        : { duration: ZOOM_MS / 1000, ease: ZOOM_EASE }

  const zooming = phase === 'zoom' || phase === 'done'

  return (
    <>
      {overlayMounted ? (
        <motion.div
          className="fixed inset-0 z-[100] h-[100dvh] w-full overflow-hidden"
          style={{
            backgroundColor: BACKDROP,
            pointerEvents: zooming ? 'none' : 'auto',
          }}
          initial={{ opacity: 1 }}
          animate={{ opacity: zooming ? 0 : 1 }}
          transition={{ duration: ZOOM_MS / 1000, ease: ZOOM_EASE }}
          aria-hidden="true"
        >
          <div className="flex h-full w-full items-center justify-center px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={logoAnimate}
              transition={logoTransition}
              style={{
                willChange: 'transform, opacity',
                transformOrigin: 'center center',
              }}
            >
              <KemLogo className="h-14 w-auto max-w-[65vw] object-center sm:h-20" />
            </motion.div>
          </div>
        </motion.div>
      ) : null}
      <div
        ref={wrapperRef}
        style={
          playIntro && overlayMounted
            ? {
                transform: zooming ? 'scale(1)' : 'scale(0.95)',
                willChange: 'transform',
                transition: zooming
                  ? `transform ${ZOOM_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                  : 'none',
              }
            : undefined
        }
      >
        {children}
      </div>
    </>
  )
}

export default Preloader
