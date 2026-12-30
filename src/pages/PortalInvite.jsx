import React from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PortalShell from '../components/portal/PortalShell'
import KemLogo from '../components/KemLogo'

export default function PortalInvite() {
  const { inviteId } = useParams()
  const { user, signOut, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-kem-accent border-t-transparent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `/portal/invite/${inviteId}` }} />
  }

  return (
    <PortalShell email={user.email} isAdmin={false} onSignOut={signOut}>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-10">
        <KemLogo className="h-6 w-auto" />
        <p className="mt-6 font-mono text-[12px] uppercase tracking-[0.16em] text-kem-accent">Client invite</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-kem-ink">You are invited to the KEM portal</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          Sign in with the invited email address. Project access is granted only when that verified email is on the
          project member list. This invite link is one-time and does not by itself open another client project.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/portal" className="landing-pill-primary !px-5 !py-3 !text-sm">
            Open portal
          </Link>
          <Link to="/contact" className="landing-pill-secondary !px-5 !py-3 !text-sm">
            Contact KEM
          </Link>
        </div>
      </section>
    </PortalShell>
  )
}
