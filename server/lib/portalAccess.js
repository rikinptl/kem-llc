/** Server-side portal allow-lists. Never read VITE_* email lists here. */

function parseEmailList(raw) {
  if (!raw) return []
  return String(raw)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

let warnedMissingOwners = false

export function getOwnerEmailsServer() {
  const list = parseEmailList(process.env.OWNER_EMAILS?.trim() || '')
  if (list.length === 0 && !warnedMissingOwners) {
    console.warn('OWNER_EMAILS is missing or empty; owner allow-list is empty (fail closed)')
    warnedMissingOwners = true
  }
  return list
}

export function getColleagueEmailsServer() {
  return parseEmailList(process.env.COLLEAGUE_EMAILS?.trim() || '')
}

export function resolvePortalAccess(email) {
  const normalized = String(email || '')
    .trim()
    .toLowerCase()
  const owners = getOwnerEmailsServer()
  const colleagues = getColleagueEmailsServer()
  const isOwner = Boolean(normalized) && owners.includes(normalized)
  const isColleague = Boolean(normalized) && colleagues.includes(normalized)
  const isSales = isOwner || isColleague
  const isAllowed = isOwner || isColleague
  const roles = []
  if (isOwner) roles.push('owner')
  if (isSales) roles.push('sales')
  if (isAllowed) roles.push('allowed')

  let destination = '/portal'
  if (isOwner) destination = '/portal/owner'
  else if (isColleague) destination = '/portal/sales'

  return {
    email: normalized,
    isOwner,
    isSales,
    isAllowed,
    roles,
    destination,
  }
}

export function resetPortalAccessWarningsForTests() {
  warnedMissingOwners = false
}
