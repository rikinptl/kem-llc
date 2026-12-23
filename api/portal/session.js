import { verifyFirebaseToken } from '../../server/lib/verifyAuth.js'
import { resolvePortalAccess } from '../../server/lib/portalAccess.js'
import {
  applyCors,
  checkRateLimit,
  getClientIp,
  rejectDisallowedOrigin,
} from '../../server/lib/security.js'

export default async function handler(req, res) {
  applyCors(req, res, {
    methods: 'GET, OPTIONS',
    headers: 'Authorization, Content-Type',
  })

  if (req.method === 'OPTIONS') {
    if (rejectDisallowedOrigin(req, res)) return
    return res.status(200).end()
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (rejectDisallowedOrigin(req, res)) return

  const ip = getClientIp(req)
  const rate = await checkRateLimit(`portal-session:${ip}`, { windowMs: 60 * 1000, max: 60 })
  if (!rate.ok) {
    res.setHeader('Retry-After', String(rate.retryAfter))
    return res.status(429).json({ error: 'Too many requests. Please try again later.' })
  }

  const auth = await verifyFirebaseToken(req)
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error })
  }

  const access = resolvePortalAccess(auth.email)
  if (!access.isAllowed) {
    return res.status(403).json({ error: 'This account is not authorized' })
  }

  return res.status(200).json({
    email: access.email,
    roles: access.roles,
    isOwner: access.isOwner,
    isSales: access.isSales,
    isAllowed: access.isAllowed,
    destination: access.destination,
  })
}
