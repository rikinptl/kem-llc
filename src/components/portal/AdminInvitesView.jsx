import React, { useState } from 'react'
import { asPlainText } from '../../lib/portalData'
import Field from './Field'
import { formatPortalDate } from './statusStyles'

export default function AdminInvitesView({
  clients,
  projects,
  invites,
  onCreateInvite,
  onRevokeInvite,
  onMarkInviteAccepted,
  busy,
  error,
}) {
  const [form, setForm] = useState({
    email: '',
    clientId: '',
    projectIds: [],
  })
  const [copiedId, setCopiedId] = useState('')

  function toggleProject(projectId) {
    setForm((current) => {
      const has = current.projectIds.includes(projectId)
      return {
        ...current,
        projectIds: has ? current.projectIds.filter((id) => id !== projectId) : [...current.projectIds, projectId],
      }
    })
  }

  async function handleCreate(event) {
    event.preventDefault()
    const created = await onCreateInvite(form)
    if (created) setForm({ email: '', clientId: '', projectIds: [] })
  }

  async function copyLink(invite) {
    const url = `${window.location.origin}${invite.invitePath}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(invite.id)
    } catch {
      window.prompt('Copy this invite link', url)
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-kem-ink">Invite a client</h1>
        <p className="mt-2 text-sm text-slate-600">
          Inviting adds the email to each selected project access list. The invite link is one-time and stays under
          /portal. Email sending is not enabled in this release, so copy the link and share it yourself.
        </p>
        <form className="mt-6 grid gap-4" onSubmit={handleCreate}>
          <Field id="invite-email" label="Client email">
            <input
              id="invite-email"
              className="form-input"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              required
            />
          </Field>
          <Field id="invite-client" label="CRM client">
            <select
              id="invite-client"
              className="form-input"
              value={form.clientId}
              onChange={(event) => setForm((current) => ({ ...current, clientId: event.target.value }))}
              required
            >
              <option value="">Select a client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.companyName}
                </option>
              ))}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Projects</legend>
            {projects.length === 0 ? (
              <p className="text-sm text-slate-600">Create a project before sending an invite.</p>
            ) : (
              <ul className="space-y-2">
                {projects.map((project) => (
                  <li key={project.id}>
                    <label className="flex items-center gap-3 rounded-2xl border border-slate-100 px-4 py-3 text-sm">
                      <input
                        type="checkbox"
                        checked={form.projectIds.includes(project.id)}
                        onChange={() => toggleProject(project.id)}
                      />
                      <span className="min-w-0 break-words">{project.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
          <button type="submit" disabled={busy} className="landing-pill-primary w-full !py-3 !text-sm sm:w-auto">
            Create invite
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Invite records</h2>
        {invites.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">No invites yet.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {invites.map((invite) => (
              <li key={invite.id} className="rounded-2xl border border-slate-100 p-4">
                <p className="break-words font-semibold text-kem-ink">{asPlainText(invite.email)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {asPlainText(invite.status)} · Expires {formatPortalDate(invite.expiresAt) || 'soon'}
                </p>
                <p className="mt-1 break-all text-xs text-slate-500">{asPlainText(invite.invitePath)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="landing-pill-secondary !px-4 !py-2 !text-sm" onClick={() => copyLink(invite)}>
                    {copiedId === invite.id ? 'Copied' : 'Copy link'}
                  </button>
                  {invite.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        className="landing-pill-secondary !px-4 !py-2 !text-sm"
                        onClick={() => onMarkInviteAccepted(invite.id)}
                      >
                        Mark accepted
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="landing-pill-secondary !px-4 !py-2 !text-sm"
                        onClick={() => onRevokeInvite(invite.id)}
                      >
                        Revoke
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
