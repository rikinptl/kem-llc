import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isOwnerEmail } from '../lib/roles'
import { isPortalSetupError } from '../lib/portalData'
import { loadPortalData } from '../lib/loadPortalData'
import ClientProjectView from '../components/portal/ClientProjectView'
import AdminPortalView from '../components/portal/AdminPortalView'
import PortalEmptyState from '../components/portal/PortalEmptyState'
import PortalSetupNotice from '../components/portal/PortalSetupNotice'
import KemLogo from '../components/KemLogo'

export default function Portal() {
  const { user, signOut, loading } = useAuth()
  const isAdmin = Boolean(user?.email && isOwnerEmail(user.email))

  const [portalData, setPortalData] = useState(null)
  const [projects, setProjects] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [updates, setUpdates] = useState([])
  const [view, setView] = useState(isAdmin ? 'admin' : 'client')
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState('')
  const [setupError, setSetupError] = useState('')
  const [ready, setReady] = useState(false)

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedId) || projects[0] || null,
    [projects, selectedId]
  )

  const refreshProjects = useCallback(
    async (dataApi, preferredId) => {
      const list = isAdmin ? await dataApi.listAllProjects() : await dataApi.listProjectsForClient(user.email)
      setProjects(list)
      const nextId = preferredId && list.some((project) => project.id === preferredId) ? preferredId : list[0]?.id || ''
      setSelectedId(nextId)
      return { list, nextId }
    },
    [isAdmin, user]
  )

  useEffect(() => {
    let active = true

    async function boot() {
      if (!user?.email) return
      setReady(false)
      setSetupError('')
      setPageError('')
      try {
        const dataApi = await loadPortalData()
        if (!active) return
        setPortalData(dataApi)
        await refreshProjects(dataApi)
      } catch (err) {
        if (!active) return
        if (isPortalSetupError(err)) {
          setSetupError(err.message || 'Firestore is not configured.')
        } else {
          setPageError(err.message || 'Could not load project data.')
        }
      } finally {
        if (active) setReady(true)
      }
    }

    boot()
    return () => {
      active = false
    }
  }, [user, refreshProjects])

  useEffect(() => {
    let active = true

    async function loadUpdates() {
      if (!portalData || !selectedProject?.id) {
        setUpdates([])
        return
      }
      try {
        const list = await portalData.listProjectUpdates(selectedProject.id)
        if (active) setUpdates(list)
      } catch (err) {
        if (!active) return
        if (isPortalSetupError(err)) {
          setSetupError(err.message || 'Firestore is not configured.')
        } else {
          setPageError(err.message || 'Could not load development updates.')
        }
      }
    }

    loadUpdates()
    return () => {
      active = false
    }
  }, [portalData, selectedProject])

  async function runAdminAction(action) {
    if (!isAdmin || !portalData) return null
    setBusy(true)
    setPageError('')
    try {
      return await action()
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

  async function handleCreateProject(input) {
    return runAdminAction(async () => {
      const created = await portalData.createProject(input)
      await refreshProjects(portalData, created.id)
      setView('admin')
      return created
    })
  }

  async function handleUpdateProject(projectId, patch) {
    return runAdminAction(async () => {
      const updated = await portalData.updateProject(projectId, patch)
      await refreshProjects(portalData, updated.id)
      return updated
    })
  }

  async function handlePostUpdate(projectId, update) {
    return runAdminAction(async () => {
      const posted = await portalData.addProjectUpdate(projectId, {
        ...update,
        authorName: user.displayName || user.email || 'KEM',
      })
      const list = await portalData.listProjectUpdates(projectId)
      setUpdates(list)
      await refreshProjects(portalData, projectId)
      return posted
    })
  }

  async function handleDeleteProject(projectId) {
    const confirmed = window.confirm('Delete this project and its development updates?')
    if (!confirmed) return
    await runAdminAction(async () => {
      await portalData.deleteProject(projectId)
      await refreshProjects(portalData)
    })
  }

  if (loading || !ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-kem-accent border-t-transparent" />
      </div>
    )
  }

  const showAdmin = isAdmin && view === 'admin'
  const showClientPreview = !isAdmin || view === 'client'

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] pt-24 pb-16">
      <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <KemLogo className="h-6 w-auto" />
            <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.16em] text-kem-accent">KEM portal</p>
            <p className="mt-1 truncate text-sm text-slate-600">{user?.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <div className="inline-flex rounded-full border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setView('admin')}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    view === 'admin' ? 'bg-kem-ink text-white' : 'text-slate-600'
                  }`}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => setView('client')}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    view === 'client' ? 'bg-kem-ink text-white' : 'text-slate-600'
                  }`}
                >
                  Client preview
                </button>
              </div>
            ) : null}
            <button type="button" onClick={signOut} className="landing-pill-secondary !px-4 !py-2 !text-sm">
              Sign out
            </button>
          </div>
        </div>

        {setupError ? <PortalSetupNotice message={setupError} /> : null}

        {!setupError && pageError ? (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{pageError}</div>
        ) : null}

        {!setupError && projects.length > 1 ? (
          <div className="mb-6">
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500" htmlFor="project-switcher">
              Project
            </label>
            <select
              id="project-switcher"
              className="form-input mt-2 max-w-md"
              value={selectedProject?.id || ''}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {!setupError && showAdmin ? (
          <AdminPortalView
            projects={projects}
            selectedProject={selectedProject}
            onSelectProject={setSelectedId}
            onCreateProject={handleCreateProject}
            onUpdateProject={handleUpdateProject}
            onPostUpdate={handlePostUpdate}
            onDeleteProject={handleDeleteProject}
            busy={busy}
            error={pageError}
          />
        ) : null}

        {!setupError && showClientPreview && selectedProject ? (
          <ClientProjectView project={selectedProject} updates={updates} />
        ) : null}

        {!setupError && showClientPreview && !selectedProject && !isAdmin ? (
          <PortalEmptyState email={user?.email} onSignOut={signOut} />
        ) : null}

        {!setupError && showClientPreview && !selectedProject && isAdmin ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <h1 className="font-display text-2xl font-semibold text-kem-ink">No projects yet</h1>
            <p className="mt-3 text-slate-600">Switch to Admin to onboard the first client project.</p>
          </section>
        ) : null}
      </div>
    </div>
  )
}
