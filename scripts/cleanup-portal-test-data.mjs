#!/usr/bin/env node
/**
 * Lists or deletes portal QA Auth users and documents flagged isTestData: true.
 * Default is --dry-run. Pass --confirm to delete.
 *
 * Required:
 *   FIREBASE_SERVICE_ACCOUNT_JSON  kem-llc-web service account JSON
 */

import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initPortalTestAdmin, isPortalTestAuthUser } from './lib/portalTestFirebase.mjs'

function wantsConfirm(argv) {
  return argv.includes('--confirm')
}

async function listTestDocs(db, collectionName) {
  const snap = await db.collection(collectionName).where('isTestData', '==', true).get()
  return snap.docs
}

async function listTestAuthUsers(auth) {
  const users = []
  let pageToken
  do {
    const page = await auth.listUsers(1000, pageToken)
    for (const user of page.users) {
      if (isPortalTestAuthUser(user)) users.push(user)
    }
    pageToken = page.pageToken
  } while (pageToken)
  return users
}

async function main() {
  const confirm = wantsConfirm(process.argv.slice(2))
  initPortalTestAdmin()

  const db = getFirestore()
  const auth = getAuth()
  const collections = ['crm_clients', 'invites', 'projects']
  const docsByCollection = {}
  for (const name of collections) {
    docsByCollection[name] = await listTestDocs(db, name)
  }

  const updateDocs = []
  for (const project of docsByCollection.projects) {
    const updates = await project.ref.collection('updates').get()
    for (const update of updates.docs) {
      if (update.data()?.isTestData === true) updateDocs.push(update)
    }
  }

  const authUsers = await listTestAuthUsers(auth)
  const userDocs = []
  for (const user of authUsers) {
    const snap = await db.collection('users').doc(user.uid).get()
    if (snap.exists) userDocs.push(snap)
  }

  console.log(confirm ? 'Deleting portal test data:' : 'Dry run. Nothing will be deleted. Pass --confirm to delete.')
  for (const name of collections) {
    for (const doc of docsByCollection[name]) {
      console.log(`  ${name}/${doc.id}`)
    }
  }
  for (const update of updateDocs) {
    console.log(`  ${update.ref.path}`)
  }
  for (const user of authUsers) {
    console.log(`  auth/${user.uid} ${user.email || ''}`.trim())
  }
  for (const snap of userDocs) {
    console.log(`  users/${snap.id}`)
  }

  if (!confirm) {
    console.log('Dry run complete.')
    return
  }

  for (const update of updateDocs) {
    await update.ref.delete()
  }
  for (const name of collections) {
    for (const doc of docsByCollection[name]) {
      await doc.ref.delete()
    }
  }
  for (const snap of userDocs) {
    await snap.ref.delete()
  }
  for (const user of authUsers) {
    await auth.deleteUser(user.uid)
  }

  console.log('Deleted portal test Auth users and isTestData documents.')
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
