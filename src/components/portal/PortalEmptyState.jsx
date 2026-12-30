import React from 'react'
import { Link } from 'react-router-dom'

export default function PortalEmptyState({ email, onSignOut }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-10">
      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-kem-accent">Client portal</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-kem-ink">
        This account is not linked to a project yet
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
        You are signed in{email ? ` as ${email}` : ''}, but this account is not yet on a KEM LLC project.
        Access is granted only when your verified email is added to a project. If you expected to see
        project status here, contact KEM and we will connect your account.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/contact" className="landing-pill-primary !px-5 !py-3 !text-sm">
          Contact KEM
        </Link>
        <button type="button" onClick={onSignOut} className="landing-pill-secondary !px-5 !py-3 !text-sm">
          Sign out
        </button>
      </div>
    </section>
  )
}
