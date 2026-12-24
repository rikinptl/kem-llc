const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PROJECT_STATUSES = ['Discovery', 'In Progress', 'In Review', 'Launched', 'On Hold']
export const UPDATE_CATEGORIES = ['Feature', 'Design', 'Fix', 'Milestone', 'Note']
export const MILESTONE_STATUSES = ['done', 'in_progress', 'upcoming']

const LIMITS = {
  name: 120,
  clientName: 120,
  stage: 80,
  summary: 2000,
  targetDate: 40,
  title: 140,
  authorName: 80,
  label: 80,
  milestoneTitle: 120,
  emails: 20,
  milestones: 40,
  deliverables: 30,
}

export class PortalDataError extends Error {
  constructor(message, code = 'invalid-argument') {
    super(message)
    this.name = 'PortalDataError'
    this.code = code
  }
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
      return { id, title, status }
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

export function normalizeProjectInput(input = {}) {
  return {
    name: requireString(input.name, 'Project name', LIMITS.name),
    clientName: requireString(input.clientName, 'Client name', LIMITS.clientName),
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
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function createMemoryPortalProvider() {
  const projects = new Map()
  const updates = new Map()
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
  }
}
