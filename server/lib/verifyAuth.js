import {
  getColleagueEmailsServer,
  getOwnerEmailsServer,
} from './portalAccess.js'

let warnedViteFirebaseApiKey = false

function getFirebaseApiKey() {
  if (process.env.FIREBASE_API_KEY) return process.env.FIREBASE_API_KEY
  const fallback = process.env.VITE_FIREBASE_API_KEY || ''
  if (fallback && !warnedViteFirebaseApiKey) {
    warnedViteFirebaseApiKey = true
    console.warn(
      'FIREBASE_API_KEY is not set; falling back to VITE_FIREBASE_API_KEY for server token verification'
    )
  }
  return fallback
}

export function resetFirebaseApiKeyWarningForTests() {
  warnedViteFirebaseApiKey = false
}

function isEmailVerified(user) {
  return user?.emailVerified === true || user?.email_verified === true
}

export async function verifyFirebaseToken(req) {
  const header = req.headers.authorization || req.headers.Authorization
  if (!header?.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing authorization token' }
  }

  const idToken = header.slice(7).trim()
  const apiKey = getFirebaseApiKey()
  if (!apiKey) {
    console.error('FIREBASE_API_KEY is not configured on server')
    return { ok: false, status: 500, error: 'Authentication is not configured' }
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  )

  if (!res.ok) {
    return { ok: false, status: 401, error: 'Invalid or expired session' }
  }

  const data = await res.json()
  const user = data?.users?.[0]
  const email = user?.email?.toLowerCase()?.trim()
  if (!email || !isEmailVerified(user)) {
    return { ok: false, status: 403, error: 'Email verification required' }
  }

  return { ok: true, email, uid: user.localId }
}

export async function verifyOwnerRequest(req) {
  const auth = await verifyFirebaseToken(req)
  if (!auth.ok) return auth

  const owners = getOwnerEmailsServer()
  if (owners.length === 0) {
    console.warn('OWNER_EMAILS is not configured; denying owner access')
    return { ok: false, status: 403, error: 'Owner access required' }
  }

  if (!owners.includes(auth.email)) {
    return { ok: false, status: 403, error: 'Owner access required' }
  }

  return auth
}

export async function verifySalesRequest(req) {
  const auth = await verifyFirebaseToken(req)
  if (!auth.ok) return auth

  const owners = getOwnerEmailsServer()
  const colleagues = getColleagueEmailsServer()
  const allowed = [...new Set([...owners, ...colleagues])]

  if (allowed.length === 0) {
    console.warn('OWNER_EMAILS and COLLEAGUE_EMAILS are not configured; denying sales access')
    return { ok: false, status: 403, error: 'Sales dashboard access required' }
  }

  if (!allowed.includes(auth.email)) {
    return { ok: false, status: 403, error: 'Sales dashboard access required' }
  }

  return { ...auth, isOwner: owners.includes(auth.email) }
}
