import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore'

const emulator = process.env.FIRESTORE_EMULATOR_HOST
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')

describe('firestore rules source', () => {
  it('requires verified email and does not grant clients CRM or invite access', () => {
    assert.match(rules, /email_verified == true/)
    assert.match(rules, /match \/crm_clients\/\{clientId\}/)
    assert.match(rules, /match \/invites\/\{inviteId\}/)
    assert.match(rules, /allow read: if isAdmin\(\);/)
    assert.equal(rules.includes('portal_admins/{email}'), true)
    assert.match(rules, /match \/portal_admins\/\{email\} \{\s*allow read, write: if false;/)
  })
})

describe('firestore rules emulator', { skip: !emulator }, () => {
  let testEnv

  const projectA = {
    name: 'Project A',
    clientName: 'Alpha',
    clientId: 'client-a',
    clientEmails: ['client-a@example.com'],
    status: 'Discovery',
    stage: 'Kickoff',
    progress: 10,
    summary: 'A',
    targetDate: '2026-04-01',
    deliverables: [],
    milestones: [{ id: 'ms-1', title: 'Kickoff', status: 'upcoming', dueDate: '2026-03-01' }],
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const projectB = {
    ...projectA,
    name: 'Project B',
    clientName: 'Beta',
    clientId: 'client-b',
    clientEmails: ['client-b@example.com'],
  }

  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'kem-llc-web',
      firestore: { rules, host: '127.0.0.1', port: 8080 },
    })

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'projects/project-a'), projectA)
      await setDoc(doc(db, 'projects/project-b'), projectB)
      await setDoc(doc(db, 'projects/project-a/updates/update-a'), {
        title: 'A update',
        category: 'Note',
        summary: 'Only A',
        linkUrl: '',
        authorName: 'KEM',
        createdAt: new Date(),
      })
      await setDoc(doc(db, 'projects/project-b/updates/update-b'), {
        title: 'B update',
        category: 'Note',
        summary: 'Only B',
        linkUrl: '',
        authorName: 'KEM',
        createdAt: new Date(),
      })
      await setDoc(doc(db, 'crm_clients/client-a'), {
        companyName: 'Alpha',
        contacts: [{ name: 'Ann', email: 'client-a@example.com', phone: '' }],
        status: 'active',
        notes: 'secret-a',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      await setDoc(doc(db, 'invites/invite-a'), {
        email: 'client-a@example.com',
        clientId: 'client-a',
        projectIds: ['project-a'],
        status: 'pending',
        expiresAt: '2026-12-31T00:00:00.000Z',
        invitePath: '/portal/invite/invite-a',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    })
  })

  after(async () => {
    if (testEnv) await testEnv.cleanup()
  })

  function clientDb(email) {
    return testEnv.authenticatedContext(email, {
      email,
      email_verified: true,
    }).firestore()
  }

  it('lets client A read only project A and its updates', async () => {
    const db = clientDb('client-a@example.com')
    await assertSucceeds(getDoc(doc(db, 'projects/project-a')))
    await assertSucceeds(getDoc(doc(db, 'projects/project-a/updates/update-a')))
    await assertFails(getDoc(doc(db, 'projects/project-b')))
    await assertFails(getDoc(doc(db, 'projects/project-b/updates/update-b')))
  })

  it('blocks client A from CRM records, invites, and writes', async () => {
    const db = clientDb('client-a@example.com')
    await assertFails(getDoc(doc(db, 'crm_clients/client-a')))
    await assertFails(getDocs(collection(db, 'crm_clients')))
    await assertFails(getDoc(doc(db, 'invites/invite-a')))
    await assertFails(getDocs(collection(db, 'invites')))
    await assertFails(
      setDoc(doc(db, 'projects/project-a'), {
        ...projectA,
        progress: 90,
      })
    )
  })

  it('blocks unverified users and strangers', async () => {
    const unverified = testEnv
      .authenticatedContext('client-a@example.com', {
        email: 'client-a@example.com',
        email_verified: false,
      })
      .firestore()
    await assertFails(getDoc(doc(unverified, 'projects/project-a')))

    const stranger = clientDb('stranger@example.com')
    await assertFails(getDoc(doc(stranger, 'projects/project-a')))
    const snap = await getDoc(doc(stranger, 'projects/project-a')).catch(() => null)
    assert.equal(snap, null)
  })

  it('lets a listed admin read CRM records and both projects', async () => {
    const db = clientDb('kem.sales.us@gmail.com')
    await assertSucceeds(getDoc(doc(db, 'projects/project-a')))
    await assertSucceeds(getDoc(doc(db, 'projects/project-b')))
    await assertSucceeds(getDoc(doc(db, 'crm_clients/client-a')))
    await assertSucceeds(getDoc(doc(db, 'invites/invite-a')))
  })
})
