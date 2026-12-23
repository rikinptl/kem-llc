import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildLeadUpdatePayload, planLeadSheetWrites } from '../server/lib/sales/leadUpdate.js'

describe('buildLeadUpdatePayload', () => {
  it('accepts optional notes and status history with existing outreach fields', () => {
    const result = buildLeadUpdatePayload({
      comments: 'Left voicemail',
      reachedOut: 'Dec 23, 2026',
      followUp: '',
      decline: false,
      notes: 'Send pricing PDF',
      statusHistory: '2026-12-23: New -> Contacted',
    })
    assert.equal(result.ok, true)
    assert.equal(result.payload.notes, 'Send pricing PDF')
    assert.equal(result.payload.statusHistory, '2026-12-23: New -> Contacted')
    assert.equal(result.payload.reachedOut, 'Dec 23, 2026')
  })

  it('rejects notes that are too long', () => {
    const result = buildLeadUpdatePayload({ notes: 'n'.repeat(2001) })
    assert.equal(result.ok, false)
    assert.match(result.error, /Notes/)
  })

  it('rejects unsafe non-string notes', () => {
    const result = buildLeadUpdatePayload({ notes: ['array'] })
    assert.equal(result.ok, false)
  })

  it('returns an error when no updatable fields are present', () => {
    const result = buildLeadUpdatePayload({})
    assert.equal(result.ok, false)
    assert.match(result.error, /No fields/)
  })
})

describe('planLeadSheetWrites', () => {
  const headerWithOptional = [
    'Business Name',
    'Comments',
    'Reached Out',
    'Follow up',
    'Decline',
    'Notes',
    'Status History',
  ]
  const headerLegacy = ['Business Name', 'Comments', 'Reached Out', 'Follow up', 'Decline']

  it('writes notes and history when optional columns exist', () => {
    const plan = planLeadSheetWrites({
      headerRow: headerWithOptional,
      rowIndex: 4,
      current: {
        reachedOut: '',
        followUp: '',
        decline: false,
        statusHistory: '',
      },
      fields: {
        reachedOut: 'Dec 23, 2026',
        notes: 'Call after 3pm',
      },
      today: '2026-12-23',
    })
    assert.equal(plan.ok, true)
    const ranges = plan.writes.map((write) => write.range)
    assert.ok(ranges.some((range) => range.includes('F4')))
    assert.ok(ranges.some((range) => range.includes('G4')))
    const historyWrite = plan.writes.find((write) => write.range.includes('G4'))
    assert.equal(historyWrite.values[0][0], '2026-12-23: New -> Contacted')
  })

  it('skips missing optional columns without failing the rest of the update', () => {
    const plan = planLeadSheetWrites({
      headerRow: headerLegacy,
      rowIndex: 3,
      current: { reachedOut: '', followUp: '', decline: false, statusHistory: '' },
      fields: {
        comments: 'Still works',
        notes: 'Would need a Notes column',
        statusHistory: '2026-12-23: New -> Contacted',
      },
      today: '2026-12-23',
    })
    assert.equal(plan.ok, true)
    assert.equal(plan.writes.length, 1)
    assert.equal(plan.writes[0].values[0][0], 'Still works')
    assert.deepEqual(plan.skipped.sort(), ['notes', 'statusHistory'])
  })

  it('does not append history when derived status stays the same', () => {
    const plan = planLeadSheetWrites({
      headerRow: headerWithOptional,
      rowIndex: 2,
      current: {
        reachedOut: 'Dec 20, 2026',
        followUp: '',
        decline: false,
        statusHistory: '2026-12-20: New -> Contacted',
      },
      fields: { comments: 'Second call' },
      today: '2026-12-23',
    })
    assert.equal(plan.ok, true)
    assert.equal(
      plan.writes.some((write) => write.range.includes('G2')),
      false
    )
  })
})
