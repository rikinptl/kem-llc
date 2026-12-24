import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  GENERIC_REJECT,
  MIN_FILL_MS,
  isBotTrap,
  processContactRequest,
  sanitizeInquiryInput,
} from '../server/lib/contactRequest.js'
import { appendContactInquiry, contactPipelineConfigured } from '../server/lib/sheets/contactInquiries.js'
import { buildContactHref, parseContactSearch, contextPrefillMessage } from '../src/lib/contactContext.js'
import {
  ORGANIZATION_JSON_LD,
  SERVICES_JSON_LD,
  WEBSITE_JSON_LD,
  breadcrumbJsonLd,
} from '../src/lib/structuredData.js'
import { outboundDestination, trackEvent } from '../src/lib/analytics.js'

const validBody = {
  name: 'Alex Rivera',
  email: 'alex@example.com',
  phone: '555-0100',
  company: 'Rivera HVAC',
  message: 'We need help with missed calls.',
  topic: 'shantam-labs',
  source: 'services',
  startedAt: Date.now() - 4000,
}

function mockMail() {
  const sent = []
  return {
    sent,
    sendMail: async (mail) => {
      sent.push(mail)
      return { messageId: 'mock' }
    },
  }
}

describe('contact context URLs', () => {
  it('builds clean query params and parses them back', () => {
    const href = buildContactHref({ topic: 'Shantam Labs', source: 'services' })
    assert.equal(href, '/contact?source=services')

    const clean = buildContactHref({ topic: 'shantam-labs', source: 'services', timeline: 'sprint' })
    assert.equal(clean, '/contact?topic=shantam-labs&source=services&timeline=sprint')
    assert.deepEqual(parseContactSearch('?topic=managed-it&source=solutions'), {
      topic: 'managed-it',
      source: 'solutions',
      timeline: '',
    })
    assert.equal(parseContactSearch('').topic, '')
    assert.match(contextPrefillMessage({ topic: 'bidbeacon', source: 'services' }), /BidBeacon/)
  })
})

describe('contact request handling', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    process.env.GMAIL_APP_PASSWORD = 'test-password'
    delete process.env.TURNSTILE_SECRET_KEY
    delete process.env.GOOGLE_SHEETS_CONTACT_SPREADSHEET_ID
    delete process.env.GOOGLE_SHEETS_INQUIRIES_SPREADSHEET_ID
  })

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) delete process.env[key]
    }
    Object.assign(process.env, originalEnv)
  })

  it('accepts a valid submission with prefilled context and sends email plus pipeline', async () => {
    const mail = mockMail()
    const appended = []
    const result = await processContactRequest(validBody, {
      now: Date.now(),
      sendMail: mail.sendMail,
      appendInquiry: async (inquiry) => {
        appended.push(inquiry)
        return { skipped: false }
      },
    })

    assert.equal(result.status, 200)
    assert.equal(result.body.success, true)
    assert.equal(mail.sent.length, 1)
    assert.match(mail.sent[0].html, /shantam-labs/)
    assert.match(mail.sent[0].html, /services/)
    assert.equal(appended.length, 1)
    assert.equal(appended[0].topic, 'shantam-labs')
    assert.equal(appended[0].source, 'services')
  })

  it('rejects honeypot fills with a generic 400 and does not send mail', async () => {
    const mail = mockMail()
    const result = await processContactRequest(
      { ...validBody, companyWebsite: 'https://spam.example' },
      { sendMail: mail.sendMail, appendInquiry: async () => ({ skipped: true }) }
    )
    assert.equal(result.status, 400)
    assert.equal(result.body.message, GENERIC_REJECT)
    assert.equal(mail.sent.length, 0)
  })

  it('rejects legacy website honeypot fills', async () => {
    const result = await processContactRequest(
      { ...validBody, website: 'https://spam.example' },
      { sendMail: async () => {}, appendInquiry: async () => ({ skipped: true }) }
    )
    assert.equal(result.status, 400)
    assert.equal(result.body.message, GENERIC_REJECT)
  })

  it('rejects submissions faster than the minimum fill time', async () => {
    const now = Date.now()
    const mail = mockMail()
    const result = await processContactRequest(
      { ...validBody, startedAt: now - (MIN_FILL_MS - 200) },
      { now, sendMail: mail.sendMail, appendInquiry: async () => ({ skipped: true }) }
    )
    assert.equal(result.status, 400)
    assert.equal(result.body.message, GENERIC_REJECT)
    assert.equal(mail.sent.length, 0)
  })

  it('returns 400 when required fields are missing', async () => {
    const result = await processContactRequest(
      { ...validBody, email: '', message: '' },
      { sendMail: async () => {}, appendInquiry: async () => ({ skipped: true }) }
    )
    assert.equal(result.status, 400)
    assert.match(result.body.message, /required/i)
  })

  it('still succeeds when the optional Sheets pipeline is absent', async () => {
    const mail = mockMail()
    const result = await processContactRequest(validBody, {
      sendMail: mail.sendMail,
      appendInquiry: appendContactInquiry,
    })
    assert.equal(contactPipelineConfigured(), false)
    assert.equal(result.status, 200)
    assert.equal(mail.sent.length, 1)
  })

  it('logs pipeline failure without leaking internals or failing the client', async () => {
    const mail = mockMail()
    const result = await processContactRequest(validBody, {
      sendMail: mail.sendMail,
      appendInquiry: async () => {
        throw new Error('sheets exploded with secret-token-xyz')
      },
    })
    assert.equal(result.status, 200)
    assert.equal(result.body.success, true)
    assert.equal(JSON.stringify(result.body).includes('secret-token-xyz'), false)
  })

  it('returns a generic 500 when email delivery fails', async () => {
    const result = await processContactRequest(validBody, {
      sendMail: async () => {
        throw new Error('smtp password invalid')
      },
      appendInquiry: async () => ({ skipped: true }),
    })
    assert.equal(result.status, 500)
    assert.equal(result.body.message.includes('smtp password'), false)
  })
})

describe('spam helpers', () => {
  it('treats filled honeypots as traps', () => {
    const data = sanitizeInquiryInput({ ...validBody, companyWebsite: 'bot' })
    assert.equal(isBotTrap(data), true)
  })
})

describe('structured data', () => {
  it('uses verified public Organization facts', () => {
    assert.equal(ORGANIZATION_JSON_LD['@type'], 'Organization')
    assert.equal(ORGANIZATION_JSON_LD.name, 'KEM LLC')
    assert.equal(ORGANIZATION_JSON_LD.url, 'https://kemtrade.us')
    assert.equal(ORGANIZATION_JSON_LD.email, 'kem.sales.us@gmail.com')
    assert.equal(ORGANIZATION_JSON_LD.logo, 'https://kemtrade.us/kem-icon-512.png')
  })

  it('includes WebSite, Service, SoftwareApplication, and BreadcrumbList graphs', () => {
    assert.equal(WEBSITE_JSON_LD['@type'], 'WebSite')
    assert.equal(WEBSITE_JSON_LD.url, 'https://kemtrade.us')
    const types = SERVICES_JSON_LD['@graph'].map((node) => node['@type'])
    assert.deepEqual(types, ['Service', 'Service', 'SoftwareApplication'])
    const blob = JSON.stringify(SERVICES_JSON_LD)
    assert.match(blob, /not affiliated with or endorsed by SAM.gov/)
    assert.equal(blob.includes('\u2014'), false)
    const crumbs = breadcrumbJsonLd('/services')
    assert.equal(crumbs['@type'], 'BreadcrumbList')
    assert.equal(crumbs.itemListElement[1].item, 'https://kemtrade.us/services')
    assert.equal(breadcrumbJsonLd('/portal'), null)
  })
})

describe('analytics', () => {
  const listeners = new Map()

  beforeEach(() => {
    listeners.clear()
    globalThis.window = {
      location: { pathname: '/services' },
      dataLayer: [],
      gtagCalls: [],
      posthogCalls: [],
      vaCalls: [],
      gtag(event, name, payload) {
        this.gtagCalls.push({ event, name, payload })
      },
      posthog: {
        capture(name, payload) {
          globalThis.window.posthogCalls.push({ name, payload })
        },
      },
      va(command, payload) {
        globalThis.window.vaCalls.push({ command, payload })
      },
      dispatchEvent(event) {
        const list = listeners.get(event.type) || []
        list.forEach((fn) => fn(event))
        return true
      },
      addEventListener(type, fn) {
        const list = listeners.get(type) || []
        list.push(fn)
        listeners.set(type, list)
      },
    }
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init) {
        this.type = type
        this.detail = init?.detail
      }
    }
  })

  afterEach(() => {
    delete globalThis.window
    delete globalThis.CustomEvent
  })

  it('forwards sanitized events and drops PII', () => {
    const seen = []
    window.addEventListener('kem:track', (event) => seen.push(event.detail))
    trackEvent('contact_form_submit', {
      topic: 'bidbeacon',
      email: 'alex@example.com',
      name: 'Alex',
      source_path: '/contact',
    })
    assert.equal(seen[0].name, 'contact_form_submit')
    assert.equal(seen[0].props.topic, 'bidbeacon')
    assert.equal(seen[0].props.email, undefined)
    assert.equal(window.dataLayer[0].event, 'contact_form_submit')
    assert.equal(window.gtagCalls[0].name, 'contact_form_submit')
    assert.equal(window.posthogCalls[0].name, 'contact_form_submit')
    assert.equal(window.vaCalls[0].payload.name, 'contact_form_submit')
  })

  it('detects outbound destinations', () => {
    assert.equal(outboundDestination('https://shantamlabs.us/services'), 'shantam_labs')
    assert.equal(outboundDestination('https://bidbeacon.us/#pricing'), 'bidbeacon')
    assert.equal(outboundDestination('/contact'), '')
  })

  it('no-ops when no collectors exist', () => {
    globalThis.window = {
      location: { pathname: '/' },
      dispatchEvent() {
        return true
      },
    }
    assert.doesNotThrow(() => trackEvent('contact_form_start', { topic: 'dev' }))
  })
})
