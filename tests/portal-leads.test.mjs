import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  LEAD_STATUSES,
  NOTES_MAX_LENGTH,
  STATUS_HISTORY_MAX_LENGTH,
  appendStatusHistory,
  countLeadsByStatus,
  deriveLeadStatus,
  filterLeads,
  leadMatchesQuery,
  parseStatusHistory,
  sanitizeLeadText,
  serializeStatusHistory,
  validateNotes,
} from '../src/lib/portalLeads.js'

const sampleLeads = [
  {
    name: 'Harbor Dental',
    niche: 'Dentist',
    city: 'Austin',
    address: '100 Main St',
    phone: '512-555-0100',
    email: 'hello@harbordental.example',
    liveUrl: 'https://harbor-dental.kem-llc.pages.dev',
    mapsUrl: 'https://maps.google.com/?q=harbor',
    comments: 'Asked for pricing',
    notes: 'Call back after lunch',
    followUp: 'Dec 24, 2026',
    reachedOut: '',
    decline: false,
    scrapedStatus: 'done',
  },
  {
    name: 'Oak Cafe',
    niche: 'Cafe',
    city: 'Dallas',
    address: '22 Oak Ave',
    phone: '214-555-0199',
    liveUrl: 'https://oak-cafe.kem-llc.pages.dev',
    comments: '',
    notes: '',
    followUp: '',
    reachedOut: 'Dec 20, 2026',
    decline: false,
    scrapedStatus: 'done',
  },
  {
    name: 'River Gym',
    niche: 'Gym',
    city: 'Houston',
    address: '9 River Rd',
    phone: '713-555-0111',
    liveUrl: '',
    comments: 'Not interested',
    notes: '',
    followUp: '',
    reachedOut: 'Dec 18, 2026',
    decline: true,
    scrapedStatus: 'done',
  },
  {
    name: 'Pending Shop',
    niche: 'Retail',
    city: 'Austin',
    phone: '512-555-0144',
    liveUrl: '',
    comments: '',
    notes: '',
    followUp: '',
    reachedOut: '',
    decline: false,
    scrapedStatus: '',
  },
]

describe('deriveLeadStatus', () => {
  it('returns New when a lead has not been reached and is not declined', () => {
    assert.equal(deriveLeadStatus(sampleLeads[3]).id, 'new')
    assert.equal(deriveLeadStatus(sampleLeads[3]).label, 'New')
  })

  it('returns Contacted when Reached Out is set', () => {
    assert.equal(deriveLeadStatus(sampleLeads[1]).id, 'contacted')
  })

  it('returns Follow up when a follow-up value is present and the lead is not declined', () => {
    const lead = { ...sampleLeads[1], followUp: 'Jan 4, 2027' }
    assert.equal(deriveLeadStatus(lead).id, 'follow_up')
  })

  it('returns Declined when Decline is Y even if other outreach fields are set', () => {
    assert.equal(deriveLeadStatus(sampleLeads[2]).id, 'declined')
  })

  it('treats missing outreach fields as New', () => {
    assert.equal(deriveLeadStatus({ name: 'Bare Lead' }).id, 'new')
  })
})

describe('countLeadsByStatus', () => {
  it('includes All plus each lead status with live counts', () => {
    const counts = countLeadsByStatus(sampleLeads)
    assert.equal(counts.all, 4)
    assert.equal(counts.new, 1)
    assert.equal(counts.contacted, 1)
    assert.equal(counts.follow_up, 1)
    assert.equal(counts.declined, 1)
    assert.deepEqual(
      LEAD_STATUSES.map((status) => status.id),
      ['new', 'contacted', 'follow_up', 'declined']
    )
  })
})

describe('leadMatchesQuery', () => {
  it('matches business name, location, phone, email, website, notes, and status', () => {
    const lead = sampleLeads[0]
    assert.equal(leadMatchesQuery(lead, 'harbor'), true)
    assert.equal(leadMatchesQuery(lead, 'austin'), true)
    assert.equal(leadMatchesQuery(lead, 'main st'), true)
    assert.equal(leadMatchesQuery(lead, '555-0100'), true)
    assert.equal(leadMatchesQuery(lead, 'harbordental.example'), true)
    assert.equal(leadMatchesQuery(lead, 'pages.dev'), true)
    assert.equal(leadMatchesQuery(lead, 'after lunch'), true)
    assert.equal(leadMatchesQuery(lead, 'pricing'), true)
    assert.equal(leadMatchesQuery(lead, 'follow up'), true)
    assert.equal(leadMatchesQuery(lead, 'no-such-lead'), false)
  })

  it('matches empty or missing optional fields without throwing', () => {
    assert.equal(leadMatchesQuery({ name: 'Solo' }, 'solo'), true)
    assert.equal(leadMatchesQuery({ name: 'Solo' }, 'gmail'), false)
    assert.equal(leadMatchesQuery(sampleLeads[3], ''), true)
  })
})

describe('filterLeads', () => {
  it('filters by status and keyword together', () => {
    const result = filterLeads(sampleLeads, { status: 'new', query: 'austin' })
    assert.deepEqual(
      result.map((lead) => lead.name),
      ['Pending Shop']
    )
  })

  it('returns an empty list when nothing matches', () => {
    assert.deepEqual(filterLeads(sampleLeads, { status: 'declined', query: 'cafe' }), [])
  })

  it('keeps pipeline filters used by the owner inventory table', () => {
    const live = filterLeads(sampleLeads, { pipeline: 'live' })
    assert.deepEqual(
      live.map((lead) => lead.name),
      ['Harbor Dental', 'Oak Cafe']
    )
    const pending = filterLeads(sampleLeads, { pipeline: 'pending' })
    assert.deepEqual(
      pending.map((lead) => lead.name),
      ['Pending Shop']
    )
  })
})

describe('status history', () => {
  it('parses missing or empty history as an empty list', () => {
    assert.deepEqual(parseStatusHistory(undefined), [])
    assert.deepEqual(parseStatusHistory(''), [])
    assert.deepEqual(parseStatusHistory('   '), [])
  })

  it('parses timestamped transition lines', () => {
    const parsed = parseStatusHistory('2026-12-23: New -> Contacted\n2026-12-24: Contacted -> Follow up')
    assert.equal(parsed.length, 2)
    assert.equal(parsed[0].at, '2026-12-23')
    assert.equal(parsed[0].from, 'New')
    assert.equal(parsed[0].to, 'Contacted')
    assert.equal(parsed[1].to, 'Follow up')
  })

  it('parses structured JSON history and serializes it back to readable lines', () => {
    const raw = JSON.stringify([
      { at: '2026-12-23', from: 'New', to: 'Contacted' },
      { at: '2026-12-24', from: 'Contacted', to: 'Declined' },
    ])
    const parsed = parseStatusHistory(raw)
    assert.equal(parsed[1].to, 'Declined')
    assert.equal(
      serializeStatusHistory(parsed),
      '2026-12-23: New -> Contacted\n2026-12-24: Contacted -> Declined'
    )
  })

  it('appends a transition and skips no-op status changes', () => {
    const first = appendStatusHistory('', { from: 'New', to: 'Contacted', at: '2026-12-23' })
    assert.equal(first, '2026-12-23: New -> Contacted')
    const same = appendStatusHistory(first, { from: 'Contacted', to: 'Contacted', at: '2026-12-24' })
    assert.equal(same, first)
    const next = appendStatusHistory(first, { from: 'Contacted', to: 'Follow up', at: '2026-12-24' })
    assert.equal(next, '2026-12-23: New -> Contacted\n2026-12-24: Contacted -> Follow up')
  })

  it('ignores malformed history lines instead of throwing', () => {
    const parsed = parseStatusHistory('not a history line\n2026-12-23: New -> Contacted')
    assert.equal(parsed.length, 1)
    assert.equal(parsed[0].to, 'Contacted')
  })
})

describe('note validation', () => {
  it('accepts empty notes and trims safe text', () => {
    assert.deepEqual(validateNotes(''), { ok: true, value: '' })
    assert.deepEqual(validateNotes('  Call Friday  '), { ok: true, value: 'Call Friday' })
  })

  it('rejects notes that exceed the length limit', () => {
    const result = validateNotes('x'.repeat(NOTES_MAX_LENGTH + 1))
    assert.equal(result.ok, false)
    assert.match(result.error, /2000/)
  })

  it('strips control characters while keeping newlines', () => {
    assert.equal(sanitizeLeadText('Hello\u0000 world\nNext', 2000), 'Hello world\nNext')
  })

  it('rejects non-string notes', () => {
    const result = validateNotes({ text: 'nope' })
    assert.equal(result.ok, false)
  })

  it('caps serialized status history length', () => {
    const long = `2026-12-23: New -> Contacted\n`.repeat(400)
    assert.ok(long.length > STATUS_HISTORY_MAX_LENGTH)
    const serialized = serializeStatusHistory(parseStatusHistory(long))
    assert.ok(serialized.length <= STATUS_HISTORY_MAX_LENGTH)
  })
})
