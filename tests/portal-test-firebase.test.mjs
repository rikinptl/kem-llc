import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  isPortalTestAuthUser,
  loadKemLlcWebServiceAccount,
  requireTestEmail,
} from '../scripts/lib/portalTestFirebase.mjs'

describe('portal test Firebase guards', () => {
  it('requires kem-llc-web service account JSON', () => {
    const previous = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ project_id: 'other-project' })
    assert.throws(() => loadKemLlcWebServiceAccount(), /kem-llc-web/)
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ project_id: 'kem-llc-web', client_email: 'qa@kem-llc-web.iam.gserviceaccount.com' })
    assert.equal(loadKemLlcWebServiceAccount().project_id, 'kem-llc-web')
    if (previous == null) delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    else process.env.FIREBASE_SERVICE_ACCOUNT_JSON = previous
  })

  it('rejects missing or example.com client emails', () => {
    const previous = process.env.PORTAL_TEST_CLIENT_A_EMAIL
    delete process.env.PORTAL_TEST_CLIENT_A_EMAIL
    assert.throws(() => requireTestEmail('PORTAL_TEST_CLIENT_A_EMAIL'), /required/)
    process.env.PORTAL_TEST_CLIENT_A_EMAIL = 'qa-client-a+kemtest@example.com'
    assert.throws(() => requireTestEmail('PORTAL_TEST_CLIENT_A_EMAIL'), /example.com/)
    process.env.PORTAL_TEST_CLIENT_A_EMAIL = 'qa-client-a@kemtrade.us'
    assert.equal(requireTestEmail('PORTAL_TEST_CLIENT_A_EMAIL'), 'qa-client-a@kemtrade.us')
    if (previous == null) delete process.env.PORTAL_TEST_CLIENT_A_EMAIL
    else process.env.PORTAL_TEST_CLIENT_A_EMAIL = previous
  })

  it('treats custom claims or uid prefix as test Auth users', () => {
    assert.equal(isPortalTestAuthUser({ uid: 'kemtest-client-a' }), true)
    assert.equal(isPortalTestAuthUser({ uid: 'abc', customClaims: { isTestData: true } }), true)
    assert.equal(isPortalTestAuthUser({ uid: 'abc', customClaims: {} }), false)
  })
})
