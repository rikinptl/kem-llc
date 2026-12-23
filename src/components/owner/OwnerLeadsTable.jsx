import React, { useMemo, useState } from 'react'
import { auth } from '../../lib/firebase'
import { isLive, statusKind } from '../../lib/ownerFormat'
import {
  LEAD_STATUSES,
  countLeadsByStatus,
  deriveLeadStatus,
  filterLeads,
} from '../../lib/portalLeads'
import LeadNotesPanel from '../portal/LeadNotesPanel'
import { ExternalLink, FilterPills, Panel, SearchField, StatusPill } from './OwnerUi'

const PIPELINE_FILTERS = [
  { id: 'all', label: 'All inventory' },
  { id: 'live', label: 'Live' },
  { id: 'ready', label: 'Ready' },
  { id: 'pending', label: 'Pending scrape' },
  { id: 'outreach', label: 'Needs outreach' },
]

export default function OwnerLeadsTable({ leads, onLeadSaved }) {
  const [query, setQuery] = useState('')
  const [pipeline, setPipeline] = useState('all')
  const [status, setStatus] = useState('all')
  const [expandedKey, setExpandedKey] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [saveMsg, setSaveMsg] = useState(null)
  const [error, setError] = useState(null)

  const searched = useMemo(
    () => filterLeads(leads, { query, pipeline }),
    [leads, query, pipeline]
  )
  const counts = useMemo(() => countLeadsByStatus(searched), [searched])
  const filtered = useMemo(
    () => filterLeads(searched, { status }),
    [searched, status]
  )

  const statusOptions = [
    { id: 'all', label: 'All', count: counts.all },
    ...LEAD_STATUSES.map((item) => ({ ...item, count: counts[item.id] })),
  ]

  const leadKey = (lead) => `${lead.rowIndex || ''}-${lead.name}-${lead.phone || ''}`

  const draftFor = (lead) => drafts[leadKey(lead)] ?? lead.notes ?? ''

  const saveLead = async (lead) => {
    if (!auth?.currentUser) return
    const key = leadKey(lead)
    setSavingKey(key)
    setSaveMsg(null)
    setError(null)
    try {
      const token = await auth.currentUser.getIdToken()
      const res = await fetch('/api/sales/lead', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rowIndex: lead.rowIndex,
          name: lead.name,
          phone: lead.phone,
          notes: draftFor(lead),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Save failed')
      if (json.skipped?.includes('notes')) {
        setSaveMsg('Saved. Add a Notes column in the Google Sheet to store follow-up notes.')
      } else {
        setSaveMsg('Notes saved to Google Sheet')
      }
      await onLeadSaved?.()
    } catch (e) {
      setError(e.message || 'Save failed')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <Panel
      title="Lead inventory"
      subtitle={`${filtered.length} of ${leads.length} businesses · search, status, notes, and history`}
      action={<FilterPills options={PIPELINE_FILTERS} value={pipeline} onChange={setPipeline} />}
    >
      <div className="mb-4 space-y-3">
        <SearchField
          id="owner-lead-search"
          value={query}
          onChange={setQuery}
          placeholder="Search name, location, phone, email, website, notes, or status..."
        />
        <FilterPills options={statusOptions} value={status} onChange={setStatus} />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {saveMsg && <p className="mb-4 text-sm font-medium text-emerald-600">{saveMsg}</p>}

      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full min-w-[1200px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-400">
              <th className="pb-3 pr-3">Business</th>
              <th className="pb-3 pr-3">Status</th>
              <th className="pb-3 pr-3">Niche</th>
              <th className="pb-3 pr-3">City</th>
              <th className="pb-3 pr-3">Phone</th>
              <th className="pb-3 pr-3">Reached</th>
              <th className="pb-3 pr-3">Follow up</th>
              <th className="pb-3 pr-3">Scraped</th>
              <th className="pb-3">Links</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  {leads.length === 0
                    ? 'No leads in the sheet yet. Run the GitHub Actions pipeline to populate inventory.'
                    : 'No leads match this search or status filter. Clear the search or choose All.'}
                </td>
              </tr>
            ) : (
              filtered.map((lead) => {
                const key = leadKey(lead)
                const expanded = expandedKey === key
                const leadStatus = deriveLeadStatus(lead)
                return (
                  <React.Fragment key={key}>
                    <tr className="border-b border-slate-50 hover:bg-slate-50/80">
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => setExpandedKey(expanded ? null : key)}
                          className="text-left font-medium text-slate-900 hover:text-kem-accent"
                        >
                          {lead.name}
                        </button>
                        <p className="text-[11px] text-slate-400">{expanded ? 'Hide details' : 'Notes and history'}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill
                          value={leadStatus.label}
                          kind={
                            leadStatus.id === 'declined'
                              ? 'danger'
                              : leadStatus.id === 'contacted'
                                ? 'success'
                                : leadStatus.id === 'follow_up'
                                  ? 'pending'
                                  : 'neutral'
                          }
                        />
                      </td>
                      <td className="py-3 pr-3 text-slate-600">{lead.niche || '-'}</td>
                      <td className="py-3 pr-3 text-slate-600">{lead.city || '-'}</td>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-600">{lead.phone || '-'}</td>
                      <td className="py-3 pr-3 text-xs text-slate-600">{lead.reachedOut?.trim() || '-'}</td>
                      <td className="py-3 pr-3 text-xs text-slate-600">{lead.followUp?.trim() || '-'}</td>
                      <td className="py-3 pr-3">
                        <StatusPill value={lead.scrapedStatus || '-'} kind={statusKind(lead.scrapedStatus, 'scraped')} />
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          <ExternalLink href={lead.mapsUrl?.startsWith('http') ? lead.mapsUrl : null}>
                            Maps
                          </ExternalLink>
                          <ExternalLink href={isLive(lead) ? lead.liveUrl : null}>
                            Live site
                          </ExternalLink>
                        </div>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-slate-100 bg-slate-50/70">
                        <td colSpan={9} className="px-3 py-4">
                          <LeadNotesPanel
                            idPrefix={`owner-${key}`}
                            notes={draftFor(lead)}
                            onNotesChange={(value) => setDrafts((prev) => ({ ...prev, [key]: value }))}
                            history={lead.statusHistory}
                            comments={lead.comments}
                          />
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => saveLead(lead)}
                              disabled={savingKey === key}
                              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                            >
                              {savingKey === key ? 'Saving...' : 'Save notes'}
                            </button>
                            {lead.email ? (
                              <span className="text-xs text-slate-500">{lead.email}</span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
