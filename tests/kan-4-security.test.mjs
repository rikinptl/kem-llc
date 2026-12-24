import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { parseLeadRowIndex } from '../server/lib/sales/rowIndex.js'
import { verifyFirebaseToken, verifyOwnerRequest } from '../server/lib/verifyAuth.js'
import { resetPortalAccessWarningsForTests } from '../server/lib/portalAccess.js'
import { checkRateLimit, resetRateLimitForTests } from '../server/lib/security.js'
import pipelineHandler from '../api/owner/pipeline.js'
import leadHandler from '../api/sales/lead.js'
import sessionHandler from '../api/portal/session.js'
import { resetFirebaseApiKeyWarningForTests } from '../server/lib/verifyAuth.js'

const originalFetch = globalThis.fetch
const originalEnv = { ...process.env }

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key]
  }
  Object.assign(process.env, originalEnv)
}

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
    end() {
      return this
    },
  }
}

function jsonResponse(payload, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => payload,
  }
}

beforeEach(() => {
  restoreEnv()
  resetRateLimitForTests()
  resetPortalAccessWarningsForTests()
  resetFirebaseApiKeyWarningForTests()
  process.env.FIREBASE_API_KEY = 'test-firebase-key'
  process.env.NODE_ENV = 'test'
  delete process.env.UPSTASH_REDIS_REST_URL
  delete process.env.UPSTASH_REDIS_REST_TOKEN
  delete process.env.KV_REST_API_URL
  delete process.env.KV_REST_API_TOKEN
})

afterEach(() => {
  globalThis.fetch = originalFetch
  restoreEnv()
  resetRateLimitForTests()
})

describe('email_verified enforcement', () => {
  it('rejects tokens whose email is not verified', async () => {
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'owner@example.com', emailVerified: false, localId: 'uid-1' }],
      })

    const result = await verifyFirebaseToken({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, false)
    assert.equal(result.status, 403)
    assert.equal(result.error, 'Email verification required')
  })

  it('rejects tokens with an empty email', async () => {
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: '', emailVerified: true, localId: 'uid-1' }],
      })

    const result = await verifyFirebaseToken({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, false)
    assert.equal(result.status, 403)
    assert.equal(result.error, 'Email verification required')
  })

  it('accepts a verified email', async () => {
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'Owner@Example.com', emailVerified: true, localId: 'uid-1' }],
      })

    const result = await verifyFirebaseToken({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, true)
    assert.equal(result.email, 'owner@example.com')
  })
})

describe('allow-list fail-closed behavior', () => {
  it('denies owner access when OWNER_EMAILS is missing', async () => {
    delete process.env.OWNER_EMAILS
    delete process.env.VITE_OWNER_EMAILS
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'owner@example.com', emailVerified: true, localId: 'uid-1' }],
      })

    const result = await verifyOwnerRequest({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, false)
    assert.equal(result.status, 403)
    assert.equal(result.error, 'Owner access required')
  })

  it('falls back to VITE_FIREBASE_API_KEY when FIREBASE_API_KEY is unset', async () => {
    delete process.env.FIREBASE_API_KEY
    process.env.VITE_FIREBASE_API_KEY = 'public-firebase-key'
    globalThis.fetch = async (url) => {
      assert.match(String(url), /key=public-firebase-key/)
      return jsonResponse({
        users: [{ email: 'client@example.com', emailVerified: true, localId: 'uid-client' }],
      })
    }

    const result = await verifyFirebaseToken({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, true)
    assert.equal(result.email, 'client@example.com')
  })

  it('does not fall back to hardcoded owner emails', async () => {
    process.env.OWNER_EMAILS = ''
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'kem.sales.us@gmail.com', emailVerified: true, localId: 'uid-1' }],
      })

    const result = await verifyOwnerRequest({
      headers: { authorization: 'Bearer test-token' },
    })

    assert.equal(result.ok, false)
    assert.equal(result.status, 403)
  })
})

describe('rowIndex validation', () => {
  const rejected = [1, 0, -1, 1.5, '2;DROP', null, undefined, '', '1', true, {}, [], NaN]

  for (const value of rejected) {
    it(`rejects ${JSON.stringify(value)}`, () => {
      const parsed = parseLeadRowIndex(value)
      assert.equal(parsed.ok, false)
    })
  }

  it('accepts valid integer 2', () => {
    const parsed = parseLeadRowIndex(2)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.value, 2)
  })

  it('accepts digit-only string 2', () => {
    const parsed = parseLeadRowIndex('2')
    assert.equal(parsed.ok, true)
    assert.equal(parsed.value, 2)
  })

  it('returns 400 from the sales lead handler for invalid rowIndex', async () => {
    process.env.OWNER_EMAILS = 'sales@example.com'
    process.env.COLLEAGUE_EMAILS = ''
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'sales@example.com', emailVerified: true, localId: 'uid-2' }],
      })

    const res = createRes()
    await leadHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer test-token' },
        body: { rowIndex: 1, comments: 'nope' },
      },
      res
    )

    assert.equal(res.statusCode, 400)
    assert.match(String(res.body.error), /rowIndex/)
  })
})

describe('portal session roles', () => {
  it('lets a verified non-owner open the portal without admin rights', async () => {
    process.env.OWNER_EMAILS = 'owner@example.com'
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'client@example.com', emailVerified: true, localId: 'uid-client' }],
      })

    const res = createRes()
    await sessionHandler(
      {
        method: 'GET',
        headers: { authorization: 'Bearer test-token' },
      },
      res
    )

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.isOwner, false)
    assert.equal(res.body.isAllowed, true)
    assert.equal(res.body.destination, '/portal')
  })

  it('grants admin only when OWNER_EMAILS contains the verified email', async () => {
    process.env.OWNER_EMAILS = 'owner@example.com'
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'owner@example.com', emailVerified: true, localId: 'uid-owner' }],
      })

    const res = createRes()
    await sessionHandler(
      {
        method: 'GET',
        headers: { authorization: 'Bearer test-token' },
      },
      res
    )

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.isOwner, true)
  })

  it('fails closed for admin when OWNER_EMAILS is unset', async () => {
    delete process.env.OWNER_EMAILS
    globalThis.fetch = async () =>
      jsonResponse({
        users: [{ email: 'owner@example.com', emailVerified: true, localId: 'uid-owner' }],
      })

    const res = createRes()
    await sessionHandler(
      {
        method: 'GET',
        headers: { authorization: 'Bearer test-token' },
      },
      res
    )

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.isOwner, false)
  })
})

describe('sanitized pipeline errors', () => {
  it('does not leak internal error.message to the client', async () => {
    process.env.OWNER_EMAILS = 'owner@example.com'
    delete process.env.OWNER_GITHUB_TOKEN
    delete process.env.GITHUB_TOKEN
    globalThis.fetch = async (url) => {
      if (String(url).includes('identitytoolkit.googleapis.com')) {
        return jsonResponse({
          users: [{ email: 'owner@example.com', emailVerified: true, localId: 'uid-3' }],
        })
      }
      throw new Error('secret-github-failure-detail')
    }

    const res = createRes()
    await pipelineHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer test-token' },
        body: { enabled: true },
      },
      res
    )

    assert.equal(res.statusCode, 500)
    assert.equal(res.body.error, 'Failed to update pipeline')
    assert.equal(JSON.stringify(res.body).includes('GITHUB_TOKEN'), false)
    assert.equal(JSON.stringify(res.body).includes('secret-github-failure-detail'), false)
  })
})

describe('durable rate limiter', () => {
  it('uses the in-memory fallback when durable store env vars are absent', async () => {
    const first = await checkRateLimit('fallback-key', { windowMs: 10_000, max: 1 })
    const second = await checkRateLimit('fallback-key', { windowMs: 10_000, max: 1 })
    assert.equal(first.ok, true)
    assert.equal(second.ok, false)
    assert.equal(typeof second.retryAfter, 'number')
  })

  it('uses the Redis REST adapter when Upstash env vars are set', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io'
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-redis-token'
    const calls = []

    globalThis.fetch = async (url, opts) => {
      calls.push({ url: String(url), body: JSON.parse(opts.body), auth: opts.headers.Authorization })
      if (String(url).endsWith('/pipeline')) {
        return jsonResponse([
          { result: 1 },
          { result: -1 },
        ])
      }
      return jsonResponse({ result: 1 })
    }

    const result = await checkRateLimit('contact:1.1.1.1', { windowMs: 15_000, max: 5 })
    assert.equal(result.ok, true)
    assert.equal(calls.length, 2)
    assert.equal(calls[0].url, 'https://example.upstash.io/pipeline')
    assert.deepEqual(calls[0].body[0], ['INCR', 'rl:contact:1.1.1.1'])
    assert.equal(calls[0].auth, 'Bearer test-redis-token')
    assert.deepEqual(calls[1].body, ['PEXPIRE', 'rl:contact:1.1.1.1', 15000])
  })

  it('rejects when the Redis REST counter exceeds max', async () => {
    process.env.KV_REST_API_URL = 'https://example-kv.upstash.io'
    process.env.KV_REST_API_TOKEN = 'kv-token'

    globalThis.fetch = async (url) => {
      if (String(url).endsWith('/pipeline')) {
        return jsonResponse([
          { result: 6 },
          { result: 4000 },
        ])
      }
      return jsonResponse({ result: 1 })
    }

    const result = await checkRateLimit('contact:2.2.2.2', { windowMs: 15_000, max: 5 })
    assert.equal(result.ok, false)
    assert.equal(result.retryAfter, 4)
  })
})
