import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import KemLogo from '../KemLogo'

const ADMIN_LINKS = [
  { to: '/portal/admin', label: 'Overview', end: true },
  { to: '/portal/admin/clients', label: 'Clients' },
  { to: '/portal/admin/projects', label: 'Projects' },
  { to: '/portal/admin/invites', label: 'Invites' },
]

export default function PortalShell({ email, isAdmin, onSignOut, children }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] pt-24 pb-16">
      <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <KemLogo className="h-6 w-auto" />
            <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.16em] text-kem-accent">KEM portal</p>
            <p className="mt-1 truncate text-sm text-slate-600">{email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <Link to="/portal" className="landing-pill-secondary !px-4 !py-2 !text-sm">
                Client view
              </Link>
            ) : null}
            {isAdmin ? (
              <Link to="/portal/admin" className="landing-pill-secondary !px-4 !py-2 !text-sm">
                Admin CRM
              </Link>
            ) : null}
            <button type="button" onClick={onSignOut} className="landing-pill-secondary !px-4 !py-2 !text-sm">
              Sign out
            </button>
          </div>
        </div>

        {isAdmin ? (
          <nav aria-label="Admin portal" className="mb-6 flex flex-wrap gap-2">
            {ADMIN_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-xs font-semibold ${
                    isActive ? 'bg-kem-ink text-white' : 'border border-slate-200 bg-white text-slate-600'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        ) : null}

        {children}
      </div>
    </div>
  )
}
