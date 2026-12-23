import nodemailer from 'nodemailer'
import {
  escapeHtml,
  isValidEmail,
  safeSubjectName,
  sanitizeContactInput,
} from './security.js'
import { appendContactInquiry } from './sheets/contactInquiries.js'

export const MIN_FILL_MS = 1500
export const GENERIC_REJECT = 'Unable to process this submission.'

const TOPIC_RE = /^[a-z0-9][a-z0-9-]{0,62}$/
const SOURCE_RE = /^[a-z0-9][a-z0-9/_-]{0,78}$/
const TIMELINE_RE = /^[a-z0-9][a-z0-9-]{0,38}$/

function trim(value, max) {
  return String(value ?? '')
    .trim()
    .slice(0, max)
}

function safeToken(value, pattern) {
  const token = trim(value, 80).toLowerCase()
  return pattern.test(token) ? token : ''
}

export function sanitizeInquiryInput(body = {}) {
  const base = sanitizeContactInput(body)
  return {
    ...base,
    companyWebsite: trim(body.companyWebsite, 200),
    topic: safeToken(body.topic, TOPIC_RE),
    source: safeToken(body.source, SOURCE_RE),
    timeline: safeToken(body.timeline, TIMELINE_RE),
    startedAt: body.startedAt,
    turnstileToken: trim(body.turnstileToken, 2048),
  }
}

export function isBotTrap(data, now = Date.now()) {
  if (data.website || data.companyWebsite) return true

  if (data.startedAt == null || data.startedAt === '') return false

  const startedAt = Number(data.startedAt)
  if (!Number.isFinite(startedAt)) return true
  if (startedAt > now + 5000) return true
  if (now - startedAt < MIN_FILL_MS) return true
  return false
}

export function validateInquiryPayload(data) {
  if (!data.name || !data.email || !data.message) {
    return { ok: false, message: 'Name, email, and message are required' }
  }
  if (!isValidEmail(data.email)) {
    return { ok: false, message: 'Please enter a valid email address' }
  }
  return { ok: true }
}

/**
 * Optional Cloudflare Turnstile hook.
 * Ships disabled. Set TURNSTILE_SECRET_KEY later to require a token.
 * Client widget can read VITE_TURNSTILE_SITE_KEY when that work is scheduled.
 */
export async function verifyTurnstileIfConfigured(token, { fetchImpl = fetch } = {}) {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return { ok: true, skipped: true }
  if (!token) return { ok: false }

  try {
    const body = new URLSearchParams()
    body.set('secret', secret)
    body.set('response', token)
    const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    })
    const result = await response.json().catch(() => ({}))
    return { ok: Boolean(result.success) }
  } catch (error) {
    console.error('Turnstile verification failed:', error)
    return { ok: false }
  }
}

function defaultCreateTransport() {
  const gmailUser = process.env.GMAIL_USER || 'kem.sales.us@gmail.com'
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '') || ''
  if (!gmailPassword) {
    const error = new Error('Email service is not configured')
    error.code = 'EMAIL_NOT_CONFIGURED'
    throw error
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailPassword,
    },
  })
}

function contextRows(data) {
  const rows = []
  if (data.topic) {
    rows.push(`
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Topic:</td>
                <td style="padding: 10px; background-color: white;">${escapeHtml(data.topic)}</td>
              </tr>`)
  }
  if (data.source) {
    rows.push(`
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Source:</td>
                <td style="padding: 10px; background-color: white;">${escapeHtml(data.source)}</td>
              </tr>`)
  }
  if (data.timeline) {
    rows.push(`
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Timeline:</td>
                <td style="padding: 10px; background-color: white;">${escapeHtml(data.timeline)}</td>
              </tr>`)
  }
  return rows.join('')
}

export function buildInquiryEmail(data) {
  const gmailUser = process.env.GMAIL_USER || 'kem.sales.us@gmail.com'
  const safeName = escapeHtml(data.name)
  const safeEmail = escapeHtml(data.email)
  const safePhone = escapeHtml(data.phone)
  const safeCompany = escapeHtml(data.company)
  const safeMessage = escapeHtml(data.message)

  return {
    from: gmailUser,
    to: 'kem.sales.us@gmail.com',
    subject: `New Contact Form Submission from ${safeSubjectName(data.name)}`,
    html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #001F3F; margin-bottom: 20px;">New Contact Form Submission</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F; width: 150px;">Name:</td>
                <td style="padding: 10px; background-color: white;">${safeName}</td>
              </tr>
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Email:</td>
                <td style="padding: 10px; background-color: white;">
                  <a href="mailto:${safeEmail}" style="color: #0EA5E9; text-decoration: none;">${safeEmail}</a>
                </td>
              </tr>
              ${data.phone ? `
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Phone:</td>
                <td style="padding: 10px; background-color: white;">${safePhone}</td>
              </tr>
              ` : ''}
              ${data.company ? `
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F;">Company:</td>
                <td style="padding: 10px; background-color: white;">${safeCompany}</td>
              </tr>
              ` : ''}
              ${contextRows(data)}
              <tr>
                <td style="padding: 10px; background-color: #f9f9f9; font-weight: bold; color: #001F3F; vertical-align: top;">Message:</td>
                <td style="padding: 10px; background-color: white; white-space: pre-wrap;">${safeMessage}</td>
              </tr>
            </table>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #708090; font-size: 12px;">
              <p>This email was sent from the KEM LLC contact form.</p>
              <p>Submitted on: ${escapeHtml(new Date().toLocaleString())}</p>
            </div>
          </div>
        </div>
      `,
    replyTo: data.email,
  }
}

export async function processContactRequest(body, deps = {}) {
  const now = deps.now ?? Date.now()
  const data = sanitizeInquiryInput(body)

  if (isBotTrap(data, now)) {
    return {
      status: 400,
      body: { success: false, message: GENERIC_REJECT },
    }
  }

  const turnstile = await verifyTurnstileIfConfigured(data.turnstileToken, {
    fetchImpl: deps.fetchImpl,
  })
  if (!turnstile.ok) {
    return {
      status: 400,
      body: { success: false, message: GENERIC_REJECT },
    }
  }

  const validation = validateInquiryPayload(data)
  if (!validation.ok) {
    return {
      status: 400,
      body: { success: false, message: validation.message },
    }
  }

  const createTransport = deps.createTransport || defaultCreateTransport
  const sendMail = deps.sendMail
  const appendInquiry = deps.appendInquiry || appendContactInquiry

  try {
    const mailOptions = buildInquiryEmail(data)
    if (typeof sendMail === 'function') {
      await sendMail(mailOptions)
    } else {
      const transporter = createTransport()
      await transporter.sendMail(mailOptions)
    }
  } catch (error) {
    if (error?.code === 'EMAIL_NOT_CONFIGURED') {
      console.error('GMAIL_APP_PASSWORD is not set in environment variables')
      return {
        status: 500,
        body: {
          success: false,
          message: 'Email service is not configured. Please contact support.',
        },
      }
    }
    console.error('Error sending contact email:', error)
    return {
      status: 500,
      body: { success: false, message: 'Failed to send email. Please try again later.' },
    }
  }

  try {
    const pipeline = await appendInquiry(data)
    if (pipeline?.skipped) {
      console.info('Contact inquiry email sent. Sheets pipeline skipped:', pipeline.reason)
    }
  } catch (error) {
    console.error('Contact inquiry email sent, but lead pipeline append failed:', error)
  }

  return {
    status: 200,
    body: { success: true, message: 'Email sent successfully' },
  }
}
