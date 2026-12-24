import { google } from 'googleapis'

const WRITE_SCOPE = 'https://www.googleapis.com/auth/spreadsheets'

function getContactSpreadsheetId() {
  return (
    process.env.GOOGLE_SHEETS_CONTACT_SPREADSHEET_ID ||
    process.env.GOOGLE_SHEETS_INQUIRIES_SPREADSHEET_ID ||
    ''
  ).trim()
}

function getContactSheetName() {
  return (process.env.GOOGLE_SHEETS_CONTACT_SHEET || 'ContactInquiries').trim() || 'ContactInquiries'
}

export function contactPipelineConfigured() {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON && getContactSpreadsheetId())
}

function getWriteAuth() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set')
  const credentials = JSON.parse(raw)
  return new google.auth.GoogleAuth({
    credentials,
    scopes: [WRITE_SCOPE],
  })
}

/**
 * Append a website inquiry to the optional contact pipeline sheet.
 * Skips cleanly when contact Sheets env vars are absent.
 * Does not write to the sales outreach leads sheet.
 */
export async function appendContactInquiry(inquiry) {
  if (!contactPipelineConfigured()) {
    return { skipped: true, reason: 'contact_sheets_not_configured' }
  }

  const spreadsheetId = getContactSpreadsheetId()
  const sheetName = getContactSheetName()
  const auth = getWriteAuth()
  const sheets = google.sheets({ version: 'v4', auth })

  const values = [[
    new Date().toISOString(),
    inquiry.name || '',
    inquiry.email || '',
    inquiry.phone || '',
    inquiry.company || '',
    inquiry.topic || '',
    inquiry.source || '',
    inquiry.timeline || '',
    inquiry.message || '',
    'website-contact',
  ]]

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:J`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values },
  })

  return { skipped: false }
}
