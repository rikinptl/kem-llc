export async function fetchPortalSession(firebaseUser) {
  if (!firebaseUser) {
    const error = new Error('Unable to verify portal access')
    error.status = 401
    throw error
  }

  const token = await firebaseUser.getIdToken()
  const res = await fetch('/api/portal/session', {
    headers: { Authorization: `Bearer ${token}` },
  })

  let json = {}
  try {
    json = await res.json()
  } catch {
    json = {}
  }

  if (!res.ok) {
    const error = new Error(json.error || 'Unable to verify portal access')
    error.status = res.status
    throw error
  }

  return json
}
