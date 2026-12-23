import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { leadFromSheetRow } from '../server/lib/sheets/leads.js'

describe('leadFromSheetRow', () => {
  it('maps optional notes and history columns when present', () => {
    const header = [
      'Business Name',
      'Niche',
      'Phone',
      'City',
      'Address',
      'Scraped Status',
      'Live URL',
      'Google Maps URL',
      'Site Created',
      'Rating',
      'Comments',
      'Reached Out',
      'Follow up',
      'Decline',
      'Email',
      'Notes',
      'Status History',
    ]
    const row = [
      'Harbor Dental',
      'Dentist',
      '512-555-0100',
      'Austin',
      '100 Main St',
      'done',
      'https://example.dev',
      'https://maps.google.com',
      '2026-12-20',
      '4.8',
      'Asked for pricing',
      '',
      '',
      '',
      'hello@harbordental.example',
      'Call after lunch',
      '2026-12-23: New -> Contacted',
    ]
    const lead = leadFromSheetRow(row, header, 2)
    assert.equal(lead.notes, 'Call after lunch')
    assert.equal(lead.statusHistory, '2026-12-23: New -> Contacted')
    assert.equal(lead.email, 'hello@harbordental.example')
    assert.equal(lead.rowIndex, 2)
  })

  it('keeps working when notes, history, and email columns are missing', () => {
    const header = ['Business Name', 'Phone', 'City', 'Comments']
    const row = ['Oak Cafe', '214-555-0199', 'Dallas', '']
    const lead = leadFromSheetRow(row, header, 5)
    assert.equal(lead.name, 'Oak Cafe')
    assert.equal(lead.notes, '')
    assert.equal(lead.statusHistory, '')
    assert.equal(lead.email, '')
    assert.equal(lead.comments, '')
  })
})
