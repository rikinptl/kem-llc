import { isLive, isScrapedDone } from './ownerFormat.js'

const SECRET_RE =
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]+\b|\b(?:GITHUB_TOKEN|GOOGLE_SERVICE_ACCOUNT_JSON|DEEPSEEK_API_KEY|password|secret|api[_-]?key)\s*[:=]\s*\S+/gi
const STACK_RE = /^\s*at\s+\S+.*$/gm
const PATH_RE = /(?:\/var\/task|\/home\/\w+|file:\/\/)[^\s]*/g

export function deriveSiteHealth(lead = {}) {
  const live = isLive(lead)
  const scraped = isScrapedDone(lead)
  const scrapedStatus = String(lead.scrapedStatus || '').trim().toLowerCase()
  const failedScrape = /fail|error|cancel/.test(scrapedStatus)

  if (failedScrape) {
    return {
      id: 'failed',
      label: 'Failed',
      kind: 'danger',
      reason: `Scrape status is ${lead.scrapedStatus || 'failed'}.`,
    }
  }

  if (live) {
    const missingCreated = !String(lead.siteCreatedAt || '').trim()
    const missingMaps = !String(lead.mapsUrl || '').trim().startsWith('http')
    if (missingCreated || missingMaps) {
      const gaps = []
      if (missingCreated) gaps.push('created date')
      if (missingMaps) gaps.push('Maps listing')
      return {
        id: 'degraded',
        label: 'Degraded',
        kind: 'pending',
        reason: `Live URL is present, but the ${gaps.join(' and ')} ${gaps.length > 1 ? 'are' : 'is'} missing.`,
      }
    }
    return {
      id: 'healthy',
      label: 'Live',
      kind: 'success',
      reason: 'Live demo URL is published.',
    }
  }

  if (scraped) {
    return {
      id: 'failed',
      label: 'Failed',
      kind: 'danger',
      reason: 'Scrape finished, but no live URL was published.',
    }
  }

  return {
    id: 'queued',
    label: 'Queued',
    kind: 'pending',
    reason: 'Lead is waiting for scrape and deploy.',
  }
}

export function filterSitesByHealth(leads = [], filter = 'all') {
  if (!filter || filter === 'all') return leads
  return leads.filter((lead) => {
    const health = deriveSiteHealth(lead)
    if (filter === 'healthy') return health.id === 'healthy'
    if (filter === 'issues') return health.id !== 'healthy'
    if (filter === 'failed') return health.id === 'failed'
    return health.id === filter
  })
}

export function formatSiteTimestamp(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    const text = String(value).trim()
    return text || '-'
  }
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatFailureDetails(raw) {
  if (!raw) return ''
  return String(raw)
    .replace(SECRET_RE, '[redacted]')
    .replace(STACK_RE, '')
    .replace(PATH_RE, '[path]')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8)
    .join('\n')
}

export function summarizeRunFailure(run = {}) {
  const status = String(run.status || '').toLowerCase()
  const conclusion = String(run.conclusion || '').toLowerCase()

  if (status === 'queued' || status === 'pending' || status === 'waiting') {
    return 'Run is queued and has not started yet.'
  }
  if (status === 'in_progress' || status === 'running') {
    return 'Run is currently running.'
  }
  if (conclusion === 'success') {
    return 'Run completed successfully.'
  }
  if (conclusion === 'cancelled') {
    return 'Run was cancelled before it finished.'
  }
  if (conclusion === 'timed_out') {
    return 'Run timed out before it finished.'
  }
  if (conclusion === 'startup_failure') {
    return 'Run failed to start.'
  }
  if (conclusion === 'failure' || conclusion === 'failed') {
    const extra = formatFailureDetails(run.failureReason || run.error || '')
    return extra
      ? `Workflow run failed. ${extra}`
      : 'Workflow run failed. Open the GitHub log for the failed check details.'
  }
  if (conclusion) {
    return `Run finished with status ${run.conclusion}.`
  }
  return 'Run status is unavailable.'
}

export function runStatusBadge(run = {}) {
  const status = String(run.status || '').toLowerCase()
  const conclusion = String(run.conclusion || '').toLowerCase()
  if (status === 'queued' || status === 'pending' || status === 'waiting') {
    return { id: 'queued', label: 'Queued', kind: 'pending' }
  }
  if (status === 'in_progress' || status === 'running') {
    return { id: 'running', label: 'Running', kind: 'pending' }
  }
  if (conclusion === 'success') {
    return { id: 'healthy', label: 'Success', kind: 'success' }
  }
  if (conclusion === 'cancelled') {
    return { id: 'cancelled', label: 'Cancelled', kind: 'danger' }
  }
  if (conclusion === 'timed_out') {
    return { id: 'failed', label: 'Timed out', kind: 'danger' }
  }
  if (conclusion === 'failure' || conclusion === 'failed' || conclusion === 'startup_failure') {
    return { id: 'failed', label: 'Failed', kind: 'danger' }
  }
  return { id: 'unknown', label: run.conclusion || run.status || 'Unknown', kind: 'neutral' }
}

export function filterRunsByStatus(runs = [], filter = 'all') {
  if (!filter || filter === 'all') return runs
  return runs.filter((run) => {
    const badge = runStatusBadge(run)
    if (filter === 'failed') return badge.id === 'failed' || badge.id === 'cancelled'
    if (filter === 'healthy') return badge.id === 'healthy'
    if (filter === 'issues') return badge.id !== 'healthy'
    return badge.id === filter
  })
}
