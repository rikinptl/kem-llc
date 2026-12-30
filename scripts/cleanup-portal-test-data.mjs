#!/usr/bin/env node
/**
 * Deletes only portal documents flagged isTestData: true.
 * Not run automatically.
 *
 * Required:
 *   GOOGLE_SERVICE_ACCOUNT_JSON
 */

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

function requireEnv(name) {
  const value = String(process.env[name] || '').trim()
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

async function deleteTestDocs(db, collectionName) {
  const snap = await db.collection(collectionName).where('isTestData', '==', true).get()
  for (const doc of snap.docs) {
    if (collectionName === 'projects') {
      const updates = await doc.ref.collection('updates').get()
      for (const update of updates.docs) {
        if (update.data()?.isTestData === true) {
          await update.ref.delete()
        }
      }
    }
    await doc.ref.delete()
  }
  return snap.size
}

async function main() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'kem-llc-web'
  if (!getApps().length) {
    initializeApp({
      credential: cert(JSON.parse(requireEnv('GOOGLE_SERVICE_ACCOUNT_JSON'))),
      projectId,
    })
  }

  const db = getFirestore()
  const counts = {
    crm_clients: await deleteTestDocs(db, 'crm_clients'),
    invites: await deleteTestDocs(db, 'invites'),
    projects: await deleteTestDocs(db, 'projects'),
  }
  console.log('Deleted portal test data:', counts)
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
