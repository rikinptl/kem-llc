import React from 'react'
import { asPlainText } from '../../lib/portalData'
import { CATEGORY_STYLES, MILESTONE_LABELS, STATUS_STYLES, formatPortalDate } from './statusStyles'

function StatusPill({ status }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.Discovery}`}>
      {asPlainText(status)}
    </span>
  )
}

function ProgressBar({ value }) {
  const progress = Math.min(100, Math.max(0, Number(value) || 0))
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">Progress</span>
        <span className="font-semibold text-kem-ink">{progress}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-kem-accent transition-[width]" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

export default function ClientProjectView({ project, updates }) {
  const milestones = project.milestones || []
  const deliverables = project.deliverables || []

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-kem-accent">Project status</p>
            <h1 className="mt-2 break-words font-display text-3xl font-semibold tracking-tight text-kem-ink sm:text-4xl">
              {asPlainText(project.name)}
            </h1>
            <p className="mt-2 text-slate-600">{asPlainText(project.clientName)}</p>
          </div>
          <StatusPill status={project.status} />
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Current phase</dt>
            <dd className="mt-2 font-semibold text-kem-ink">{asPlainText(project.stage) || 'Not set'}</dd>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Target date</dt>
            <dd className="mt-2 font-semibold text-kem-ink">{asPlainText(project.targetDate) || 'To be confirmed'}</dd>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Last updated</dt>
            <dd className="mt-2 font-semibold text-kem-ink">{formatPortalDate(project.updatedAt) || 'Just now'}</dd>
          </div>
        </dl>

        {project.summary ? (
          <p className="mt-6 max-w-3xl whitespace-pre-wrap text-base leading-relaxed text-slate-600">{asPlainText(project.summary)}</p>
        ) : null}

        <div className="mt-6">
          <ProgressBar value={project.progress} />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Milestones</h2>
        {milestones.length === 0 ? (
          <p className="mt-4 text-slate-600">Milestones will appear here as the project plan is confirmed.</p>
        ) : (
          <ol className="mt-5 space-y-3">
            {milestones.map((milestone) => (
              <li key={milestone.id || milestone.title} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3">
                <span
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                    milestone.status === 'done'
                      ? 'bg-emerald-500'
                      : milestone.status === 'in_progress'
                        ? 'bg-kem-accent'
                        : 'bg-slate-300'
                  }`}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="break-words font-semibold text-kem-ink">{asPlainText(milestone.title)}</p>
                  <p className="text-sm text-slate-500">
                    {MILESTONE_LABELS[milestone.status] || asPlainText(milestone.status)}
                    {milestone.dueDate ? ` · Due ${asPlainText(milestone.dueDate)}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Team updates</h2>
        {updates.length === 0 ? (
          <p className="mt-4 text-slate-600">No updates have been posted yet.</p>
        ) : (
          <ol className="mt-5 space-y-4">
            {updates.map((update) => (
              <li key={update.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${CATEGORY_STYLES[update.category] || CATEGORY_STYLES.Note}`}>
                    {asPlainText(update.category)}
                  </span>
                  <span className="text-xs text-slate-500">{formatPortalDate(update.createdAt)}</span>
                </div>
                <h3 className="mt-3 break-words font-semibold text-kem-ink">{asPlainText(update.title)}</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{asPlainText(update.summary)}</p>
                {update.linkUrl ? (
                  <a
                    href={update.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex text-sm font-semibold text-kem-accent hover:underline"
                  >
                    Open related link
                  </a>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Deliverables and links</h2>
        {deliverables.length === 0 ? (
          <p className="mt-4 text-slate-600">Preview links, docs, and designs will show up here when they are ready.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {deliverables.map((item) => (
              <li key={`${item.label}-${item.url}`}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3 hover:border-kem-accent/40 hover:bg-kem-accent-soft/40"
                >
                  <span className="min-w-0 break-words font-semibold text-kem-ink">{asPlainText(item.label)}</span>
                  <span className="shrink-0 text-sm font-semibold text-kem-accent">Open</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
