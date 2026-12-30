import { cert, getApps, initializeApp } from 'firebase-admin/app'

export const PORTAL_TEST_PROJECT_ID = 'kem-llc-web'
export const PORTAL_TEST_UID_PREFIX = 'kemtest-'

export function requireEnv(name) {
  const value = String(process.env[name] || '').trim()
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

export function requireTestEmail(name) {
  const email = requireEnv(name).toLowerCase()
  if (!email.includes('@') || email.endsWith('@example.com')) {
    throw new Error(`${name} must be a real test inbox, not an @example.com placeholder`)
  }
  return email
}

export function loadKemLlcWebServiceAccount() {
  const raw = requireEnv('FIREBASE_SERVICE_ACCOUNT_JSON')
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must be valid JSON')
  }

  const projectId = String(parsed.project_id || '').trim()
  if (projectId !== PORTAL_TEST_PROJECT_ID) {
    throw new Error(
      `FIREBASE_SERVICE_ACCOUNT_JSON project_id must be ${PORTAL_TEST_PROJECT_ID}, got ${projectId || 'missing'}`
    )
  }
  return parsed
}

export function initPortalTestAdmin() {
  const serviceAccount = loadKemLlcWebServiceAccount()
  if (!getApps().length) {
    initializeApp({
      credential: cert(serviceAccount),
      projectId: PORTAL_TEST_PROJECT_ID,
    })
  }
  return serviceAccount
}

export function isPortalTestAuthUser(user) {
  const uid = String(user?.uid || '')
  const claims = user?.customClaims || {}
  return claims.isTestData === true || uid.startsWith(PORTAL_TEST_UID_PREFIX)
}
