import { createPortalData, PortalDataError } from './portalData.js'

export async function loadPortalData() {
  const { db, isFirebaseConfigured } = await import('./firebase.js')
  if (!isFirebaseConfigured || !db) {
    throw new PortalDataError('Firestore is not configured.', 'failed-precondition')
  }

  const { createFirestorePortalProvider } = await import('./providers/firestorePortalProvider.js')
  return createPortalData(createFirestorePortalProvider(db))
}
