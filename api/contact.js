import {
  applyCors,
  checkRateLimit,
  getClientIp,
  rejectDisallowedOrigin,
} from '../server/lib/security.js'
import { processContactRequest } from '../server/lib/contactRequest.js'

export default async function handler(req, res) {
  applyCors(req, res, { methods: 'POST, OPTIONS', headers: 'Content-Type' })

  if (req.method === 'OPTIONS') {
    if (rejectDisallowedOrigin(req, res)) return
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    })
  }

  if (rejectDisallowedOrigin(req, res)) return

  const ip = getClientIp(req)
  const rate = await checkRateLimit(`contact:${ip}`, { windowMs: 15 * 60 * 1000, max: 5 })
  if (!rate.ok) {
    res.setHeader('Retry-After', String(rate.retryAfter))
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again later.',
    })
  }

  try {
    const result = await processContactRequest(req.body)
    return res.status(result.status).json(result.body)
  } catch (error) {
    console.error('Error handling contact request:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to send email. Please try again later.',
    })
  }
}
