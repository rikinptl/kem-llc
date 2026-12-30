import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isPortalSetupError } from '../lib/portalData'
import { loadPortalData } from '../lib/loadPortalData'
import AdminClientsView from '../components/portal/AdminClientsView'
import AdminInvitesView from '../components/portal/AdminInvitesView'
import AdminPortalView from '../components/portal/AdminPortalView'
import PortalSetupNotice from '../components/portal/PortalSetupNotice'
import PortalShell from '../components/portal/PortalShell'

export default function PortalAdmin() {
  const { user, access, signOut, loading } = useAuth()
  const isAdmin = Boolean(access?.isOwner)
  const location = useLocation()
  const { clientId } = useParams()

  const [portalData, setPortalData] = useState(null)
  const [clients, setClients] = useState([])
  const [projects, setProjects] = useState([])
  const [invites, setInvites] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState('')
  const [setupError, setSetupError] = useState('')
  const [ready, setReady] = useState(false)

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === clientId) || null,
    [clients, clientId]
  )
  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  )

  const section = location.pathname.includes('/invites')
    ? 'invites'
    : location.pathname.includes('/projects')
      ? 'projects'
      : location.pathname.includes('/clients')
        ? 'clients'
        : 'overview'

  const refreshAll = useCallback(async (dataApi) => {
    const [nextClients, nextProjects, nextInvites] = await Promise.all([
      dataApi.listClients(),
      dataApi.listAllProjects(),
      dataApi.listInvites(),
    ])
    setClients(nextClients)
    setProjects(nextProjects)
    setInvites(nextInvites)
    setSelectedProjectId((current) =>
      current && nextProjects.some((project) => project.id === current) ? current : nextProjects[0]?.id || ''
    )
  }, [])

  useEffect(() => {
    let active = true

    async function boot() {
      if (!user?.email || !isAdmin) {
        setReady(true)
        return
      }
      setReady(false)
      setSetupError('')
      setPageError('')
      try {
        const dataApi = await loadPortalData()
        if (!active) return
        setPortalData(dataApi)
        await refreshAll(dataApi)
      } catch (err) {
        if (!active) return
        if (isPortalSetupError(err)) {
          setSetupError(err.message || 'Firestore is not configured.')
        } else {
          setPageError(err.message || 'Could not load CRM data.')
        }
      } finally {
        if (active) setReady(true)
      }
    }

    boot()
    return () => {
      active = false
    }
  }, [user, isAdmin, refreshAll])

  async function runAdminAction(action) {
    if (!isAdmin || !portalData) return null
    setBusy(true)
    setPageError('')
    try {
      const result = await action()
      await refreshAll(portalData)
      return result
    } catch (err) {
      if (isPortalSetupError(err)) {
        setSetupError(err.message || 'Firestore is not configured.')
      } else {
        setPageError(err.message || 'Could not save changes.')
      }
      return null
    } finally {
      setBusy(false)
    }
  }

  if (loading || !ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-kem-accent border-t-transparent" />
      </div>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/portal" replace />
  }

  return (
    <PortalShell email={user?.email} isAdmin onSignOut={signOut}>
      {setupError ? <PortalSetupNotice message={setupError} /> : null}
      {!setupError && pageError ? (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{pageError}</div>
      ) : null}

      {!setupError && section === 'overview' ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
          <h1 className="font-display text-3xl font-semibold text-kem-ink">Admin CRM</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Manage companies, project access, milestones, and one-time invite links. Client notes stay in the CRM
            collection and are never shown on the client dashboard.
          </p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#FAF9F6] p-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Clients</dt>
              <dd className="mt-2 text-2xl font-semibold text-kem-ink">{clients.length}</dd>
            </div>
            <div className="rounded-2xl bg-[#FAF9F6] p-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Projects</dt>
              <dd className="mt-2 text-2xl font-semibold text-kem-ink">{projects.length}</dd>
            </div>
            <div className="rounded-2xl bg-[#FAF9F6] p-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Invites</dt>
              <dd className="mt-2 text-2xl font-semibold text-kem-ink">{invites.length}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/portal/admin/clients" className="landing-pill-primary !px-5 !py-3 !text-sm">
              Open clients
            </Link>
            <Link to="/portal/admin/projects" className="landing-pill-secondary !px-5 !py-3 !text-sm">
              Open projects
            </Link>
          </div>
        </section>
      ) : null}

      {!setupError && section === 'clients' ? (
        <AdminClientsView
          clients={clients}
          selectedClient={selectedClient}
          onSelectClient={() => {}}
          onCreateClient={(input) => runAdminAction(() => portalData.createClient(input))}
          onUpdateClient={(id, patch) => runAdminAction(() => portalData.updateClient(id, patch))}
          onDeleteClient={(id) => {
            if (!window.confirm('Delete this CRM client record?')) return null
            return runAdminAction(() => portalData.deleteClient(id))
          }}
          busy={busy}
          error={pageError}
        />
      ) : null}

      {!setupError && section === 'projects' ? (
        <AdminPortalView
          projects={projects}
          clients={clients}
          selectedProject={selectedProject}
          onSelectProject={setSelectedProjectId}
          onCreateProject={(input) => runAdminAction(() => portalData.createProject(input))}
          onUpdateProject={(id, patch) => runAdminAction(() => portalData.updateProject(id, patch))}
          onPostUpdate={(id, update) =>
            runAdminAction(() =>
              portalData.addProjectUpdate(id, {
                ...update,
                authorName: user.displayName || user.email || 'KEM',
              })
            )
          }
          onDeleteProject={(id) => {
            if (!window.confirm('Delete this project and its updates?')) return
            return runAdminAction(() => portalData.deleteProject(id))
          }}
          busy={busy}
          error={pageError}
        />
      ) : null}

      {!setupError && section === 'invites' ? (
        <AdminInvitesView
          clients={clients}
          projects={projects}
          invites={invites}
          onCreateInvite={(input) => runAdminAction(() => portalData.createInvite(input))}
          onRevokeInvite={(id) => runAdminAction(() => portalData.revokeInvite(id))}
          onMarkInviteAccepted={(id) => runAdminAction(() => portalData.updateInvite(id, { status: 'accepted' }))}
          busy={busy}
          error={pageError}
        />
      ) : null}
    </PortalShell>
  )
}
