import React, { useMemo, useState } from 'react'
import { formatDuration, formatRelative } from '../../lib/ownerFormat'
import {
  filterRunsByStatus,
  formatSiteTimestamp,
  runStatusBadge,
  summarizeRunFailure,
} from '../../lib/portalStatus'
import { ExternalLink, FilterPills, Panel, StatusPill } from './OwnerUi'

const RUN_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'issues', label: 'Issues' },
  { id: 'failed', label: 'Failed' },
  { id: 'healthy', label: 'Healthy' },
]

function runModeLabel(run) {
  if (run.runMode === 'all_niches') {
    return `All niches${run.maxResults ? ` · max ${run.maxResults}` : ''}`
  }
  if (run.runMode === 'single') return 'Single niche'
  if (run.runMode === 'pending') return 'Backfill pending'
  return '-'
}

export default function OwnerRunsTable({ runs }) {
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)

  const counts = useMemo(() => {
    const next = { all: runs.length, issues: 0, failed: 0, healthy: 0 }
    for (const run of runs) {
      const badge = runStatusBadge(run)
      if (badge.id === 'healthy') next.healthy += 1
      else next.issues += 1
      if (badge.id === 'failed' || badge.id === 'cancelled') next.failed += 1
    }
    return next
  }, [runs])

  const visible = useMemo(() => filterRunsByStatus(runs, filter), [runs, filter])
  const filterOptions = RUN_FILTERS.map((item) => ({ ...item, count: counts[item.id] }))

  return (
    <Panel
      title="Pipeline runs"
      subtitle="GitHub Actions · deploy.yml workflow history"
      action={<FilterPills options={filterOptions} value={filter} onChange={setFilter} />}
    >
      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-400">
              <th className="pb-3 pr-4">Run</th>
              <th className="pb-3 pr-4">Mode</th>
              <th className="pb-3 pr-4">Market</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Duration</th>
              <th className="pb-3 pr-4">When</th>
              <th className="pb-3">Log</th>
            </tr>
          </thead>
          <tbody>
            {runs.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  No runs found. Check OWNER_GITHUB_TOKEN on Vercel.
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  No runs match this status filter. Choose All to see the full history.
                </td>
              </tr>
            ) : (
              visible.map((run) => {
                const badge = runStatusBadge(run)
                const expanded = expandedId === run.id
                return (
                  <React.Fragment key={run.id}>
                    <tr className="border-b border-slate-50 hover:bg-slate-50/80">
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : run.id)}
                          className="text-left font-medium text-slate-900 hover:text-kem-accent"
                        >
                          {run.name}
                        </button>
                        <div className="font-mono text-xs text-slate-400">#{run.id}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{runModeLabel(run)}</td>
                      <td className="py-3 pr-4 text-slate-600">
                        {run.niche && run.city ? `${run.niche} · ${run.city}` : run.city || '-'}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusPill value={badge.label} kind={badge.kind} />
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        {formatDuration(run.durationSec)}
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{formatRelative(run.createdAt)}</td>
                      <td className="py-3">
                        <ExternalLink href={run.htmlUrl}>View log</ExternalLink>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-slate-100 bg-slate-50/70">
                        <td colSpan={7} className="px-3 py-4">
                          <dl className="grid gap-3 sm:grid-cols-3 text-xs text-slate-600">
                            <div>
                              <dt className="font-bold uppercase tracking-wider text-slate-400">Started</dt>
                              <dd className="mt-1">{formatSiteTimestamp(run.createdAt)}</dd>
                            </div>
                            <div>
                              <dt className="font-bold uppercase tracking-wider text-slate-400">Updated</dt>
                              <dd className="mt-1">{formatSiteTimestamp(run.updatedAt)}</dd>
                            </div>
                            <div>
                              <dt className="font-bold uppercase tracking-wider text-slate-400">Duration</dt>
                              <dd className="mt-1 font-mono">{formatDuration(run.durationSec)}</dd>
                            </div>
                            <div className="sm:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
                              <dt className="font-bold uppercase tracking-wider text-slate-400">Run details</dt>
                              <dd className="mt-1 whitespace-pre-wrap text-slate-700">{summarizeRunFailure(run)}</dd>
                            </div>
                          </dl>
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
