/** Google Sheets lead rows: header is row 1, data starts at row 2. Fetch range is A1:O1000. */
export const MIN_LEAD_ROW_INDEX = 2
export const MAX_LEAD_ROW_INDEX = 1000

/**
 * Strictly parse a sheet rowIndex.
 * Accepts a safe integer or a digit-only string. Rejects header row 1, non-integers,
 * NaN, extra characters, negatives, and values outside the sheet range.
 */
export function parseLeadRowIndex(value) {
  if (value === undefined || value === null || value === '') {
    return { ok: false, error: 'rowIndex is required' }
  }

  if (typeof value === 'boolean' || typeof value === 'object') {
    return { ok: false, error: 'rowIndex must be a positive integer' }
  }

  let parsed
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || !Number.isSafeInteger(value)) {
      return { ok: false, error: 'rowIndex must be a positive integer' }
    }
    parsed = value
  } else if (typeof value === 'string') {
    if (!/^[0-9]+$/.test(value)) {
      return { ok: false, error: 'rowIndex must be a positive integer' }
    }
    parsed = Number(value)
    if (!Number.isSafeInteger(parsed)) {
      return { ok: false, error: 'rowIndex must be a positive integer' }
    }
  } else {
    return { ok: false, error: 'rowIndex must be a positive integer' }
  }

  if (parsed < MIN_LEAD_ROW_INDEX || parsed > MAX_LEAD_ROW_INDEX) {
    return { ok: false, error: 'rowIndex is out of range' }
  }

  return { ok: true, value: parsed }
}

export function isRowIndexProvided(value) {
  return value !== undefined && value !== null && value !== ''
}
