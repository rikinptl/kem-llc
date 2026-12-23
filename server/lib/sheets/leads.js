import { google } from 'googleapis'
import { planLeadSheetWrites } from '../sales/leadUpdate.js'

const READONLY_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly'
const READWRITE_SCOPE = 'https://www.googleapis.com/auth/spreadsheets'

function getAuth(write = false) {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set')
  const credentials = JSON.parse(raw)
  return new google.auth.GoogleAuth({
    credentials,
    scopes: [write ? READWRITE_SCOPE : READONLY_SCOPE],
  })
}

function headerIndex(headerRow) {
  const map = new Map()
  headerRow.forEach((name, index) => {
    const key = name.trim()
    if (key) map.set(key, index)
  })
  return map
}

function cell(row, col, name) {
  const index = col.get(name)
  if (index === undefined) return ''
  return row[index] ?? ''
}

function parseRating(raw) {
  if (!raw?.trim()) return null
  const n = Number.parseFloat(raw.trim())
  return Number.isFinite(n) && n > 0 ? n : null
}

export function leadKey(name, phone) {
  return `${String(name || '').trim()}::${String(phone || '').trim()}`
}

export function leadFromSheetRow(row, headerRow, rowIndex) {
  const col = headerIndex(headerRow || [])
  const name = cell(row, col, 'Business Name')
  if (!String(name).trim()) return null
  return {
    rowIndex,
    name,
    niche: cell(row, col, 'Niche'),
    phone: cell(row, col, 'Phone'),
    city: cell(row, col, 'City'),
    address: cell(row, col, 'Address'),
    scrapedStatus: cell(row, col, 'Scraped Status'),
    liveUrl: cell(row, col, 'Live URL'),
    mapsUrl: cell(row, col, 'Google Maps URL'),
    siteCreatedAt: cell(row, col, 'Site Created').trim() || null,
    rating: parseRating(cell(row, col, 'Rating')),
    comments: cell(row, col, 'Comments'),
    reachedOut: cell(row, col, 'Reached Out'),
    followUp: cell(row, col, 'Follow up'),
    decline: cell(row, col, 'Decline').trim().toUpperCase() === 'Y',
    email: cell(row, col, 'Email'),
    notes: cell(row, col, 'Notes'),
    statusHistory: cell(row, col, 'Status History'),
  }
}

function rowToLead(row, col, rowIndex) {
  const headerRow = []
  for (const [name, index] of col.entries()) {
    headerRow[index] = name
  }
  return leadFromSheetRow(row, headerRow, rowIndex)
}

export async function fetchLeadsFromSheet() {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID is not set')

  const auth = getAuth(false)
  const sheets = google.sheets({ version: 'v4', auth })
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: 'Sheet1!A1:ZZ1000',
  })

  const rows = res.data.values ?? []
  if (rows.length <= 1) return []

  const col = headerIndex(rows[0])
  return rows
    .slice(1)
    .map((row, i) => rowToLead(row, col, i + 2))
    .filter(Boolean)
}

async function fetchLeadRow(sheets, spreadsheetId, rowIndex) {
  const headerRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: 'Sheet1!1:1',
  })
  const headerRow = headerRes.data.values?.[0] ?? []
  const rowRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `Sheet1!A${rowIndex}:ZZ${rowIndex}`,
  })
  const row = rowRes.data.values?.[0] ?? []
  return {
    headerRow,
    lead: leadFromSheetRow(row, headerRow, rowIndex) || {
      rowIndex,
      reachedOut: '',
      followUp: '',
      decline: false,
      statusHistory: '',
    },
  }
}

const SALES_EDITABLE = {
  Comments: 'comments',
  'Reached Out': 'reachedOut',
  Decline: 'decline',
  'Follow up': 'followUp',
  Notes: 'notes',
  'Status History': 'statusHistory',
}

export async function updateLeadOutreach(rowIndex, fields) {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID is not set')
  if (!rowIndex || rowIndex < 2) throw new Error('Invalid row index')

  const auth = getAuth(true)
  const sheets = google.sheets({ version: 'v4', auth })
  const { headerRow, lead } = await fetchLeadRow(sheets, spreadsheetId, rowIndex)
  const plan = planLeadSheetWrites({
    headerRow,
    rowIndex,
    current: lead,
    fields,
  })

  if (!plan.ok) {
    throw new Error(plan.error)
  }

  if (plan.writes.length > 0) {
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: plan.writes,
      },
    })
  }

  return {
    updated: plan.writes.length,
    skipped: plan.skipped,
    statusHistory: plan.statusHistory,
  }
}

export { SALES_EDITABLE }
