#!/usr/bin/env node
/**
 * Creates clearly marked portal QA records.
 * Not run automatically. Do not use production client emails.
 *
 * Required:
 *   GOOGLE_SERVICE_ACCOUNT_JSON
 * Optional:
 *   PORTAL_QA_ADMIN_EMAIL (default qa-admin+kemtest@example.com)
 *   PORTAL_QA_CLIENT_A_EMAIL (default qa-client-a+kemtest@example.com)
 *   PORTAL_QA_CLIENT_B_EMAIL (default qa-client-b+kemtest@example.com)
 *   FIREBASE_PROJECT_ID or VITE_FIREBASE_PROJECT_ID (default kem-llc-web)
 */

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

function requireEnv(name) {
  const value = String(process.env[name] || '').trim()
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

function emailOrDefault(name, fallback) {
  return String(process.env[name] || fallback)
    .trim()
    .toLowerCase()
}

function loadServiceAccount() {
  const raw = requireEnv('GOOGLE_SERVICE_ACCOUNT_JSON')
  return JSON.parse(raw)
}

async function main() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'kem-llc-web'
  if (!getApps().length) {
    initializeApp({
      credential: cert(loadServiceAccount()),
      projectId,
    })
  }

  const db = getFirestore()
  const adminEmail = emailOrDefault('PORTAL_QA_ADMIN_EMAIL', 'qa-admin+kemtest@example.com')
  const clientA = emailOrDefault('PORTAL_QA_CLIENT_A_EMAIL', 'qa-client-a+kemtest@example.com')
  const clientB = emailOrDefault('PORTAL_QA_CLIENT_B_EMAIL', 'qa-client-b+kemtest@example.com')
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

  console.log('Seeded portal QA test data.')
  console.log(`Admin placeholder: ${adminEmail}`)
  console.log(`Client A: ${clientA}`)
  console.log(`Client B: ${clientB}`)
  console.log('This script does not create Firebase Auth accounts.')
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
