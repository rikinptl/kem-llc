import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const NAV_LINKS = [
  { to: '/solutions', label: 'Solutions' },
  { to: '/infrastructure', label: 'Infrastructure' },
  { to: '/services', label: 'Services & Products' },
  { to: '/case-studies', label: 'Work' },
  { to: '/contact', label: 'Contact' },
]

export default function Navigation() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open ? 'border-b border-slate-900/10 bg-white/85 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-6 lg:px-10">
        <Link to="/" className="font-display text-xl font-semibold tracking-tight text-kem-ink">
          KEM
          <span className="ml-1 inline-block h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-kem-accent" aria-hidden />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = location.pathname === link.to
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`rounded-full px-3.5 py-2 text-sm transition-colors ${
                  active ? 'text-kem-ink' : 'text-kem-muted hover:text-kem-ink'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <Link to="/login" className="hidden text-sm text-kem-muted hover:text-kem-ink sm:inline">
            Sign in
          </Link>
          <Link
            to="/contact"
            className="hidden items-center gap-2 rounded-full bg-kem-accent px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4] sm:inline-flex"
          >
            Start a project
            <span aria-hidden>→</span>
          </Link>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/15 text-kem-ink lg:hidden"
          >
            <span className="relative block h-3 w-4">
              <span className={`absolute left-0 h-0.5 w-4 bg-current transition-all ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 top-1.5 h-0.5 w-4 bg-current transition-all ${open ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-0.5 w-4 bg-current transition-all ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-slate-900/10 bg-white lg:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-6 py-5">
            {NAV_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="rounded-lg px-2 py-2.5 text-base text-kem-ink">
                {link.label}
              </Link>
            ))}
            <Link to="/login" className="rounded-lg px-2 py-2.5 text-base text-kem-ink">
              Sign in
            </Link>
            <Link
              to="/contact"
              className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-kem-accent px-4 py-3 text-sm font-semibold text-white"
            >
              Start a project →
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
