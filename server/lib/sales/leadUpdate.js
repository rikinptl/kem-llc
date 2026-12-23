import {
  NOTES_MAX_LENGTH,
  SHORT_FIELD_MAX_LENGTH,
  STATUS_HISTORY_MAX_LENGTH,
  appendStatusHistory,
  deriveLeadStatus,
  sanitizeLeadText,
  todayStamp,
  validateNotes,
  validateStatusHistory,
} from '../../../src/lib/portalLeads.js'

function headerIndex(headerRow) {
  const map = new Map()
  headerRow.forEach((name, index) => {
    const key = String(name || '').trim()
    if (key) map.set(key, index)
  })
  return map
}

function columnLetter(index) {
  let n = index + 1
  let s = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    s = String.fromCharCode(65 + rem) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function optionalString(value, maxLength, label) {
  if (value === undefined) return { ok: true, skip: true }
  if (typeof value !== 'string' && typeof value !== 'number') {
    return { ok: false, error: `${label} must be text` }
  }
  const text = String(value)
  if (text.length > maxLength) {
    return { ok: false, error: `${label} must be ${maxLength} characters or fewer` }
  }
  return { ok: true, value: sanitizeLeadText(text, maxLength) }
}

export function buildLeadUpdatePayload(body = {}) {
  const payload = {}

  if (body.comments !== undefined) {
    const comments = optionalString(body.comments, NOTES_MAX_LENGTH, 'Comments')
    if (!comments.ok) return comments
    payload.comments = comments.value
  }
  if (body.reachedOut !== undefined) {
    const reachedOut = optionalString(body.reachedOut, SHORT_FIELD_MAX_LENGTH, 'Reached out')
    if (!reachedOut.ok) return reachedOut
    payload.reachedOut = reachedOut.value
  }
  if (body.followUp !== undefined) {
    const followUp = optionalString(body.followUp, SHORT_FIELD_MAX_LENGTH, 'Follow up')
    if (!followUp.ok) return followUp
    payload.followUp = followUp.value
  }
  if (body.decline !== undefined) {
    payload.decline = Boolean(body.decline)
  }
  if (body.notes !== undefined) {
    const notes = validateNotes(body.notes)
    if (!notes.ok) return notes
    payload.notes = notes.value
  }
  if (body.statusHistory !== undefined) {
    const history = validateStatusHistory(body.statusHistory)
    if (!history.ok) return history
    payload.statusHistory = history.value
  }

  if (Object.keys(payload).length === 0) {
    return { ok: false, error: 'No fields to update' }
  }

  return { ok: true, payload }
}

function pushWrite(writes, col, header, rowIndex, value) {
  if (!col.has(header)) return false
  writes.push({
    range: `Sheet1!${columnLetter(col.get(header))}${rowIndex}`,
    values: [[value]],
  })
  return true
}

export function planLeadSheetWrites({ headerRow, rowIndex, current = {}, fields = {}, today = todayStamp() }) {
  if (!rowIndex || rowIndex < 2) {
    return { ok: false, error: 'Invalid row index' }
  }

  const col = headerIndex(headerRow || [])
  const writes = []
  const skipped = []

  if (fields.comments !== undefined) {
    if (!pushWrite(writes, col, 'Comments', rowIndex, fields.comments)) skipped.push('comments')
  }
  if (fields.reachedOut !== undefined) {
    if (!pushWrite(writes, col, 'Reached Out', rowIndex, fields.reachedOut)) skipped.push('reachedOut')
  }
  if (fields.followUp !== undefined) {
    if (!pushWrite(writes, col, 'Follow up', rowIndex, fields.followUp)) skipped.push('followUp')
  }
  if (fields.decline !== undefined) {
    if (!pushWrite(writes, col, 'Decline', rowIndex, fields.decline ? 'Y' : '')) skipped.push('decline')
  }
  if (fields.notes !== undefined) {
    if (!pushWrite(writes, col, 'Notes', rowIndex, fields.notes)) skipped.push('notes')
  }

  const nextLead = {
    reachedOut: fields.reachedOut !== undefined ? fields.reachedOut : current.reachedOut,
    followUp: fields.followUp !== undefined ? fields.followUp : current.followUp,
    decline: fields.decline !== undefined ? Boolean(fields.decline) : Boolean(current.decline),
  }
  const previousStatus = deriveLeadStatus(current)
  const nextStatus = deriveLeadStatus(nextLead)
  const statusChanged = previousStatus.id !== nextStatus.id

  let nextHistory = current.statusHistory || ''
  if (fields.statusHistory !== undefined) {
    nextHistory = fields.statusHistory
  }
  if (statusChanged) {
    nextHistory = appendStatusHistory(nextHistory, {
      from: previousStatus.label,
      to: nextStatus.label,
      at: today,
    })
  }

  const shouldWriteHistory = fields.statusHistory !== undefined || statusChanged
  if (shouldWriteHistory) {
    if (!pushWrite(writes, col, 'Status History', rowIndex, nextHistory)) skipped.push('statusHistory')
  }

  if (writes.length === 0 && skipped.length === 0) {
    return { ok: false, error: 'No editable columns found in sheet header row' }
  }

  return {
    ok: true,
    writes,
    skipped,
    nextStatus: nextStatus.id,
    statusHistory: nextHistory,
  }
}
