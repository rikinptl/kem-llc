import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { PortalDataError } from '../portalData.js'

function toIso(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value.toDate === 'function') return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  return ''
}

function mapProject(id, data = {}) {
  return {
    id,
    name: data.name || '',
    clientName: data.clientName || '',
    clientEmails: Array.isArray(data.clientEmails) ? data.clientEmails : [],
    status: data.status || 'Discovery',
    stage: data.stage || '',
    progress: Number.isFinite(Number(data.progress)) ? Number(data.progress) : 0,
    summary: data.summary || '',
    targetDate: data.targetDate || '',
    deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
    milestones: Array.isArray(data.milestones) ? data.milestones : [],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  }
}

function mapUpdate(id, data = {}) {
  return {
    id,
    title: data.title || '',
    category: data.category || 'Note',
    summary: data.summary || '',
    linkUrl: data.linkUrl || '',
    authorName: data.authorName || '',
    createdAt: toIso(data.createdAt),
  }
}

function sortByUpdatedAt(projects) {
  return [...projects].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export function createFirestorePortalProvider(db) {
  if (!db) {
    throw new PortalDataError('Firestore is not configured.', 'failed-precondition')
  }

  const projectsCol = collection(db, 'projects')

  async function readProject(projectId) {
    const snap = await getDoc(doc(db, 'projects', projectId))
    if (!snap.exists()) {
      throw new PortalDataError('Project not found.', 'not-found')
    }
    return mapProject(snap.id, snap.data())
  }

  return {
    async listProjectsForClient(email) {
      const q = query(projectsCol, where('clientEmails', 'array-contains', email))
      const snap = await getDocs(q)
      return sortByUpdatedAt(snap.docs.map((item) => mapProject(item.id, item.data())))
    },

    async listAllProjects() {
      const snap = await getDocs(projectsCol)
      return sortByUpdatedAt(snap.docs.map((item) => mapProject(item.id, item.data())))
    },

    async createProject(input) {
      const ref = await addDoc(projectsCol, {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return readProject(ref.id)
    },

    async updateProject(projectId, patch) {
      await updateDoc(doc(db, 'projects', projectId), {
        ...patch,
        updatedAt: serverTimestamp(),
      })
      return readProject(projectId)
    },

    async addProjectUpdate(projectId, update) {
      await readProject(projectId)
      const ref = await addDoc(collection(db, 'projects', projectId, 'updates'), {
        ...update,
        createdAt: serverTimestamp(),
      })
      await updateDoc(doc(db, 'projects', projectId), {
        updatedAt: serverTimestamp(),
      })
      const snap = await getDoc(ref)
      return mapUpdate(snap.id, snap.data() || update)
    },

    async deleteProject(projectId) {
      const updatesSnap = await getDocs(collection(db, 'projects', projectId, 'updates'))
      await Promise.all(updatesSnap.docs.map((item) => deleteDoc(item.ref)))
      await deleteDoc(doc(db, 'projects', projectId))
    },

    async listProjectUpdates(projectId) {
      await readProject(projectId)
      const q = query(collection(db, 'projects', projectId, 'updates'), orderBy('createdAt', 'desc'))
      const snap = await getDocs(q)
      return snap.docs.map((item) => mapUpdate(item.id, item.data()))
    },
  }
}
