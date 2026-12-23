import React, { useMemo, useState } from 'react'
import { ChevronDown, ExternalLink, MapPin, Star } from 'lucide-react'
import { formatUsd, leadKey } from '../../lib/ownerFormat'
import {
  deriveSiteHealth,
  filterSitesByHealth,
  formatFailureDetails,
  formatSiteTimestamp,
} from '../../lib/portalStatus'
import { FilterPills, Panel, StatusPill } from './OwnerUi'

const HEALTH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'issues', label: 'Issues' },
  { id: 'healthy', label: 'Healthy' },
  { id: 'failed', label: 'Failed' },
]

export default function OwnerLiveSitesPanel({ leads, aiCost, kemOrg }) {
  const [expandedKey, setExpandedKey] = useState(null)
  const [filter, setFilter] = useState('all')

  const siteLeads = useMemo(
    () =>
      [...leads].sort((a, b) => {
        const rank = { failed: 0, degraded: 1, queued: 2, healthy: 3 }
        const delta = (rank[deriveSiteHealth(a).id] ?? 9) - (rank[deriveSiteHealth(b).id] ?? 9)
        return delta !== 0 ? delta : a.name.localeCompare(b.name)
      }),
    [leads]
  )

  const counts = useMemo(() => {
    const next = { all: siteLeads.length, issues: 0, healthy: 0, failed: 0 }
    for (const lead of siteLeads) {
      const health = deriveSiteHealth(lead)
      if (health.id === 'healthy') next.healthy += 1
      else next.issues += 1
      if (health.id === 'failed') next.failed += 1
    }
    return next
  }, [siteLeads])

  const visible = useMemo(() => filterSitesByHealth(siteLeads, filter), [siteLeads, filter])
  const costPerSite = aiCost?.costPerSiteUsd ?? 0.03
  const tokensPerSite = aiCost?.tokensPerSite ?? 4500
  const filterOptions = HEALTH_FILTERS.map((item) => ({ ...item, count: counts[item.id] }))

  if (siteLeads.length === 0) {
    return (
      <Panel title="Live sites" subtitle="Deployed on kem-llc GitHub Pages">
        <p className="py-12 text-center text-sm text-slate-500">
          No leads in the sheet yet. Run the pipeline or use the demo workflow for a single business.
        </p>
      </Panel>
    )
  }

  return (
    <Panel
      title="Live sites"
      subtitle={`${counts.healthy} healthy of ${siteLeads.length} tracked · expand for health, Maps, and failure details`}
      action={<FilterPills options={filterOptions} value={filter} onChange={setFilter} />}
    >
      <p className="mb-4 text-sm text-slate-500">
        Org:{' '}
        <a href={kemOrg} target="_blank" rel="noreferrer" className="text-kem-accent font-medium hover:underline">
          kem-llc
        </a>
        {' · '}Each row is a customer demo or a site that still needs attention
      </p>

      {visible.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">
          No sites match this health filter. Choose All to see every tracked lead.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
          {visible.map((lead) => {
            const key = leadKey(lead)
            const expanded = expandedKey === key
            const mapsUrl = lead.mapsUrl?.trim() ?? ''
            const hasMaps = mapsUrl.startsWith('http')
            const health = deriveSiteHealth(lead)
            const liveHref = lead.liveUrl?.startsWith('http') ? lead.liveUrl : null

            return (
              <li key={key} className="bg-white">
                <button
                  type="button"
                  onClick={() => setExpandedKey(expanded ? null : key)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">{lead.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lead.niche || '-'}
                      {lead.city ? ` · ${lead.city}` : ''}
                      {lead.rating != null && (
                        <span className="ml-2 text-amber-600 inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-current" />
                          {lead.rating}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusPill value={health.label} kind={health.kind} />
                    {liveHref ? (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="hidden sm:inline-flex rounded-lg bg-emerald-50 text-emerald-700 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-100"
                      >
                        Open demo
                      </a>
                    ) : null}
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-4">
                    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Health</dt>
                        <dd className="mt-1 text-xs text-slate-700">{health.reason}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Live demo site</dt>
                        <dd className="mt-1">
                          {liveHref ? (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noreferrer"
                              className="break-all font-mono text-xs text-emerald-700 hover:underline"
                            >
                              {liveHref.replace(/^https?:\/\//, '')}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">No live URL</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Google Maps</dt>
                        <dd className="mt-1">
                          {hasMaps ? (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-kem-accent text-xs font-medium hover:underline"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              Open listing
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Not in sheet</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Site created</dt>
                        <dd className="mt-1 text-xs text-slate-700">{formatSiteTimestamp(lead.siteCreatedAt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Phone</dt>
                        <dd className="mt-1 font-mono text-xs text-slate-700">{lead.phone || '-'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Address</dt>
                        <dd className="mt-1 text-xs text-slate-700">{lead.address?.trim() || '-'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Est. AI cost</dt>
                        <dd className="mt-1 font-mono text-slate-900">{formatUsd(costPerSite)}</dd>
                        <p className="text-[10px] text-slate-400 mt-0.5">~{tokensPerSite.toLocaleString()} tokens</p>
                      </div>
                      {health.id !== 'healthy' && (
                        <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                          <dt className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
                            Failure or warning details
                          </dt>
                          <dd className="whitespace-pre-wrap text-xs text-amber-900">
                            {formatFailureDetails(health.reason)}
                          </dd>
                        </div>
                      )}
                      {(lead.reachedOut || lead.followUp || lead.comments || lead.notes) && (
                        <div className="sm:col-span-2 lg:col-span-3 rounded-xl bg-white border border-slate-200 p-3">
                          <dt className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Outreach notes</dt>
                          <dd className="text-xs text-slate-600 space-y-1">
                            {lead.reachedOut?.trim() && <p><span className="font-semibold">Reached:</span> {lead.reachedOut}</p>}
                            {lead.followUp?.trim() && <p><span className="font-semibold">Follow up:</span> {lead.followUp}</p>}
                            {lead.notes?.trim() && <p><span className="font-semibold">Notes:</span> {lead.notes}</p>}
                            {lead.comments?.trim() && <p><span className="font-semibold">Comments:</span> {lead.comments}</p>}
                            {lead.decline && <p className="text-red-600 font-semibold">Declined</p>}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {liveHref ? (
                        <a
                          href={liveHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open live demo
                        </a>
                      ) : null}
                      {hasMaps && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Google Maps
                        </a>
                      )}
                      {lead.phone && (
                        <a
                          href={`tel:${lead.phone.replace(/\s/g, '')}`}
                          className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Call {lead.phone}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
