const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PROJECT_STATUSES = ['Discovery', 'In Progress', 'In Review', 'Launched', 'On Hold']
export const UPDATE_CATEGORIES = ['Feature', 'Design', 'Fix', 'Milestone', 'Note']
export const MILESTONE_STATUSES = ['done', 'in_progress', 'upcoming']
export const CRM_CLIENT_STATUSES = ['lead', 'onboarding', 'active', 'completed']
export const INVITE_STATUSES = ['pending', 'accepted', 'revoked', 'expired']

const LIMITS = {
  name: 120,
  clientName: 120,
  companyName: 120,
  contactName: 120,
  phone: 30,
  notes: 4000,
  stage: 80,
  summary: 2000,
  targetDate: 40,
  dueDate: 40,
  title: 140,
  authorName: 80,
  label: 80,
  milestoneTitle: 120,
  emails: 20,
  milestones: 40,
  deliverables: 30,
  contacts: 20,
  projectIds: 20,
  clientId: 120,
  inviteDays: 14,
}

export class PortalDataError extends Error {
  constructor(message, code = 'invalid-argument') {
    super(message)
    this.name = 'PortalDataError'
    this.code = code
  }
}

export function asPlainText(value) {
  return String(value ?? '')
}

export function normalizeEmail(email) {
  const value = String(email || '')
    .trim()
    .toLowerCase()
  if (!value || value.length > 254 || !EMAIL_RE.test(value)) {
    throw new PortalDataError('Enter a valid email address.')
  }
  return value
}

export function normalizeClientEmails(input) {
  const raw = Array.isArray(input) ? input : String(input || '').split(/[,;\n]+/)
  const emails = []
  const seen = new Set()

  for (const item of raw) {
    if (!String(item || '').trim()) continue
    const email = normalizeEmail(item)
    if (!seen.has(email)) {
      seen.add(email)
      emails.push(email)
    }
  }

  if (emails.length === 0) {
    throw new PortalDataError('Add at least one client email.')
  }
  if (emails.length > LIMITS.emails) {
    throw new PortalDataError(`A project can include at most ${LIMITS.emails} client emails.`)
  }
  return emails
}

export function clampProgress(value) {
  if (value === undefined || value === null || value === '') return 0
  const num = Number(value)
  if (!Number.isFinite(num)) {
    throw new PortalDataError('Progress must be a number from 0 to 100.')
  }
  return Math.min(100, Math.max(0, Math.round(num)))
}

export function normalizeHttpUrl(url, { required = false } = {}) {
  const value = String(url || '').trim()
  if (!value) {
    if (required) throw new PortalDataError('A URL is required.')
    return ''
  }

  let parsed
  try {
    parsed = new URL(value)
  } catch {
    throw new PortalDataError('Enter a valid http or https URL.')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new PortalDataError('Enter a valid http or https URL.')
  }
  return value
}

function requireString(value, label, max) {
  const text = String(value ?? '').trim()
  if (!text) throw new PortalDataError(`${label} is required.`)
  if (text.length > max) {
    throw new PortalDataError(`${label} must be ${max} characters or fewer.`)
  }
  return text
}

function optionalString(value, label, max) {
  const text = String(value ?? '').trim()
  if (text.length > max) {
    throw new PortalDataError(`${label} must be ${max} characters or fewer.`)
  }
  return text
}

function normalizeStatus(status, fallback = 'Discovery') {
  const value = status == null || status === '' ? fallback : String(status).trim()
  if (!PROJECT_STATUSES.includes(value)) {
    throw new PortalDataError('Choose a valid project status.')
  }
  return value
}

function normalizeCrmStatus(status, fallback = 'lead') {
  const value = status == null || status === '' ? fallback : String(status).trim()
  if (!CRM_CLIENT_STATUSES.includes(value)) {
    throw new PortalDataError('Choose a valid client status.')
  }
  return value
}

function normalizeInviteStatus(status, fallback = 'pending') {
  const value = status == null || status === '' ? fallback : String(status).trim()
  if (!INVITE_STATUSES.includes(value)) {
    throw new PortalDataError('Choose a valid invite status.')
  }
  return value
}

function slugId(title, index) {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return `ms-${index + 1}-${slug || 'item'}`
}

export function normalizeMilestones(list) {
  if (list == null || list === '') return []
  if (!Array.isArray(list)) throw new PortalDataError('Milestones must be a list.')
  if (list.length > LIMITS.milestones) {
    throw new PortalDataError(`A project can include at most ${LIMITS.milestones} milestones.`)
  }

  return list
    .filter((item) => String(item?.title || '').trim())
    .map((item, index) => {
      const title = requireString(item?.title, 'Milestone title', LIMITS.milestoneTitle)
      const status = String(item?.status || 'upcoming').trim()
      if (!MILESTONE_STATUSES.includes(status)) {
        throw new PortalDataError('Choose a valid milestone status.')
      }
      const id = String(item?.id || slugId(title, index)).slice(0, 80)
      const dueDate = optionalString(item?.dueDate, 'Milestone due date', LIMITS.dueDate)
      return { id, title, status, dueDate }
    })
}

export function normalizeDeliverables(list) {
  if (list == null || list === '') return []
  if (!Array.isArray(list)) throw new PortalDataError('Deliverables must be a list.')
  if (list.length > LIMITS.deliverables) {
    throw new PortalDataError(`A project can include at most ${LIMITS.deliverables} deliverables.`)
  }

  return list
    .filter((item) => String(item?.label || '').trim() || String(item?.url || '').trim())
    .map((item) => ({
      label: requireString(item?.label, 'Deliverable label', LIMITS.label),
      url: normalizeHttpUrl(item?.url, { required: true }),
    }))
}

function optionalClientId(value) {
  return optionalString(value, 'Client id', LIMITS.clientId)
}

export function normalizeContacts(list) {
  if (!Array.isArray(list) || list.length === 0) {
    throw new PortalDataError('Add at least one contact.')
  }
  if (list.length > LIMITS.contacts) {
    throw new PortalDataError(`A client can include at most ${LIMITS.contacts} contacts.`)
  }

  return list.map((item) => ({
    name: requireString(item?.name, 'Contact name', LIMITS.contactName),
    email: normalizeEmail(item?.email),
    phone: optionalString(item?.phone, 'Phone', LIMITS.phone),
  }))
}

export function normalizeCrmClientInput(input = {}) {
  return {
    companyName: requireString(input.companyName, 'Company name', LIMITS.companyName),
    contacts: normalizeContacts(input.contacts),
    status: normalizeCrmStatus(input.status, 'lead'),
    notes: optionalString(input.notes, 'Notes', LIMITS.notes),
  }
}

export function normalizeCrmClientPatch(patch = {}) {
  if (!patch || typeof patch !== 'object') {
    throw new PortalDataError('Provide at least one field to update.')
  }

  const next = {}
  if ('companyName' in patch) next.companyName = requireString(patch.companyName, 'Company name', LIMITS.companyName)
  if ('contacts' in patch) next.contacts = normalizeContacts(patch.contacts)
  if ('status' in patch) next.status = normalizeCrmStatus(patch.status)
  if ('notes' in patch) next.notes = optionalString(patch.notes, 'Notes', LIMITS.notes)

  if (Object.keys(next).length === 0) {
    throw new PortalDataError('Provide at least one field to update.')
  }
  return next
}

function normalizeProjectIds(list) {
  if (list == null || list === '') return []
  const raw = Array.isArray(list) ? list : String(list).split(/[,;\n]+/)
  const ids = []
  const seen = new Set()
  for (const item of raw) {
    const id = String(item || '').trim()
    if (!id) continue
    if (id.length > LIMITS.clientId) {
      throw new PortalDataError('Project id is too long.')
    }
    if (!seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }
  if (ids.length > LIMITS.projectIds) {
    throw new PortalDataError(`An invite can include at most ${LIMITS.projectIds} projects.`)
  }
  return ids
}

function defaultInviteExpiry() {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + LIMITS.inviteDays)
  return date.toISOString()
}

function normalizeExpiresAt(value) {
  const text = String(value || '').trim()
  if (!text) return defaultInviteExpiry()
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) {
    throw new PortalDataError('Enter a valid invite expiry date.')
  }
  return date.toISOString()
}

export function invitePathFor(inviteId) {
  return `/portal/invite/${requireString(inviteId, 'Invite id', LIMITS.clientId)}`
}

export function isInviteExpired(invite, now = new Date()) {
  if (!invite) return true
  if (invite.status === 'expired' || invite.status === 'revoked' || invite.status === 'accepted') {
    return invite.status !== 'accepted'
  }
  const expires = new Date(invite.expiresAt)
  return Number.isNaN(expires.getTime()) || expires.getTime() <= now.getTime()
}

export function normalizeInviteInput(input = {}) {
  return {
    email: normalizeEmail(input.email),
    clientId: requireString(input.clientId, 'Client id', LIMITS.clientId),
    projectIds: (() => {
      const ids = normalizeProjectIds(input.projectIds)
      if (ids.length === 0) {
        throw new PortalDataError('Select at least one project for this invite.')
      }
      return ids
    })(),
    status: 'pending',
    expiresAt: normalizeExpiresAt(input.expiresAt),
  }
}

export function normalizeInvitePatch(patch = {}) {
  if (!patch || typeof patch !== 'object') {
    throw new PortalDataError('Provide at least one field to update.')
  }
  const next = {}
  if ('status' in patch) next.status = normalizeInviteStatus(patch.status)
  if ('expiresAt' in patch) next.expiresAt = normalizeExpiresAt(patch.expiresAt)
  if ('projectIds' in patch) next.projectIds = normalizeProjectIds(patch.projectIds)
  if (Object.keys(next).length === 0) {
    throw new PortalDataError('Provide at least one field to update.')
  }
  return next
}

export function normalizeProjectInput(input = {}) {
  return {
    name: requireString(input.name, 'Project name', LIMITS.name),
    clientName: requireString(input.clientName, 'Client name', LIMITS.clientName),
    clientId: optionalClientId(input.clientId),
    clientEmails: normalizeClientEmails(input.clientEmails),
    status: normalizeStatus(input.status, 'Discovery'),
    stage: optionalString(input.stage, 'Stage', LIMITS.stage),
    progress: clampProgress(input.progress),
    summary: optionalString(input.summary, 'Summary', LIMITS.summary),
    targetDate: optionalString(input.targetDate, 'Target date', LIMITS.targetDate),
    deliverables: normalizeDeliverables(input.deliverables),
    milestones: normalizeMilestones(input.milestones),
  }
}

export function normalizeProjectPatch(patch = {}) {
  if (!patch || typeof patch !== 'object') {
    throw new PortalDataError('Provide at least one field to update.')
  }

  const next = {}
  if ('name' in patch) next.name = requireString(patch.name, 'Project name', LIMITS.name)
  if ('clientName' in patch) next.clientName = requireString(patch.clientName, 'Client name', LIMITS.clientName)
  if ('clientId' in patch) next.clientId = optionalClientId(patch.clientId)
  if ('clientEmails' in patch) next.clientEmails = normalizeClientEmails(patch.clientEmails)
  if ('status' in patch) next.status = normalizeStatus(patch.status)
  if ('stage' in patch) next.stage = optionalString(patch.stage, 'Stage', LIMITS.stage)
  if ('progress' in patch) next.progress = clampProgress(patch.progress)
  if ('summary' in patch) next.summary = optionalString(patch.summary, 'Summary', LIMITS.summary)
  if ('targetDate' in patch) next.targetDate = optionalString(patch.targetDate, 'Target date', LIMITS.targetDate)
  if ('deliverables' in patch) next.deliverables = normalizeDeliverables(patch.deliverables)
  if ('milestones' in patch) next.milestones = normalizeMilestones(patch.milestones)

  if (Object.keys(next).length === 0) {
    throw new PortalDataError('Provide at least one field to update.')
  }
  return next
}

export function normalizeUpdateInput(input = {}) {
  const category = String(input.category || '').trim()
  if (!UPDATE_CATEGORIES.includes(category)) {
    throw new PortalDataError('Choose a valid update category.')
  }

  return {
    title: requireString(input.title, 'Update title', LIMITS.title),
    category,
    summary: requireString(input.summary, 'Update details', LIMITS.summary),
    linkUrl: normalizeHttpUrl(input.linkUrl),
    authorName: requireString(input.authorName || 'KEM', 'Author name', LIMITS.authorName),
  }
}

export function isPortalSetupError(err) {
  const code = String(err?.code || '')
  const message = String(err?.message || '')
  return (
    code === 'permission-denied' ||
    code === 'failed-precondition' ||
    code === 'unavailable' ||
    code === 'unimplemented' ||
    /not configured|firestore is not|missing or insufficient permissions|permission.denied/i.test(message)
  )
}

function requireProvider(provider) {
  if (!provider) {
    throw new PortalDataError('A portal data provider is required.', 'failed-precondition')
  }
  return provider
}

function requireProjectId(projectId) {
  return requireString(projectId, 'Project id', 120)
}

function requireClientId(clientId) {
  return requireString(clientId, 'Client id', 120)
}

function requireInviteId(inviteId) {
  return requireString(inviteId, 'Invite id', 120)
}

function uniqueEmails(list) {
  return [...new Set((list || []).map((email) => String(email || '').toLowerCase()).filter(Boolean))]
}

export function createPortalData(provider) {
  const store = requireProvider(provider)

  return {
    async listProjectsForClient(email) {
      return store.listProjectsForClient(normalizeEmail(email))
    },
    async listAllProjects() {
      return store.listAllProjects()
    },
    async createProject(input) {
      return store.createProject(normalizeProjectInput(input))
    },
    async updateProject(projectId, patch) {
      return store.updateProject(requireProjectId(projectId), normalizeProjectPatch(patch))
    },
    async addProjectUpdate(projectId, update) {
      return store.addProjectUpdate(requireProjectId(projectId), normalizeUpdateInput(update))
    },
    async deleteProject(projectId) {
      return store.deleteProject(requireProjectId(projectId))
    },
    async listProjectUpdates(projectId) {
      return store.listProjectUpdates(requireProjectId(projectId))
    },
    async listClients() {
      return store.listClients()
    },
    async getClient(clientId) {
      return store.getClient(requireClientId(clientId))
    },
    async createClient(input) {
      return store.createClient(normalizeCrmClientInput(input))
    },
    async updateClient(clientId, patch) {
      return store.updateClient(requireClientId(clientId), normalizeCrmClientPatch(patch))
    },
    async deleteClient(clientId) {
      return store.deleteClient(requireClientId(clientId))
    },
    async listInvites() {
      return store.listInvites()
    },
    async getInvite(inviteId) {
      return store.getInvite(requireInviteId(inviteId))
    },
    async createInvite(input) {
      const payload = normalizeInviteInput(input)
      const invite = await store.createInvite(payload)
      for (const projectId of payload.projectIds) {
        const project = (await store.listAllProjects()).find((item) => item.id === projectId)
        if (!project) {
          throw new PortalDataError('Project not found.', 'not-found')
        }
        const nextEmails = uniqueEmails([...(project.clientEmails || []), payload.email])
        if (nextEmails.length !== (project.clientEmails || []).length) {
          await store.updateProject(projectId, { clientEmails: nextEmails })
        }
      }
      return invite
    },
    async updateInvite(inviteId, patch) {
      return store.updateInvite(requireInviteId(inviteId), normalizeInvitePatch(patch))
    },
    async revokeInvite(inviteId) {
      return store.updateInvite(requireInviteId(inviteId), { status: 'revoked' })
    },
    async assignClientsToProject(projectId, clientIds) {
      const ids = Array.isArray(clientIds) ? clientIds : []
      if (ids.length === 0) {
        throw new PortalDataError('Assign at least one client to the project.')
      }
      const clients = []
      for (const id of ids) {
        clients.push(await store.getClient(requireClientId(id)))
      }
      const emails = uniqueEmails(clients.flatMap((client) => (client.contacts || []).map((contact) => contact.email)))
      const primary = clients[0]
      return store.updateProject(requireProjectId(projectId), {
        clientId: primary.id,
        clientName: primary.companyName,
        clientEmails: emails,
      })
    },
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function createMemoryPortalProvider() {
  const projects = new Map()
  const updates = new Map()
  const clients = new Map()
  const invites = new Map()
  let seq = 1

  function now() {
    return new Date().toISOString()
  }

  function readProject(projectId) {
    const project = projects.get(projectId)
    if (!project) {
      throw new PortalDataError('Project not found.', 'not-found')
    }
    return project
  }

  function readClient(clientId) {
    const client = clients.get(clientId)
    if (!client) {
      throw new PortalDataError('Client not found.', 'not-found')
    }
    return client
  }

  function readInvite(inviteId) {
    const invite = invites.get(inviteId)
    if (!invite) {
      throw new PortalDataError('Invite not found.', 'not-found')
    }
    return invite
  }

  return {
    async listProjectsForClient(email) {
      const needle = String(email || '').toLowerCase()
      return [...projects.values()]
        .filter((project) => project.clientEmails.includes(needle))
        .map(clone)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    },

    async listAllProjects() {
      return [...projects.values()]
        .map(clone)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    },

    async createProject(input) {
      const id = `project-${seq}`
      seq += 1
      const stamp = now()
      const project = {
        id,
        clientId: '',
        ...clone(input),
        createdAt: stamp,
        updatedAt: stamp,
      }
      projects.set(id, project)
      updates.set(id, [])
      return clone(project)
    },

    async updateProject(projectId, patch) {
      const current = readProject(projectId)
      const next = {
        ...current,
        ...clone(patch),
        id: projectId,
        createdAt: current.createdAt,
        updatedAt: now(),
      }
      projects.set(projectId, next)
      return clone(next)
    },

    async addProjectUpdate(projectId, update) {
      readProject(projectId)
      const id = `update-${seq}`
      seq += 1
      const record = {
        id,
        ...clone(update),
        createdAt: now(),
      }
      const list = updates.get(projectId) || []
      list.unshift(record)
      updates.set(projectId, list)
      const project = projects.get(projectId)
      project.updatedAt = record.createdAt
      return clone(record)
    },

    async deleteProject(projectId) {
      readProject(projectId)
      projects.delete(projectId)
      updates.delete(projectId)
    },

    async listProjectUpdates(projectId) {
      readProject(projectId)
      return clone(updates.get(projectId) || [])
    },

    async listClients() {
      return [...clients.values()]
        .map(clone)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    },

    async getClient(clientId) {
      return clone(readClient(clientId))
    },

    async createClient(input) {
      const id = `client-${seq}`
      seq += 1
      const stamp = now()
      const client = {
        id,
        ...clone(input),
        createdAt: stamp,
        updatedAt: stamp,
      }
      clients.set(id, client)
      return clone(client)
    },

    async updateClient(clientId, patch) {
      const current = readClient(clientId)
      const next = {
        ...current,
        ...clone(patch),
        id: clientId,
        createdAt: current.createdAt,
        updatedAt: now(),
      }
      clients.set(clientId, next)
      return clone(next)
    },

    async deleteClient(clientId) {
      readClient(clientId)
      clients.delete(clientId)
    },

    async listInvites() {
      return [...invites.values()]
        .map(clone)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    },

    async getInvite(inviteId) {
      return clone(readInvite(inviteId))
    },

    async createInvite(input) {
      const id = `invite-${seq}`
      seq += 1
      const stamp = now()
      const invite = {
        id,
        ...clone(input),
        invitePath: invitePathFor(id),
        createdAt: stamp,
        updatedAt: stamp,
      }
      invites.set(id, invite)
      return clone(invite)
    },

    async updateInvite(inviteId, patch) {
      const current = readInvite(inviteId)
      const next = {
        ...current,
        ...clone(patch),
        id: inviteId,
        invitePath: current.invitePath,
        createdAt: current.createdAt,
        updatedAt: now(),
      }
      invites.set(inviteId, next)
      return clone(next)
    },
  }
}
