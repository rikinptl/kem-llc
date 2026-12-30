import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  PROJECT_STATUSES,
  UPDATE_CATEGORIES,
  MILESTONE_STATUSES,
  CRM_CLIENT_STATUSES,
  PortalDataError,
  clampProgress,
  normalizeClientEmails,
  normalizeProjectInput,
  normalizeProjectPatch,
  normalizeUpdateInput,
  normalizeCrmClientInput,
  normalizeMilestones,
  createPortalData,
  createMemoryPortalProvider,
  isPortalSetupError,
  asPlainText,
} from './portalData.js'

describe('normalizeClientEmails', () => {
  it('lowercases, trims, and dedupes emails', () => {
    assert.deepEqual(
      normalizeClientEmails(['  Client@Example.COM ', 'client@example.com', 'Other@KEM.test']),
      ['client@example.com', 'other@kem.test']
    )
  })

  it('accepts a comma-separated string', () => {
    assert.deepEqual(normalizeClientEmails('A@KEM.test, b@kem.test'), ['a@kem.test', 'b@kem.test'])
  })

  it('rejects invalid emails', () => {
    assert.throws(() => normalizeClientEmails(['not-an-email']), PortalDataError)
  })

  it('rejects an empty list', () => {
    assert.throws(() => normalizeClientEmails([]), PortalDataError)
  })
})

describe('clampProgress', () => {
  it('clamps values into 0..100', () => {
    assert.equal(clampProgress(-12), 0)
    assert.equal(clampProgress(140), 100)
    assert.equal(clampProgress(42.6), 43)
  })

  it('treats missing progress as 0', () => {
    assert.equal(clampProgress(undefined), 0)
    assert.equal(clampProgress(''), 0)
  })
})

describe('normalizeProjectInput', () => {
  const valid = {
    name: '  Atlas Rebuild  ',
    clientName: ' Northwind ',
    clientEmails: ['Owner@Northwind.test'],
    status: 'In Progress',
    stage: 'Build',
    progress: 33,
    summary: 'Shipping the first release.',
    targetDate: '2026-03-01',
    deliverables: [{ label: 'Preview', url: 'https://preview.example.com' }],
    milestones: [{ title: 'Kickoff', status: 'done' }],
  }

  it('normalizes a complete create payload', () => {
    const result = normalizeProjectInput(valid)
    assert.equal(result.name, 'Atlas Rebuild')
    assert.equal(result.clientName, 'Northwind')
    assert.deepEqual(result.clientEmails, ['owner@northwind.test'])
    assert.equal(result.status, 'In Progress')
    assert.equal(result.progress, 33)
    assert.equal(result.deliverables[0].url, 'https://preview.example.com')
    assert.equal(result.milestones[0].status, 'done')
    assert.ok(result.milestones[0].id)
  })

  it('rejects unknown status values', () => {
    assert.throws(() => normalizeProjectInput({ ...valid, status: 'Done' }), PortalDataError)
  })

  it('rejects invalid deliverable URLs', () => {
    assert.throws(
      () => normalizeProjectInput({ ...valid, deliverables: [{ label: 'Bad', url: 'javascript:alert(1)' }] }),
      PortalDataError
    )
  })

  it('requires a project name and client name', () => {
    assert.throws(() => normalizeProjectInput({ ...valid, name: '  ' }), PortalDataError)
    assert.throws(() => normalizeProjectInput({ ...valid, clientName: '' }), PortalDataError)
  })
})

describe('normalizeProjectPatch', () => {
  it('normalizes only provided fields', () => {
    const patch = normalizeProjectPatch({
      progress: 250,
      clientEmails: 'A@KEM.test, a@kem.test',
      status: 'On Hold',
    })
    assert.deepEqual(patch, {
      progress: 100,
      clientEmails: ['a@kem.test'],
      status: 'On Hold',
    })
  })

  it('rejects an empty patch', () => {
    assert.throws(() => normalizeProjectPatch({}), PortalDataError)
  })
})

describe('normalizeUpdateInput', () => {
  it('normalizes a development update', () => {
    const result = normalizeUpdateInput({
      title: '  Auth polish ',
      category: 'Feature',
      summary: ' Clients can sign in with Google. ',
      linkUrl: 'https://kemtrade.us/login',
      authorName: ' Rikin ',
    })
    assert.equal(result.title, 'Auth polish')
    assert.equal(result.category, 'Feature')
    assert.equal(result.summary, 'Clients can sign in with Google.')
    assert.equal(result.linkUrl, 'https://kemtrade.us/login')
    assert.equal(result.authorName, 'Rikin')
  })

  it('allows an omitted link', () => {
    const result = normalizeUpdateInput({
      title: 'Note',
      category: 'Note',
      summary: 'Waiting on copy.',
      authorName: 'KEM',
    })
    assert.equal(result.linkUrl, '')
  })

  it('rejects unknown categories and bad links', () => {
    assert.throws(
      () => normalizeUpdateInput({ title: 'X', category: 'Ship', summary: 'Y', authorName: 'KEM' }),
      PortalDataError
    )
    assert.throws(
      () =>
        normalizeUpdateInput({
          title: 'X',
          category: 'Fix',
          summary: 'Y',
          authorName: 'KEM',
          linkUrl: 'ftp://files.example.com',
        }),
      PortalDataError
    )
  })
})

describe('portal data provider contract', () => {
  function setup() {
    const provider = createMemoryPortalProvider()
    const data = createPortalData(provider)
    return { provider, data }
  }

  it('creates a project and lists it for the onboarded client only', async () => {
    const { data } = setup()
    const created = await data.createProject({
      name: 'Portal',
      clientName: 'Acme',
      clientEmails: ['Acme@Example.com', 'acme@example.com'],
      status: 'Discovery',
      stage: 'Kickoff',
      progress: 10,
      summary: 'Starting discovery.',
      targetDate: '2026-04-01',
      deliverables: [],
      milestones: [{ title: 'Workshop', status: 'in_progress' }],
    })

    assert.equal(created.clientEmails[0], 'acme@example.com')
    const mine = await data.listProjectsForClient('ACME@example.com')
    const other = await data.listProjectsForClient('other@example.com')
    assert.equal(mine.length, 1)
    assert.equal(mine[0].id, created.id)
    assert.equal(other.length, 0)
  })

  it('lists all projects for admin views', async () => {
    const { data } = setup()
    await data.createProject({
      name: 'One',
      clientName: 'A',
      clientEmails: ['a@example.com'],
      status: 'Discovery',
    })
    await data.createProject({
      name: 'Two',
      clientName: 'B',
      clientEmails: ['b@example.com'],
      status: 'Launched',
    })
    const all = await data.listAllProjects()
    assert.equal(all.length, 2)
  })

  it('updates a project with normalized fields', async () => {
    const { data } = setup()
    const created = await data.createProject({
      name: 'One',
      clientName: 'A',
      clientEmails: ['a@example.com'],
      status: 'Discovery',
      progress: 5,
    })
    const updated = await data.updateProject(created.id, {
      status: 'In Review',
      progress: 101,
      clientEmails: ['A@example.com', 'b@example.com'],
    })
    assert.equal(updated.status, 'In Review')
    assert.equal(updated.progress, 100)
    assert.deepEqual(updated.clientEmails, ['a@example.com', 'b@example.com'])
  })

  it('appends updates newest first and deletes a project with its updates', async () => {
    const { data } = setup()
    const created = await data.createProject({
      name: 'One',
      clientName: 'A',
      clientEmails: ['a@example.com'],
      status: 'In Progress',
    })
    await data.addProjectUpdate(created.id, {
      title: 'First',
      category: 'Note',
      summary: 'Started.',
      authorName: 'KEM',
    })
    await data.addProjectUpdate(created.id, {
      title: 'Second',
      category: 'Milestone',
      summary: 'Shipped preview.',
      authorName: 'KEM',
      linkUrl: 'https://preview.example.com',
    })
    const updates = await data.listProjectUpdates(created.id)
    assert.equal(updates.length, 2)
    assert.equal(updates[0].title, 'Second')
    assert.equal(updates[1].title, 'First')

    await data.deleteProject(created.id)
    const remaining = await data.listAllProjects()
    assert.equal(remaining.length, 0)
    await assert.rejects(() => data.listProjectUpdates(created.id), PortalDataError)
  })

  it('rejects writes with invalid enums before calling the provider', async () => {
    const { data } = setup()
    await assert.rejects(
      () =>
        data.createProject({
          name: 'One',
          clientName: 'A',
          clientEmails: ['a@example.com'],
          status: 'Nope',
        }),
      PortalDataError
    )
  })
})

describe('setup error detection', () => {
  it('treats permission and missing Firestore config as setup errors', () => {
    assert.equal(isPortalSetupError({ code: 'permission-denied' }), true)
    assert.equal(isPortalSetupError({ code: 'failed-precondition' }), true)
    assert.equal(isPortalSetupError({ code: 'unavailable' }), true)
    assert.equal(isPortalSetupError({ message: 'Firestore is not configured' }), true)
    assert.equal(isPortalSetupError({ code: 'not-found' }), false)
  })
})

describe('exported enums', () => {
  it('exposes the ticket status and category lists', () => {
    assert.deepEqual(PROJECT_STATUSES, ['Discovery', 'In Progress', 'In Review', 'Launched', 'On Hold'])
    assert.deepEqual(UPDATE_CATEGORIES, ['Feature', 'Design', 'Fix', 'Milestone', 'Note'])
    assert.deepEqual(MILESTONE_STATUSES, ['done', 'in_progress', 'upcoming'])
    assert.deepEqual(CRM_CLIENT_STATUSES, ['lead', 'onboarding', 'active', 'completed'])
  })
})

describe('CRM clients, invites, and milestone dates', () => {
  function setup() {
    const provider = createMemoryPortalProvider()
    const data = createPortalData(provider)
    return { data }
  }

  it('keeps milestone due dates and CRM notes off the project access list', async () => {
    const milestones = normalizeMilestones([{ title: 'Kickoff', status: 'done', dueDate: '2026-03-01' }])
    assert.equal(milestones[0].dueDate, '2026-03-01')

    const client = normalizeCrmClientInput({
      companyName: 'Northwind',
      status: 'lead',
      notes: 'Internal only',
      contacts: [{ name: 'Ada', email: 'Ada@Northwind.test', phone: '555-0100' }],
    })
    assert.equal(client.contacts[0].email, 'ada@northwind.test')
    assert.equal(client.notes, 'Internal only')
  })

  it('creates a CRM client and lists only that client project for the invited email', async () => {
    const { data } = setup()
    const clientA = await data.createClient({
      companyName: 'Alpha Co',
      status: 'onboarding',
      notes: 'Do not show to clients',
      contacts: [{ name: 'Ann', email: 'a@example.com', phone: '' }],
    })
    const clientB = await data.createClient({
      companyName: 'Beta Co',
      status: 'active',
      notes: 'Secret',
      contacts: [{ name: 'Ben', email: 'b@example.com', phone: '' }],
    })
    const projectA = await data.createProject({
      name: 'Alpha Portal',
      clientName: clientA.companyName,
      clientId: clientA.id,
      clientEmails: ['a@example.com'],
      status: 'Discovery',
    })
    await data.createProject({
      name: 'Beta Portal',
      clientName: clientB.companyName,
      clientId: clientB.id,
      clientEmails: ['b@example.com'],
      status: 'Discovery',
    })

    const invite = await data.createInvite({
      email: 'A@example.com',
      clientId: clientA.id,
      projectIds: [projectA.id],
    })
    assert.equal(invite.invitePath, `/portal/invite/${invite.id}`)
    assert.equal(invite.email, 'a@example.com')

    const mine = await data.listProjectsForClient('a@example.com')
    const other = await data.listProjectsForClient('b@example.com')
    const stranger = await data.listProjectsForClient('stranger@example.com')
    assert.equal(mine.length, 1)
    assert.equal(mine[0].id, projectA.id)
    assert.equal(other.length, 1)
    assert.equal(stranger.length, 0)
    assert.equal('notes' in mine[0], false)
  })

  it('renders stored text as plain text', () => {
    assert.equal(asPlainText('<script>alert(1)</script>'), '<script>alert(1)</script>')
  })
})
