import React, { useEffect, useState } from 'react'
import {
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  UPDATE_CATEGORIES,
} from '../../lib/portalData'
import Field from './Field'
import { MILESTONE_LABELS } from './statusStyles'

const EMPTY_PROJECT = {
  name: '',
  clientName: '',
  clientId: '',
  clientEmails: '',
  status: 'Discovery',
  stage: '',
  progress: 0,
  summary: '',
  targetDate: '',
  milestonesText: '',
  deliverablesText: '',
}

function parseMilestones(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [titlePart, statusPart, duePart] = line.split('|').map((part) => part.trim())
      const status = MILESTONE_STATUSES.includes(statusPart) ? statusPart : 'upcoming'
      return { title: titlePart, status, dueDate: duePart || '' }
    })
}

function parseDeliverables(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, url] = line.split('|').map((part) => part.trim())
      return { label, url }
    })
}

function milestonesToText(milestones = []) {
  return milestones.map((item) => `${item.title} | ${item.status}${item.dueDate ? ` | ${item.dueDate}` : ''}`).join('\n')
}

function deliverablesToText(deliverables = []) {
  return deliverables.map((item) => `${item.label} | ${item.url}`).join('\n')
}

function projectToForm(project) {
  return {
    name: project.name || '',
    clientName: project.clientName || '',
    clientId: project.clientId || '',
    clientEmails: (project.clientEmails || []).join(', '),
    status: project.status || 'Discovery',
    stage: project.stage || '',
    progress: project.progress ?? 0,
    summary: project.summary || '',
    targetDate: project.targetDate || '',
    milestonesText: milestonesToText(project.milestones),
    deliverablesText: deliverablesToText(project.deliverables),
  }
}

function formToPayload(form) {
  return {
    name: form.name,
    clientName: form.clientName,
    clientId: form.clientId,
    clientEmails: form.clientEmails,
    status: form.status,
    stage: form.stage,
    progress: form.progress,
    summary: form.summary,
    targetDate: form.targetDate,
    milestones: parseMilestones(form.milestonesText),
    deliverables: parseDeliverables(form.deliverablesText),
  }
}

export default function AdminPortalView({
  projects,
  clients = [],
  selectedProject,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onPostUpdate,
  onDeleteProject,
  busy,
  error,
}) {
  const [createForm, setCreateForm] = useState(EMPTY_PROJECT)
  const [editForm, setEditForm] = useState(selectedProject ? projectToForm(selectedProject) : EMPTY_PROJECT)
  const [updateForm, setUpdateForm] = useState({
    title: '',
    category: 'Note',
    summary: '',
    linkUrl: '',
  })

  const selectedId = selectedProject?.id || ''

  useEffect(() => {
    if (selectedProject) setEditForm(projectToForm(selectedProject))
  }, [selectedProject])

  async function handleCreate(event) {
    event.preventDefault()
    const created = await onCreateProject(formToPayload(createForm))
    if (created) setCreateForm(EMPTY_PROJECT)
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!selectedProject) return
    await onUpdateProject(selectedProject.id, formToPayload(editForm))
  }

  async function handlePostUpdate(event) {
    event.preventDefault()
    if (!selectedProject) return
    const posted = await onPostUpdate(selectedProject.id, updateForm)
    if (posted) {
      setUpdateForm({ title: '', category: 'Note', summary: '', linkUrl: '' })
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Create project</h2>
        <p className="mt-2 text-sm text-slate-600">
          Assign one or more client emails. Those verified emails are the only accounts that can read the project.
        </p>
        <form className="mt-6 grid gap-4" onSubmit={handleCreate}>
          <ProjectFields idPrefix="create" form={createForm} clients={clients} onChange={setCreateForm} />
          <button type="submit" disabled={busy} className="landing-pill-primary w-full !py-3 !text-sm sm:w-auto">
            Create project
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-kem-ink">Edit project</h2>
            <p className="mt-2 text-sm text-slate-600">Update phase, status, progress, milestones, and member emails.</p>
          </div>
          <Field id="edit-project-switcher" label="Project">
            <select
              id="edit-project-switcher"
              className="form-input"
              value={selectedId}
              onChange={(event) => onSelectProject(event.target.value)}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.clientName})
                </option>
              ))}
            </select>
          </Field>
        </div>

        {selectedProject ? (
          <form className="mt-6 grid gap-4" onSubmit={handleUpdate}>
            <ProjectFields idPrefix="edit" form={editForm} clients={clients} onChange={setEditForm} />
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="landing-pill-primary !px-5 !py-3 !text-sm">
                Save changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeleteProject(selectedProject.id)}
                className="landing-pill-secondary !px-5 !py-3 !text-sm"
              >
                Delete project
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-6 text-sm text-slate-600">Select a project to edit it.</p>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Post team update</h2>
        <p className="mt-2 text-sm text-slate-600">This appends a note to the selected project timeline.</p>
        {selectedProject ? (
          <form className="mt-6 grid gap-4" onSubmit={handlePostUpdate}>
            <Field id="update-title" label="Title">
              <input
                id="update-title"
                className="form-input"
                value={updateForm.title}
                onChange={(event) => setUpdateForm((current) => ({ ...current, title: event.target.value }))}
                required
              />
            </Field>
            <Field id="update-category" label="Category">
              <select
                id="update-category"
                className="form-input"
                value={updateForm.category}
                onChange={(event) => setUpdateForm((current) => ({ ...current, category: event.target.value }))}
              >
                {UPDATE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="update-details" label="Details">
              <textarea
                id="update-details"
                className="form-input min-h-[120px]"
                value={updateForm.summary}
                onChange={(event) => setUpdateForm((current) => ({ ...current, summary: event.target.value }))}
                required
              />
            </Field>
            <Field id="update-link" label="Optional link">
              <input
                id="update-link"
                className="form-input"
                type="url"
                placeholder="https://"
                value={updateForm.linkUrl}
                onChange={(event) => setUpdateForm((current) => ({ ...current, linkUrl: event.target.value }))}
              />
            </Field>
            <button type="submit" disabled={busy} className="landing-pill-primary w-full !py-3 !text-sm sm:w-auto">
              Post update
            </button>
          </form>
        ) : (
          <p className="mt-6 text-sm text-slate-600">Select a project before posting an update.</p>
        )}
      </section>
    </div>
  )
}

function applyClient(clients, clientId, form) {
  const client = clients.find((item) => item.id === clientId)
  if (!client) return { ...form, clientId }
  const emails = (client.contacts || []).map((contact) => contact.email).filter(Boolean)
  return {
    ...form,
    clientId,
    clientName: client.companyName || form.clientName,
    clientEmails: emails.join(', ') || form.clientEmails,
  }
}

function ProjectFields({ idPrefix, form, clients, onChange }) {
  function setField(key, value) {
    onChange((current) => ({ ...current, [key]: value }))
  }

  const fieldId = (name) => `${idPrefix}-${name}`

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={fieldId('name')} label="Project name">
          <input
            id={fieldId('name')}
            className="form-input"
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            required
          />
        </Field>
        <Field id={fieldId('crm-client')} label="CRM client">
          <select
            id={fieldId('crm-client')}
            className="form-input"
            value={form.clientId}
            onChange={(event) => onChange((current) => applyClient(clients, event.target.value, current))}
          >
            <option value="">No CRM record</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.companyName}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id={fieldId('client-name')} label="Client organization">
        <input
          id={fieldId('client-name')}
          className="form-input"
          value={form.clientName}
          onChange={(event) => setField('clientName', event.target.value)}
          required
        />
      </Field>
      <Field id={fieldId('client-emails')} label="Client emails">
        <input
          id={fieldId('client-emails')}
          className="form-input"
          value={form.clientEmails}
          onChange={(event) => setField('clientEmails', event.target.value)}
          placeholder="client@company.com, teammate@company.com"
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id={fieldId('status')} label="Status">
          <select
            id={fieldId('status')}
            className="form-input"
            value={form.status}
            onChange={(event) => setField('status', event.target.value)}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
        <Field id={fieldId('stage')} label="Current phase">
          <input
            id={fieldId('stage')}
            className="form-input"
            value={form.stage}
            onChange={(event) => setField('stage', event.target.value)}
          />
        </Field>
        <Field id={fieldId('progress')} label="Progress %">
          <input
            id={fieldId('progress')}
            className="form-input"
            type="number"
            min="0"
            max="100"
            value={form.progress}
            onChange={(event) => setField('progress', event.target.value)}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={fieldId('target-date')} label="Target date">
          <input
            id={fieldId('target-date')}
            className="form-input"
            value={form.targetDate}
            onChange={(event) => setField('targetDate', event.target.value)}
            placeholder="2026-04-01"
          />
        </Field>
        <Field id={fieldId('summary')} label="Summary">
          <input
            id={fieldId('summary')}
            className="form-input"
            value={form.summary}
            onChange={(event) => setField('summary', event.target.value)}
          />
        </Field>
      </div>
      <Field id={fieldId('milestones')} label="Milestones (one per line: title | done, in_progress, or upcoming | due date)">
        <textarea
          id={fieldId('milestones')}
          className="form-input min-h-[110px]"
          value={form.milestonesText}
          onChange={(event) => setField('milestonesText', event.target.value)}
          placeholder={'Kickoff | done | 2026-03-01\nBuild | in_progress | 2026-04-01\nLaunch | upcoming | 2026-05-01'}
        />
      </Field>
      <p className="text-xs text-slate-500">
        Status values: {MILESTONE_STATUSES.map((status) => MILESTONE_LABELS[status]).join(', ')}.
      </p>
      <Field id={fieldId('deliverables')} label="Deliverables (one per line: label | https://...)">
        <textarea
          id={fieldId('deliverables')}
          className="form-input min-h-[110px]"
          value={form.deliverablesText}
          onChange={(event) => setField('deliverablesText', event.target.value)}
          placeholder={'Preview | https://preview.example.com\nDesigns | https://figma.com/...'}
        />
      </Field>
    </>
  )
}
