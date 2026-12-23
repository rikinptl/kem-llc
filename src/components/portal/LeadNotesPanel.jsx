import React from 'react'
import { parseStatusHistory } from '../../lib/portalLeads'

export default function LeadNotesPanel({
  notes,
  onNotesChange,
  history,
  comments,
  disabled = false,
  idPrefix = 'lead',
}) {
  const entries = parseStatusHistory(history)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <label
          htmlFor={`${idPrefix}-notes`}
          className="text-xs font-bold uppercase tracking-wider text-slate-400"
        >
          Follow-up notes
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          value={notes}
          onChange={(e) => onNotesChange?.(e.target.value)}
          rows={4}
          disabled={disabled || !onNotesChange}
          placeholder="Call notes, objections, next step..."
          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm resize-none disabled:bg-slate-50"
        />
        {comments?.trim() ? (
          <p className="mt-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-600">Sheet comments:</span> {comments}
          </p>
        ) : null}
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Status history</p>
        {entries.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">No status changes recorded yet.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {entries.map((entry, index) => (
              <li
                key={`${entry.at}-${entry.from}-${entry.to}-${index}`}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
              >
                <span className="font-mono text-slate-500">{entry.at}</span>
                {': '}
                {entry.from} {'->'} {entry.to}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
