import { isLive, isReached, isScrapedDone } from './ownerFormat.js'

export const NOTES_MAX_LENGTH = 2000
export const STATUS_HISTORY_MAX_LENGTH = 4000
export const SHORT_FIELD_MAX_LENGTH = 200

export const LEAD_STATUSES = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'follow_up', label: 'Follow up' },
  { id: 'declined', label: 'Declined' },
]

const STATUS_BY_ID = Object.fromEntries(LEAD_STATUSES.map((status) => [status.id, status]))
const HISTORY_LINE_RE = /^(\d{4}-\d{2}-\d{2}):\s*(.+?)\s*->\s*(.+)$/

export function sanitizeLeadText(value, maxLength = NOTES_MAX_LENGTH) {
  if (value == null) return ''
  const text = String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
  return text.slice(0, maxLength)
}

export function validateNotes(notes) {
  if (notes == null) return { ok: true, value: '' }
  if (typeof notes !== 'string') {
    return { ok: false, error: 'Notes must be text' }
  }
  if (notes.length > NOTES_MAX_LENGTH) {
    return { ok: false, error: `Notes must be ${NOTES_MAX_LENGTH} characters or fewer` }
  }
  return { ok: true, value: sanitizeLeadText(notes, NOTES_MAX_LENGTH) }
}

export function validateStatusHistory(history) {
  if (history == null) return { ok: true, value: '' }
  if (typeof history !== 'string') {
    return { ok: false, error: 'Status history must be text' }
  }
  if (history.length > STATUS_HISTORY_MAX_LENGTH) {
    return { ok: false, error: `Status history must be ${STATUS_HISTORY_MAX_LENGTH} characters or fewer` }
  }
  return { ok: true, value: serializeStatusHistory(parseStatusHistory(history)) }
}

export function deriveLeadStatus(lead = {}) {
  if (lead.decline) return STATUS_BY_ID.declined
  if (String(lead.followUp || '').trim()) return STATUS_BY_ID.follow_up
  if (isReached(lead)) return STATUS_BY_ID.contacted
  return STATUS_BY_ID.new
}

export function countLeadsByStatus(leads = []) {
  const counts = { all: leads.length, new: 0, contacted: 0, follow_up: 0, declined: 0 }
  for (const lead of leads) {
    const status = deriveLeadStatus(lead)
    counts[status.id] += 1
  }
  return counts
}

function searchHaystack(lead = {}) {
  const status = deriveLeadStatus(lead)
  return [
    lead.name,
    lead.niche,
    lead.city,
    lead.address,
    lead.phone,
    lead.email,
    lead.liveUrl,
    lead.mapsUrl,
    lead.website,
    lead.comments,
    lead.notes,
    lead.followUp,
    lead.reachedOut,
    lead.statusHistory,
    status.label,
    status.id.replace(/_/g, ' '),
  ]
    .map((value) => String(value || '').toLowerCase())
    .join(' ')
}

export function leadMatchesQuery(lead, query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return true
  return searchHaystack(lead).includes(q)
}

function matchesPipelineFilter(lead, pipeline) {
  if (!pipeline || pipeline === 'all') return true
  if (pipeline === 'live') return isLive(lead)
  if (pipeline === 'pending') return !isScrapedDone(lead)
  if (pipeline === 'ready') return isScrapedDone(lead) && !isLive(lead)
  if (pipeline === 'outreach') return isLive(lead) && !lead.decline && !isReached(lead)
  return true
}

export function filterLeads(leads = [], { query = '', status = 'all', pipeline = 'all' } = {}) {
  return leads.filter((lead) => {
    const matchesStatus = status === 'all' || deriveLeadStatus(lead).id === status
    return matchesStatus && leadMatchesQuery(lead, query) && matchesPipelineFilter(lead, pipeline)
  })
}

function normalizeHistoryEntry(entry) {
  if (!entry || typeof entry !== 'object') return null
  const at = sanitizeLeadText(entry.at || entry.date || '', 32)
  const from = sanitizeLeadText(entry.from || '', 40)
  const to = sanitizeLeadText(entry.to || '', 40)
  if (!at || !from || !to) return null
  return { at, from, to }
}

export function parseStatusHistory(raw) {
  if (raw == null) return []
  const text = String(raw).trim()
  if (!text) return []

  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeHistoryEntry).filter(Boolean)
      }
    } catch {
      /* fall through to line parsing */
    }
  }

  return text
    .split(/\n+/)
    .map((line) => {
      const match = line.trim().match(HISTORY_LINE_RE)
      if (!match) return null
      return normalizeHistoryEntry({ at: match[1], from: match[2], to: match[3] })
    })
    .filter(Boolean)
}

export function serializeStatusHistory(entries = []) {
  const lines = (Array.isArray(entries) ? entries : parseStatusHistory(entries))
    .map(normalizeHistoryEntry)
    .filter(Boolean)
    .map((entry) => `${entry.at}: ${entry.from} -> ${entry.to}`)

  let serialized = lines.join('\n')
  while (serialized.length > STATUS_HISTORY_MAX_LENGTH && lines.length > 1) {
    lines.shift()
    serialized = lines.join('\n')
  }
  return serialized.slice(0, STATUS_HISTORY_MAX_LENGTH)
}

export function appendStatusHistory(raw, { from, to, at } = {}) {
  const fromLabel = sanitizeLeadText(from, 40)
  const toLabel = sanitizeLeadText(to, 40)
  const date = sanitizeLeadText(at, 32)
  const current = parseStatusHistory(raw)
  if (!fromLabel || !toLabel || !date || fromLabel === toLabel) {
    return serializeStatusHistory(current)
  }
  current.push({ at: date, from: fromLabel, to: toLabel })
  return serializeStatusHistory(current)
}

export function todayStamp(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
