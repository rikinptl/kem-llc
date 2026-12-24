import React from 'react'

export default function PortalSetupNotice({ message }) {
  return (
    <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-amber-800">Setup needed</p>
      <h1 className="mt-3 font-display text-2xl font-semibold text-kem-ink">Project data is not available yet</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-950/80">
        The client portal could not load Firestore. Enable Cloud Firestore for this Firebase project, deploy
        `firestore.rules`, and confirm the site Firebase environment variables. If you are a client, contact KEM and we
        will finish setup.
      </p>
      {message ? <p className="mt-4 break-words text-sm text-amber-900">{message}</p> : null}
    </section>
  )
}
