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
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { invitePathFor, PortalDataError } from '../portalData.js'

function toIso(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value.toDate === 'function') return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  return ''
}

function mapMilestone(item = {}) {
  return {
    id: item.id || '',
    title: item.title || '',
    status: item.status || 'upcoming',
    dueDate: item.dueDate || '',
  }
}

function mapProject(id, data = {}) {
  return {
    id,
    name: data.name || '',
    clientName: data.clientName || '',
    clientId: data.clientId || '',
    clientEmails: Array.isArray(data.clientEmails) ? data.clientEmails : [],
    status: data.status || 'Discovery',
    stage: data.stage || '',
    progress: Number.isFinite(Number(data.progress)) ? Number(data.progress) : 0,
    summary: data.summary || '',
    targetDate: data.targetDate || '',
    deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
    milestones: Array.isArray(data.milestones) ? data.milestones.map(mapMilestone) : [],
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

function mapContact(item = {}) {
  return {
    name: item.name || '',
    email: item.email || '',
    phone: item.phone || '',
  }
}

function mapClient(id, data = {}) {
  return {
    id,
    companyName: data.companyName || '',
    contacts: Array.isArray(data.contacts) ? data.contacts.map(mapContact) : [],
    status: data.status || 'lead',
    notes: data.notes || '',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  }
}

function mapInvite(id, data = {}) {
  return {
    id,
    email: data.email || '',
    clientId: data.clientId || '',
    projectIds: Array.isArray(data.projectIds) ? data.projectIds : [],
    status: data.status || 'pending',
    expiresAt: toIso(data.expiresAt) || data.expiresAt || '',
    invitePath: data.invitePath || invitePathFor(id),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  }
}

function sortByUpdatedAt(rows) {
  return [...rows].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export function createFirestorePortalProvider(db) {
  if (!db) {
    throw new PortalDataError('Firestore is not configured.', 'failed-precondition')
  }

  const projectsCol = collection(db, 'projects')
  const clientsCol = collection(db, 'crm_clients')
  const invitesCol = collection(db, 'invites')

  async function readProject(projectId) {
    const snap = await getDoc(doc(db, 'projects', projectId))
    if (!snap.exists()) {
      throw new PortalDataError('Project not found.', 'not-found')
    }
    return mapProject(snap.id, snap.data())
  }

  async function readClient(clientId) {
    const snap = await getDoc(doc(db, 'crm_clients', clientId))
    if (!snap.exists()) {
      throw new PortalDataError('Client not found.', 'not-found')
    }
    return mapClient(snap.id, snap.data())
  }

  async function readInvite(inviteId) {
    const snap = await getDoc(doc(db, 'invites', inviteId))
    if (!snap.exists()) {
      throw new PortalDataError('Invite not found.', 'not-found')
    }
    return mapInvite(snap.id, snap.data())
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

    async listClients() {
      const snap = await getDocs(clientsCol)
      return sortByUpdatedAt(snap.docs.map((item) => mapClient(item.id, item.data())))
    },

    async getClient(clientId) {
      return readClient(clientId)
    },

    async createClient(input) {
      const ref = await addDoc(clientsCol, {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return readClient(ref.id)
    },

    async updateClient(clientId, patch) {
      await updateDoc(doc(db, 'crm_clients', clientId), {
        ...patch,
        updatedAt: serverTimestamp(),
      })
      return readClient(clientId)
    },

    async deleteClient(clientId) {
      await readClient(clientId)
      await deleteDoc(doc(db, 'crm_clients', clientId))
    },

    async listInvites() {
      const snap = await getDocs(invitesCol)
      return snap.docs
        .map((item) => mapInvite(item.id, item.data()))
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    },

    async getInvite(inviteId) {
      return readInvite(inviteId)
    },

    async createInvite(input) {
      const ref = doc(invitesCol)
      const invitePath = invitePathFor(ref.id)
      await setDoc(ref, {
        ...input,
        invitePath,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return readInvite(ref.id)
    },

    async updateInvite(inviteId, patch) {
      await updateDoc(doc(db, 'invites', inviteId), {
        ...patch,
        updatedAt: serverTimestamp(),
      })
      return readInvite(inviteId)
    },
  }
}
