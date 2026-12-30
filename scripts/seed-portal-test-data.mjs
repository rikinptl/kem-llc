#!/usr/bin/env node
/**
 * Creates clearly marked portal QA records and two client Auth accounts.
 * Not run automatically. Do not use production client emails.
 *
 * Required:
 *   FIREBASE_SERVICE_ACCOUNT_JSON  kem-llc-web service account JSON
 *   PORTAL_TEST_CLIENT_A_EMAIL
 *   PORTAL_TEST_CLIENT_B_EMAIL
 *   PORTAL_TEST_PASSWORD
 *
 * This script does not create an admin Auth account and does not change
 * firestore.rules. Admin QA requires a real test inbox added to both
 * firestore.rules and OWNER_EMAILS.
 */

import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import {
  PORTAL_TEST_UID_PREFIX,
  initPortalTestAdmin,
  isPortalTestAuthUser,
  requireEnv,
  requireTestEmail,
} from './lib/portalTestFirebase.mjs'

async function upsertClientUser(auth, { uid, email, password, displayName }) {
  let existing = null
  try {
    existing = await auth.getUserByEmail(email)
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error
  }

  if (existing) {
    if (!isPortalTestAuthUser(existing)) {
      throw new Error(`Refusing to update existing non-test Auth account for ${email}`)
    }
    await auth.updateUser(existing.uid, {
      password,
      emailVerified: true,
      displayName,
      disabled: false,
    })
    await auth.setCustomUserClaims(existing.uid, {
      ...(existing.customClaims || {}),
      isTestData: true,
    })
    return existing.uid
  }

  const created = await auth.createUser({
    uid,
    email,
    password,
    emailVerified: true,
    displayName,
  })
  await auth.setCustomUserClaims(created.uid, { isTestData: true })
  return created.uid
}

async function main() {
  initPortalTestAdmin()

  const clientA = requireTestEmail('PORTAL_TEST_CLIENT_A_EMAIL')
  const clientB = requireTestEmail('PORTAL_TEST_CLIENT_B_EMAIL')
  const password = requireEnv('PORTAL_TEST_PASSWORD')
  if (password.length < 6) {
    throw new Error('PORTAL_TEST_PASSWORD must be at least 6 characters')
  }
  if (clientA === clientB) {
    throw new Error('PORTAL_TEST_CLIENT_A_EMAIL and PORTAL_TEST_CLIENT_B_EMAIL must be different')
  }

  const auth = getAuth()
  const uidA = await upsertClientUser(auth, {
    uid: `${PORTAL_TEST_UID_PREFIX}client-a`,
    email: clientA,
    password,
    displayName: 'QA Client A',
  })
  const uidB = await upsertClientUser(auth, {
    uid: `${PORTAL_TEST_UID_PREFIX}client-b`,
    email: clientB,
    password,
    displayName: 'QA Client B',
  })

  const db = getFirestore()
  const stamp = FieldValue.serverTimestamp()

  const clientARef = db.collection('crm_clients').doc('qa-kemtest-client-a')
  const clientBRef = db.collection('crm_clients').doc('qa-kemtest-client-b')
  const projectARef = db.collection('projects').doc('qa-kemtest-project-a')
  const projectBRef = db.collection('projects').doc('qa-kemtest-project-b')
  const inviteARef = db.collection('invites').doc('qa-kemtest-invite-a')
  const inviteBRef = db.collection('invites').doc('qa-kemtest-invite-b')

  await clientARef.set({
    companyName: 'QA Client A Company',
    contacts: [{ name: 'QA Client A', email: clientA, phone: '555-0101' }],
    status: 'active',
    notes: 'TEST DATA. Safe to delete with cleanup-portal-test-data.mjs.',
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })

  await clientBRef.set({
    companyName: 'QA Client B Company',
    contacts: [{ name: 'QA Client B', email: clientB, phone: '555-0102' }],
    status: 'onboarding',
    notes: 'TEST DATA. Safe to delete with cleanup-portal-test-data.mjs.',
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })

  await projectARef.set({
    name: 'QA Client A Portal',
    clientName: 'QA Client A Company',
    clientId: clientARef.id,
    clientEmails: [clientA],
    status: 'In Progress',
    stage: 'Build',
    progress: 40,
    summary: 'TEST DATA project for client A.',
    targetDate: '2026-06-01',
    deliverables: [],
    milestones: [
      { id: 'ms-1-kickoff', title: 'Kickoff', status: 'done', dueDate: '2026-03-01' },
      { id: 'ms-2-build', title: 'Build', status: 'in_progress', dueDate: '2026-04-15' },
    ],
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })

  await projectBRef.set({
    name: 'QA Client B Portal',
    clientName: 'QA Client B Company',
    clientId: clientBRef.id,
    clientEmails: [clientB],
    status: 'Discovery',
    stage: 'Kickoff',
    progress: 10,
    summary: 'TEST DATA project for client B.',
    targetDate: '2026-07-01',
    deliverables: [],
    milestones: [{ id: 'ms-1-kickoff', title: 'Kickoff', status: 'upcoming', dueDate: '2026-04-01' }],
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })

  await projectARef.collection('updates').doc('qa-kemtest-update-a').set({
    title: 'QA update for client A',
    category: 'Note',
    summary: 'TEST DATA update. Client B must not see this.',
    linkUrl: '',
    authorName: 'KEM QA',
    isTestData: true,
    createdAt: stamp,
  })

  await projectBRef.collection('updates').doc('qa-kemtest-update-b').set({
    title: 'QA update for client B',
    category: 'Note',
    summary: 'TEST DATA update. Client A must not see this.',
    linkUrl: '',
    authorName: 'KEM QA',
    isTestData: true,
    createdAt: stamp,
  })

  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  await inviteARef.set({
    email: clientA,
    clientId: clientARef.id,
    projectIds: [projectARef.id],
    status: 'pending',
    expiresAt,
    invitePath: `/portal/invite/${inviteARef.id}`,
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })
  await inviteBRef.set({
    email: clientB,
    clientId: clientBRef.id,
    projectIds: [projectBRef.id],
    status: 'pending',
    expiresAt,
    invitePath: `/portal/invite/${inviteBRef.id}`,
    isTestData: true,
    createdAt: stamp,
    updatedAt: stamp,
  })

  console.log('Seeded portal QA test data and client Auth accounts.')
  console.log(`Client A: ${clientA} (${uidA})`)
  console.log(`Client B: ${clientB} (${uidB})`)
  console.log('Invite links do not grant access. Access comes from verified email membership on clientEmails.')
  console.log('Admin QA is not seeded. Add a real test inbox to firestore.rules and OWNER_EMAILS first.')
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
